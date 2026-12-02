import {
  CHATGPT_GRAMMAR_WORKER_MS,
  requestGrammarFields,
  snapshotChatGptRequestGrammarResult,
  type ChatGptRequestGrammarResult,
} from './chatgpt-request-grammar-contract';

export const INTERACTIVE_GRAMMAR_SCHEMA = 'liska-chatgpt-interactive-grammar/1';

export interface InteractiveIdentity {
  readonly schema: typeof INTERACTIVE_GRAMMAR_SCHEMA;
  readonly kind: 'interactive-show-more';
  readonly runId: string;
  readonly startedAt: number;
  readonly deadlineAt: number;
}

export type InteractiveOutcome =
  | ChatGptRequestGrammarResult
  | { readonly status: 'interrupted'; readonly cleanup: 'not-created' | 'closed' };

export type InteractiveFinal = InteractiveIdentity & {
  readonly phase: 'final';
  readonly finishedAt: number;
  readonly outcome: InteractiveOutcome;
};

const ERRORS = [
  'invalid-sender',
  'invalid-message',
  'source-required',
  'permission-unavailable',
  'operation-in-progress',
  'worker-timeout',
  'session-unavailable',
] as const;

export type InteractiveGrammarView =
  | { readonly state: 'idle' }
  | { readonly state: 'error'; readonly code: (typeof ERRORS)[number] }
  | {
      readonly state: 'running';
      readonly runId: string;
      readonly phase: 'preparing' | 'ready' | 'finishing';
    }
  | { readonly state: 'interrupted'; readonly runId: string; readonly cleanup: 'uncertain' }
  | { readonly state: 'final'; readonly record: InteractiveFinal };

export const SESSION_UNAVAILABLE = { state: 'error', code: 'session-unavailable' } as const;

export const INTERACTIVE_IDENTITY_KEYS = ['schema', 'kind', 'runId', 'startedAt', 'deadlineAt'];

function validRunId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?![\s\S])/.test(value)
  );
}

export function safeGrammarInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function parseInteractiveIdentity(fields: unknown[]): InteractiveIdentity {
  const [schema, kind, runId, startedAt, deadlineAt] = fields;
  if (
    schema !== INTERACTIVE_GRAMMAR_SCHEMA ||
    kind !== 'interactive-show-more' ||
    !validRunId(runId) ||
    !safeGrammarInteger(startedAt) ||
    !safeGrammarInteger(deadlineAt) ||
    deadlineAt !== startedAt + CHATGPT_GRAMMAR_WORKER_MS
  )
    throw new Error('Invalid interactive grammar identity');
  return { schema, kind, runId, startedAt, deadlineAt };
}

export function snapshotInteractiveFinal(raw: unknown): InteractiveFinal {
  const fields = requestGrammarFields(raw, [
    ...INTERACTIVE_IDENTITY_KEYS,
    'phase',
    'finishedAt',
    'outcome',
  ]);
  const identity = parseInteractiveIdentity(fields);
  const [, , , , , phase, finishedAt, rawOutcome] = fields;
  if (phase !== 'final' || !safeGrammarInteger(finishedAt) || finishedAt < identity.startedAt)
    throw new Error('Invalid interactive grammar timing');
  const receipt = snapshotChatGptRequestGrammarResult(rawOutcome);
  if (receipt && (receipt.cleanup === 'closed' || receipt.cleanup === 'not-created'))
    return { ...identity, phase, finishedAt, outcome: receipt };
  const [status, cleanup] = requestGrammarFields(rawOutcome, ['status', 'cleanup']);
  if (status !== 'interrupted' || (cleanup !== 'closed' && cleanup !== 'not-created'))
    throw new Error('Invalid interactive grammar outcome');
  return { ...identity, phase, finishedAt, outcome: { status, cleanup } };
}

export function isReadInteractiveGrammarMessage(raw: unknown): boolean {
  try {
    return requestGrammarFields(raw, ['action'])[0] === 'readChatGptInteractiveGrammar';
  } catch {
    return false;
  }
}

function isRunningPhase(value: unknown): value is 'preparing' | 'ready' | 'finishing' {
  return value === 'preparing' || value === 'ready' || value === 'finishing';
}

/** Popup validates the exact public shape; the lease's ownership fields never cross this route. */
export function snapshotInteractiveGrammarView(raw: unknown): InteractiveGrammarView {
  try {
    if (typeof raw !== 'object' || raw === null) return SESSION_UNAVAILABLE;
    const state: unknown = Object.getOwnPropertyDescriptor(raw, 'state')?.value;
    switch (state) {
      case 'idle':
        requestGrammarFields(raw, ['state']);
        return { state };
      case 'error': {
        const [, code] = requestGrammarFields(raw, ['state', 'code']);
        const known = ERRORS.find(value => value === code);
        return known ? { state, code: known } : SESSION_UNAVAILABLE;
      }
      case 'running': {
        const [, runId, phase] = requestGrammarFields(raw, ['state', 'runId', 'phase']);
        if (validRunId(runId) && isRunningPhase(phase)) return { state, runId, phase };
        break;
      }
      case 'interrupted': {
        const [, runId, cleanup] = requestGrammarFields(raw, ['state', 'runId', 'cleanup']);
        if (validRunId(runId) && cleanup === 'uncertain') return { state, runId, cleanup };
        break;
      }
      case 'final': {
        const [, record] = requestGrammarFields(raw, ['state', 'record']);
        return { state, record: snapshotInteractiveFinal(record) };
      }
    }
  } catch {
    // Invalid records and inaccessible session state have the same safe public failure.
  }
  return SESSION_UNAVAILABLE;
}
