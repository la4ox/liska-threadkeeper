import {
  INTERACTIVE_IDENTITY_KEYS,
  parseInteractiveIdentity,
  safeGrammarInteger,
  snapshotInteractiveFinal,
  type InteractiveFinal,
  type InteractiveIdentity,
  type InteractiveOutcome,
} from '../lib/chatgpt-interactive-grammar-contract';
import {
  CHATGPT_REQUEST_GRAMMAR,
  GRAMMAR_DOCUMENT,
  GRAMMAR_NONCE,
  chatGptRequestGrammarReceipt,
  requestGrammarFields,
  snapshotChatGptRequestGrammarResult,
  type GrammarMilestones,
} from '../lib/chatgpt-request-grammar-contract';
import type { Terminal } from './chatgpt-request-grammar-probe';

// Exactly one lease or final receipt. Never synced or copied to durable storage.
export const INTERACTIVE_GRAMMAR_SESSION_KEY = 'chatGptInteractiveGrammarV1';

export interface OwnedGrammarTab {
  readonly nonce: string;
  readonly tabId: number;
  readonly windowId: number;
  readonly documentId: string | null;
  readonly allowActive: boolean;
}

type StagedEvidence = { terminal: Terminal; milestones: GrammarMilestones };

export type ActiveGrammarRecord = InteractiveIdentity &
  (
    | { readonly phase: 'reserved' | 'creating' }
    | { readonly phase: 'bound' | 'pinned' | 'ready' | 'blocked'; readonly owner: OwnedGrammarTab }
    | {
        readonly phase: 'staged';
        readonly owner: OwnedGrammarTab;
        readonly evidence: StagedEvidence;
      }
  );

type Record = ActiveGrammarRecord | InteractiveFinal;

function snapshotOwner(raw: unknown): OwnedGrammarTab {
  const [nonce, tabId, windowId, documentId, allowActive] = requestGrammarFields(raw, [
    'nonce',
    'tabId',
    'windowId',
    'documentId',
    'allowActive',
  ]);
  if (
    typeof nonce !== 'string' ||
    !GRAMMAR_NONCE.test(nonce) ||
    !safeGrammarInteger(tabId) ||
    !safeGrammarInteger(windowId) ||
    typeof allowActive !== 'boolean' ||
    (documentId === null && allowActive) ||
    (documentId !== null && (typeof documentId !== 'string' || !GRAMMAR_DOCUMENT.test(documentId)))
  )
    throw new Error('Invalid grammar tab ownership');
  return { nonce, tabId, windowId, documentId, allowActive };
}

function snapshotStaged(raw: unknown, owner: OwnedGrammarTab): StagedEvidence {
  const [terminal, stages] = requestGrammarFields(raw, ['terminal', 'milestones']);
  const [birthVerified, mainReaderReached, observerReady] = requestGrammarFields(stages, [
    'birthVerified',
    'mainReaderReached',
    'observerReady',
  ]);
  if (
    birthVerified !== (owner.documentId !== null) ||
    (owner.allowActive && observerReady !== true)
  )
    throw new Error('Inconsistent grammar observation milestones');
  if (typeof terminal !== 'object' || terminal === null)
    throw new Error('Missing grammar terminal');
  const status: unknown = Object.getOwnPropertyDescriptor(terminal, 'status')?.value;
  const [, payload] = requestGrammarFields(terminal, [
    'status',
    status === 'observed' ? 'candidate' : 'code',
  ]);
  // Validate the candidate and milestone lattice using the same projection as the passive
  // receipt. This prospective shape is never persisted or sent as cleanup truth.
  const valid = snapshotChatGptRequestGrammarResult({
    schema: CHATGPT_REQUEST_GRAMMAR,
    scopeBinding: 'unresolved',
    probeDispatchCount: 0,
    transport: 'fetch',
    cleanup: 'closed',
    birthVerified,
    mainReaderReached,
    observerReady,
    status,
    ...(status === 'observed' ? { candidate: payload } : { code: payload }),
  });
  if (!valid) throw new Error('Invalid staged grammar receipt');
  const milestones = {
    birthVerified: valid.birthVerified,
    mainReaderReached: valid.mainReaderReached,
    observerReady: valid.observerReady,
  };
  return {
    terminal:
      valid.status === 'observed'
        ? { status: valid.status, candidate: valid.candidate }
        : { status: valid.status, code: valid.code },
    milestones,
  };
}

