import {
  HEADER_NAMES_IDENTITY_KEYS,
  parseHeaderNamesIdentity,
  safeHeaderNamesInteger,
  snapshotHeaderNamesFinal,
  validateLegacyHeaderNamesFinal,
  validHeaderNamesNonce,
  type HeaderNamesFinal,
  type HeaderNamesIdentity,
} from '../lib/chatgpt-interactive-header-names-contract';
import {
  HEADER_MILESTONE_KEYS,
  headerNamesOutcome,
  snapshotHeaderNamesMilestones,
  snapshotHeaderNamesTerminal,
  type HeaderNamesMilestones,
  type HeaderNamesOutcome,
  type HeaderNamesTerminal,
} from '../lib/chatgpt-interactive-header-names-evidence';
import { GRAMMAR_DOCUMENT, requestGrammarFields } from '../lib/chatgpt-request-grammar-contract';

// Exactly one lease or final receipt. Never synced or copied to durable storage.
export const HEADER_NAMES_SESSION_KEY = 'chatGptInteractiveHeaderNamesV2';
const LEGACY_HEADER_NAMES_SESSION_KEY = 'chatGptInteractiveHeaderNamesV1';

export interface OwnedHeaderNamesTab {
  readonly nonce: string;
  readonly tabId: number;
  readonly windowId: number;
  readonly documentId: string | null;
  readonly allowActive: boolean;
}

type StagedEvidence = { terminal: HeaderNamesTerminal; milestones: HeaderNamesMilestones };

export type ActiveHeaderNamesRecord = HeaderNamesIdentity &
  (
    | { readonly phase: 'reserved' | 'creating' }
    | {
        readonly phase: 'bound' | 'pinned' | 'ready' | 'blocked';
        readonly owner: OwnedHeaderNamesTab;
      }
    | {
        readonly phase: 'staged';
        readonly owner: OwnedHeaderNamesTab;
        readonly evidence: StagedEvidence;
      }
  );

type Record = ActiveHeaderNamesRecord | HeaderNamesFinal;

function snapshotOwner(raw: unknown): OwnedHeaderNamesTab {
  const [nonce, tabId, windowId, documentId, allowActive] = requestGrammarFields(raw, [
    'nonce',
    'tabId',
    'windowId',
    'documentId',
    'allowActive',
  ]);
  if (
    !validHeaderNamesNonce(nonce) ||
    !safeHeaderNamesInteger(tabId) ||
    !safeHeaderNamesInteger(windowId) ||
    typeof allowActive !== 'boolean' ||
    (documentId === null && allowActive) ||
    (documentId !== null && (typeof documentId !== 'string' || !GRAMMAR_DOCUMENT.test(documentId)))
  )
    throw new Error('Invalid header names tab ownership');
  return { nonce, tabId, windowId, documentId, allowActive };
}

function snapshotStaged(raw: unknown, owner: OwnedHeaderNamesTab): StagedEvidence {
  const [terminal, stages] = requestGrammarFields(raw, ['terminal', 'milestones']);
  const milestones = snapshotHeaderNamesMilestones(
    requestGrammarFields(stages, HEADER_MILESTONE_KEYS)
  );
  if (
    milestones.birthVerified !== (owner.documentId !== null) ||
    (owner.allowActive && !milestones.observerReady)
  )
    throw new Error('Inconsistent header names observation milestones');
  return { terminal: snapshotHeaderNamesTerminal(terminal, milestones), milestones };
}

function readActiveRecord(raw: object, phase: unknown): ActiveHeaderNamesRecord {
  const base = [...HEADER_NAMES_IDENTITY_KEYS, 'phase'];
  if (phase === 'reserved' || phase === 'creating')
    return { ...parseHeaderNamesIdentity(requestGrammarFields(raw, base)), phase };
  if (
    phase !== 'bound' &&
    phase !== 'pinned' &&
    phase !== 'ready' &&
    phase !== 'blocked' &&
    phase !== 'staged'
  )
    throw new Error('Invalid header names phase');
  const fields = requestGrammarFields(raw, [
    ...base,
    'owner',
    ...(phase === 'staged' ? ['evidence'] : []),
  ]);
  const identity = parseHeaderNamesIdentity(fields);
  const owner = snapshotOwner(fields[6]);
  if (!validOwnerPhase(phase, owner)) throw new Error('Inconsistent header names lease ownership');
  if (phase === 'staged')
    return { ...identity, phase, owner, evidence: snapshotStaged(fields[7], owner) };
  return { ...identity, phase, owner };
}

