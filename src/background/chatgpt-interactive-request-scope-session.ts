import { isScopeInteger } from '../lib/chatgpt-interactive-request-scope-contract';
import {
  REQUEST_SCOPE_KIND,
  REQUEST_SCOPE_MAX_TIMESTAMP,
  REQUEST_SCOPE_SCHEMA,
  REQUEST_SCOPE_WORKER_MS,
  isLiveScopeCarrier,
  isRequestScopeNonce,
  isRequestScopeStop,
  isScopeDigest,
  type RequestScopeTerminal,
} from '../lib/chatgpt-interactive-request-scope-wire';
import { GRAMMAR_DOCUMENT, requestGrammarFields } from '../lib/chatgpt-request-grammar-contract';

export const REQUEST_SCOPE_SESSION_KEY = 'chatGptInteractiveRequestScopeV1';

export interface ScopeIdentity {
  readonly schema: typeof REQUEST_SCOPE_SCHEMA;
  readonly kind: typeof REQUEST_SCOPE_KIND;
  readonly runId: string;
  readonly startedAt: number;
  readonly deadlineAt: number;
}

export interface OwnedScopeTab {
  readonly nonce: string;
  readonly tabId: number;
  readonly windowId: number;
  readonly documentId: string | null;
  readonly allowActive: boolean;
}

// All pre-final shapes exclude evidence. Restart can only reconcile tab ownership.
export type ActiveScopeLease = ScopeIdentity &
  (
    | { readonly phase: 'reserved' | 'creating' }
    | {
        readonly phase: 'bound' | 'pinned' | 'ready' | 'closing' | 'blocked';
        readonly owner: OwnedScopeTab;
      }
  );

const BINDING = {
  scopeBinding: 'unresolved',
  responseOwner: 'unresolved',
  principal: 'unresolved',
} as const;
type Observed = Extract<RequestScopeTerminal, { status: 'observed' }> &
  typeof BINDING & { readonly cleanup: 'closed' };
type NotObserved =
  | (Extract<RequestScopeTerminal, { status: 'stopped' }> & {
      readonly cleanup: 'closed' | 'not-created';
    })
  | { readonly status: 'interrupted'; readonly cleanup: 'closed' | 'not-created' };

/** Worker-owned only. Do not widen this type into the public contract/route/popup. */
export type PrivateRequestScopeReceipt = ScopeIdentity & {
  readonly phase: 'final';
  readonly finishedAt: number;
  readonly outcome: Observed | NotObserved;
};
export type ScopeSessionRecord = ActiveScopeLease | PrivateRequestScopeReceipt;
export type LiveObservedScopeReceipt = PrivateRequestScopeReceipt & { readonly outcome: Observed };

const IDENTITY = ['schema', 'kind', 'runId', 'startedAt', 'deadlineAt'];
const INVALID = 'invalid request-scope lease';

export function scopeIdentity({
  schema,
  kind,
  runId,
  startedAt,
  deadlineAt,
}: ScopeIdentity): ScopeIdentity {
  return { schema, kind, runId, startedAt, deadlineAt };
}

function snapshotIdentity(fields: readonly unknown[]): ScopeIdentity {
  const [schema, kind, runId, startedAt, deadlineAt] = fields;
  if (
    schema !== REQUEST_SCOPE_SCHEMA ||
    kind !== REQUEST_SCOPE_KIND ||
    !isRequestScopeNonce(runId) ||
    !isScopeInteger(startedAt) ||
    startedAt > REQUEST_SCOPE_MAX_TIMESTAMP - REQUEST_SCOPE_WORKER_MS ||
    deadlineAt !== startedAt + REQUEST_SCOPE_WORKER_MS
  )
    throw INVALID;
  return { schema, kind, runId, startedAt, deadlineAt };
}

function snapshotOwner(raw: unknown): OwnedScopeTab {
  const [nonce, tabId, windowId, documentId, allowActive] = requestGrammarFields(raw, [
    'nonce',
    'tabId',
    'windowId',
    'documentId',
    'allowActive',
  ]);
  if (
    !isRequestScopeNonce(nonce) ||
    !isScopeInteger(tabId) ||
    !isScopeInteger(windowId) ||
    typeof allowActive !== 'boolean' ||
    (documentId !== null &&
      (typeof documentId !== 'string' || !GRAMMAR_DOCUMENT.test(documentId))) ||
    (documentId === null && allowActive)
  )
    throw INVALID;
  return { nonce, tabId, windowId, documentId, allowActive };
}

function snapshotObserved(raw: object): Observed {
  const [status, cleanup, carrier, digest, scopeBinding, responseOwner, principal] =
    requestGrammarFields(raw, [
      'status',
      'cleanup',
      'carrier',
      'digest',
      'scopeBinding',
      'responseOwner',
      'principal',
    ]);
  if (
    status !== 'observed' ||
    cleanup !== 'closed' ||
    !isLiveScopeCarrier(carrier) ||
    !isScopeDigest(digest) ||
    scopeBinding !== BINDING.scopeBinding ||
    responseOwner !== BINDING.responseOwner ||
    principal !== BINDING.principal
  )
    throw INVALID;
  return { status, cleanup, carrier, digest, ...BINDING };
}