function readActiveRecord(raw: object, phase: unknown): ActiveGrammarRecord {
  const base = [...INTERACTIVE_IDENTITY_KEYS, 'phase'];
  if (phase === 'reserved' || phase === 'creating')
    return { ...parseInteractiveIdentity(requestGrammarFields(raw, base)), phase };
  if (
    phase !== 'bound' &&
    phase !== 'pinned' &&
    phase !== 'ready' &&
    phase !== 'blocked' &&
    phase !== 'staged'
  )
    throw new Error('Invalid grammar phase');
  const fields = requestGrammarFields(raw, [
    ...base,
    'owner',
    ...(phase === 'staged' ? ['evidence'] : []),
  ]);
  const identity = parseInteractiveIdentity(fields);
  const owner = snapshotOwner(fields[6]);
  if (!validOwnerPhase(phase, owner)) throw new Error('Inconsistent grammar lease ownership');
  if (phase === 'staged')
    return { ...identity, phase, owner, evidence: snapshotStaged(fields[7], owner) };
  return { ...identity, phase, owner };
}

function validOwnerPhase(phase: ActiveGrammarRecord['phase'], owner: OwnedGrammarTab): boolean {
  switch (phase) {
    case 'bound':
      return owner.documentId === null;
    case 'pinned':
      return owner.documentId !== null && !owner.allowActive;
    case 'ready':
      return owner.documentId !== null && owner.allowActive;
    default:
      return true;
  }
}

export function snapshotGrammarSessionRecord(raw: unknown): Record {
  if (typeof raw !== 'object' || raw === null) throw new Error('Missing grammar session record');
  const phase: unknown = Object.getOwnPropertyDescriptor(raw, 'phase')?.value;
  return phase === 'final' ? snapshotInteractiveFinal(raw) : readActiveRecord(raw, phase);
}

export function identityOf(record: InteractiveIdentity): InteractiveIdentity {
  const { schema, kind, runId, startedAt, deadlineAt } = record;
  return { schema, kind, runId, startedAt, deadlineAt };
}

export function finalRecord(
  record: InteractiveIdentity,
  outcome: InteractiveOutcome,
  now: number
): InteractiveFinal {
  return {
    ...identityOf(record),
    phase: 'final',
    finishedAt: Math.max(record.startedAt, now),
    outcome,
  };
}

export function closedOutcome(record: ActiveGrammarRecord): InteractiveOutcome {
  return record.phase === 'staged'
    ? chatGptRequestGrammarReceipt(record.evidence.terminal, record.evidence.milestones, 'closed')
    : { status: 'interrupted', cleanup: 'closed' };
}

type Session = Pick<chrome.storage.StorageArea, 'get' | 'set'>;

export class GrammarSession {
  constructor(private readonly storage: Session) {}

  async read(): Promise<Record | undefined> {
    const raw = await this.storage.get(INTERACTIVE_GRAMMAR_SESSION_KEY);
    if (Reflect.ownKeys(raw).length === 0) {
      requestGrammarFields(raw, []);
      return undefined;
    }
    const [entry] = requestGrammarFields(raw, [INTERACTIVE_GRAMMAR_SESSION_KEY]);
    return snapshotGrammarSessionRecord(entry);
  }

  /** Only the shared in-worker flight owner can mutate. Verify the expected stored generation first. */
  async replace(before: Record | undefined, next: Record): Promise<Record> {
    const current = await this.read();
    if (current?.runId !== before?.runId || current?.phase !== before?.phase)
      throw new Error('Superseded grammar lease');
    const valid = snapshotGrammarSessionRecord(next);
    await this.storage.set({ [INTERACTIVE_GRAMMAR_SESSION_KEY]: valid });
    return valid;
  }
}