function validOwnerPhase(
  phase: ActiveHeaderNamesRecord['phase'],
  owner: OwnedHeaderNamesTab
): boolean {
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

export function snapshotHeaderNamesSessionRecord(raw: unknown): Record {
  if (typeof raw !== 'object' || raw === null)
    throw new Error('Missing header names session record');
  const phase: unknown = Object.getOwnPropertyDescriptor(raw, 'phase')?.value;
  return phase === 'final' ? snapshotHeaderNamesFinal(raw) : readActiveRecord(raw, phase);
}

export function identityOf(record: HeaderNamesIdentity): HeaderNamesIdentity {
  const { schema, kind, runId, startedAt, deadlineAt } = record;
  return { schema, kind, runId, startedAt, deadlineAt };
}

export function finalRecord(
  record: HeaderNamesIdentity,
  outcome: HeaderNamesOutcome,
  now: number
): HeaderNamesFinal {
  return {
    ...identityOf(record),
    phase: 'final',
    finishedAt: Math.max(record.startedAt, now),
    outcome,
  };
}

export function closedOutcome(record: ActiveHeaderNamesRecord): HeaderNamesOutcome {
  return record.phase === 'staged'
    ? headerNamesOutcome(record.evidence.milestones, 'closed', record.evidence.terminal)
    : headerNamesOutcome(
        {
          birthVerified: 'owner' in record && record.owner.documentId !== null,
          mainReaderReached: record.phase === 'ready',
          observerReady: record.phase === 'ready',
        },
        'closed',
        { status: 'interrupted' }
      );
}

type Session = Pick<chrome.storage.StorageArea, 'get' | 'set'>;

export class HeaderNamesSession {
  constructor(private readonly storage: Session) {}

  async read(): Promise<Record | undefined> {
    const raw = await this.storage.get(HEADER_NAMES_SESSION_KEY);
    if (Reflect.ownKeys(raw).length === 0) {
      requestGrammarFields(raw, []);
      return undefined;
    }
    const [entry] = requestGrammarFields(raw, [HEADER_NAMES_SESSION_KEY]);
    return snapshotHeaderNamesSessionRecord(entry);
  }

  async legacyLeaseClear(): Promise<boolean> {
    try {
      const raw = await this.storage.get(LEGACY_HEADER_NAMES_SESSION_KEY);
      if (Reflect.ownKeys(raw).length === 0) requestGrammarFields(raw, []);
      else {
        const [entry] = requestGrammarFields(raw, [LEGACY_HEADER_NAMES_SESSION_KEY]);
        validateLegacyHeaderNamesFinal(entry);
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Only the shared in-worker flight owner can mutate. Verify the expected stored generation first. */
  async replace(before: Record | undefined, next: Record): Promise<Record> {
    const current = await this.read();
    if (
      JSON.stringify(current) !==
      JSON.stringify(before === undefined ? undefined : snapshotHeaderNamesSessionRecord(before))
    )
      throw new Error('Superseded header names lease');
    const valid = snapshotHeaderNamesSessionRecord(next);
    await this.storage.set({ [HEADER_NAMES_SESSION_KEY]: valid });
    return valid;
  }
}

/** Read-only admission in the shared flight. A foreign record is never reconciled here. */
export async function headerNamesLeaseClear(): Promise<boolean> {
  try {
    const session = new HeaderNamesSession(chrome.storage.session);
    const record = await session.read();
    return (!record || record.phase === 'final') && (await session.legacyLeaseClear());
  } catch {
    return false;
  }
}