function snapshotOutcome(raw: unknown): Observed | NotObserved {
  if (typeof raw !== 'object' || raw === null) throw INVALID;
  const discriminant: unknown = Object.getOwnPropertyDescriptor(raw, 'status')?.value;
  if (discriminant === 'observed') return snapshotObserved(raw);
  const [status, cleanup, code] = requestGrammarFields(raw, [
    'status',
    'cleanup',
    ...(discriminant === 'stopped' ? ['code'] : []),
  ]);
  if (cleanup !== 'closed' && cleanup !== 'not-created') throw INVALID;
  if (status === 'interrupted') return { status, cleanup };
  if (status === 'stopped' && isRequestScopeStop(code)) return { status, cleanup, code };
  throw INVALID;
}

function snapshotFinal(raw: object): PrivateRequestScopeReceipt {
  const fields = requestGrammarFields(raw, [...IDENTITY, 'phase', 'finishedAt', 'outcome']);
  const base = snapshotIdentity(fields);
  const finishedAt = fields[6];
  if (!isScopeInteger(finishedAt) || finishedAt < base.startedAt) throw INVALID;
  const outcome = snapshotOutcome(fields[7]);
  if (outcome.status === 'observed' && finishedAt >= base.deadlineAt) throw INVALID;
  return { ...base, phase: 'final', finishedAt, outcome };
}

function ownerPhaseMatches(phase: string, owner: OwnedScopeTab): boolean {
  if (phase === 'bound') return owner.documentId === null;
  if (phase === 'pinned') return owner.documentId !== null && !owner.allowActive;
  if (phase === 'ready') return owner.documentId !== null && owner.allowActive;
  return true;
}

export function snapshotScopeRecord(raw: unknown): ScopeSessionRecord {
  if (typeof raw !== 'object' || raw === null) throw INVALID;
  const phase: unknown = Object.getOwnPropertyDescriptor(raw, 'phase')?.value;
  if (phase === 'final') return snapshotFinal(raw);
  const keys = [...IDENTITY, 'phase'];
  if (phase === 'reserved' || phase === 'creating')
    return { ...snapshotIdentity(requestGrammarFields(raw, keys)), phase };
  if (
    phase !== 'bound' &&
    phase !== 'pinned' &&
    phase !== 'ready' &&
    phase !== 'closing' &&
    phase !== 'blocked'
  )
    throw INVALID;
  const fields = requestGrammarFields(raw, [...keys, 'owner']);
  const owner = snapshotOwner(fields[6]);
  if (!ownerPhaseMatches(phase, owner)) throw INVALID;
  return { ...snapshotIdentity(fields), phase, owner };
}

export function finalScopeReceipt(
  lease: ActiveScopeLease,
  terminal: NotObserved | Extract<RequestScopeTerminal, { status: 'observed' }>,
  now: number
): PrivateRequestScopeReceipt {
  const outcome: Observed | NotObserved =
    terminal.status === 'observed'
      ? {
          status: 'observed',
          cleanup: 'closed',
          carrier: terminal.carrier,
          digest: terminal.digest,
          ...BINDING,
        }
      : terminal;
  return {
    ...scopeIdentity(lease),
    phase: 'final',
    finishedAt: Math.max(lease.startedAt, now),
    outcome,
  };
}

type Storage = Pick<chrome.storage.StorageArea, 'get' | 'set'>;
// This witness is not rehydrated after worker restart. It is not the public session view.
const liveObserved = new WeakMap<Storage, LiveObservedScopeReceipt>();

export class RequestScopeSession {
  constructor(private readonly storage: Storage) {}

  async read(): Promise<ScopeSessionRecord | undefined> {
    const raw = await this.storage.get(REQUEST_SCOPE_SESSION_KEY);
    if (Reflect.ownKeys(raw).length === 0) {
      requestGrammarFields(raw, []);
      return undefined;
    }
    return snapshotScopeRecord(requestGrammarFields(raw, [REQUEST_SCOPE_SESSION_KEY])[0]);
  }

  async assertCurrent(expected: ScopeSessionRecord | undefined): Promise<void> {
    const found = await this.read();
    if (
      JSON.stringify(found) !==
      JSON.stringify(expected === undefined ? undefined : snapshotScopeRecord(expected))
    )
      throw 'superseded request-scope lease';
  }

  async retainableObservation(
    expected?: LiveObservedScopeReceipt
  ): Promise<LiveObservedScopeReceipt | undefined> {
    const live = liveObserved.get(this.storage);
    if (!live || (expected && live !== expected)) return;
    try {
      await this.assertCurrent(live);
    } catch (error) {
      if (liveObserved.get(this.storage) === live) liveObserved.delete(this.storage);
      throw error;
    }
    if (liveObserved.get(this.storage) === live) return live;
  }

  /** Only the shared flight holder writes. Build a final outcome after exact generation revalidation. */
  async replace(
    expected: ScopeSessionRecord | undefined,
    next: () => ScopeSessionRecord,
    popupWitness = true
  ): Promise<ScopeSessionRecord> {
    await this.assertCurrent(expected);
    const record = snapshotScopeRecord(next());
    liveObserved.delete(this.storage);
    await this.storage.set({ [REQUEST_SCOPE_SESSION_KEY]: record });
    if (record.phase === 'final' && record.outcome.status === 'observed') {
      Object.freeze(record.outcome);
      Object.freeze(record);
      if (popupWitness) liveObserved.set(this.storage, record as LiveObservedScopeReceipt);
    }
    return record;
  }
}

/** Other actions consume only the admission boolean and never reconcile this lease. */
export async function requestScopeLeaseClear(): Promise<boolean> {
  try {
    const record = await new RequestScopeSession(chrome.storage.session).read();
    return !record || record.phase === 'final';
  } catch {
    return false;
  }
}
