import {
  HEADER_NAMES_SCHEMA,
  HEADER_NAMES_WORKER_MS,
  snapshotHeaderNamesOutcome,
  type HeaderNamesOutcome,
} from './chatgpt-interactive-header-names-evidence';
import {
  GRAMMAR_NONCE,
  requestGrammarFields,
  selectedChatGptRequestGrammarTarget,
  type ChatGptRequestGrammarTarget,
} from './chatgpt-request-grammar-contract';

export const START_HEADER_NAMES = 'startChatGptInteractiveHeaderNames';
export const READ_HEADER_NAMES = 'readChatGptInteractiveHeaderNames';
export const HEADER_NAMES_IDENTITY_KEYS = ['schema', 'kind', 'runId', 'startedAt', 'deadlineAt'];
const LEGACY_HEADER_NAMES_SCHEMA = 'liska-chatgpt-interactive-header-names/1';
const LEGACY_HEADER_NAMES_WORKER_MS = 25_000;

export interface HeaderNamesIdentity {
  readonly schema: typeof HEADER_NAMES_SCHEMA;
  readonly kind: 'interactive-header-names';
  readonly runId: string;
  readonly startedAt: number;
  readonly deadlineAt: number;
}

export type HeaderNamesFinal = HeaderNamesIdentity & {
  readonly phase: 'final';
  readonly finishedAt: number;
  readonly outcome: HeaderNamesOutcome;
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

type ViewState =
  | { readonly state: 'idle' }
  | { readonly state: 'error'; readonly code: (typeof ERRORS)[number] }
  | {
      readonly state: 'running';
      readonly runId: string;
      readonly phase: 'preparing' | 'ready' | 'finishing';
    }
  | {
      readonly state: 'interrupted';
      readonly runId: string;
      readonly code: 'cleanup-uncertain';
      readonly cleanup: 'uncertain';
    }
  | { readonly state: 'final'; readonly record: HeaderNamesFinal };

export type HeaderNamesView = ViewState & { readonly schema: typeof HEADER_NAMES_SCHEMA };

export function headerNamesView(state: ViewState): HeaderNamesView {
  return { schema: HEADER_NAMES_SCHEMA, ...state };
}

export const HEADER_NAMES_SESSION_UNAVAILABLE = headerNamesView({
  state: 'error',
  code: 'session-unavailable',
});

export function validHeaderNamesRunId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?![\s\S])/.test(value)
  );
}

export function safeHeaderNamesInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function parseHeaderNamesIdentity(fields: unknown[]): HeaderNamesIdentity {
  return parseIdentity(fields, HEADER_NAMES_SCHEMA, HEADER_NAMES_WORKER_MS);
}

function parseIdentity<Schema extends string>(
  fields: unknown[],
  expectedSchema: Schema,
  workerMs: number
) {
  const [schema, kind, runId, startedAt, deadlineAt] = fields;
  if (
    schema !== expectedSchema ||
    kind !== 'interactive-header-names' ||
    !validHeaderNamesRunId(runId) ||
    !safeHeaderNamesInteger(startedAt) ||
    !safeHeaderNamesInteger(deadlineAt) ||
    deadlineAt !== startedAt + workerMs
  )
    throw new Error('Invalid header names identity');
  return { schema: expectedSchema, kind, runId, startedAt, deadlineAt } as const;
}

export function snapshotHeaderNamesFinal(raw: unknown): HeaderNamesFinal {
  return snapshotFinal(raw, HEADER_NAMES_SCHEMA, HEADER_NAMES_WORKER_MS);
}

/** Admission only: V1 shares the exact final shape and outcome contract with V2. */
export function validateLegacyHeaderNamesFinal(raw: unknown): void {
  snapshotFinal(raw, LEGACY_HEADER_NAMES_SCHEMA, LEGACY_HEADER_NAMES_WORKER_MS);
}

function snapshotFinal<Schema extends string>(raw: unknown, schema: Schema, workerMs: number) {
  const fields = requestGrammarFields(raw, [
    ...HEADER_NAMES_IDENTITY_KEYS,
    'phase',
    'finishedAt',
    'outcome',
  ]);
  const identity = parseIdentity(fields, schema, workerMs);
  const [, , , , , phase, finishedAt, outcome] = fields;
  if (phase !== 'final' || !safeHeaderNamesInteger(finishedAt) || finishedAt < identity.startedAt)
    throw new Error('Invalid header names timing');
  return { ...identity, phase, finishedAt, outcome: snapshotHeaderNamesOutcome(outcome) } as const;
}

function viewFields(raw: unknown, fields: string[]): unknown[] {
  const [schema, , ...data] = requestGrammarFields(raw, ['schema', 'state', ...fields]);
  if (schema !== HEADER_NAMES_SCHEMA) throw new Error('Wrong popup receipt schema');
  return data;
}

function isRunningPhase(value: unknown): value is 'preparing' | 'ready' | 'finishing' {
  return value === 'preparing' || value === 'ready' || value === 'finishing';
}

function interruptedView(raw: unknown): HeaderNamesView | undefined {
  const [runId, cleanup, code] = viewFields(raw, ['runId', 'cleanup', 'code']);
  if (validHeaderNamesRunId(runId) && cleanup === 'uncertain' && code === 'cleanup-uncertain')
    return headerNamesView({ state: 'interrupted', runId, cleanup, code });
  return undefined;
}

export function snapshotHeaderNamesView(raw: unknown): HeaderNamesView {
  try {
    if (typeof raw !== 'object' || raw === null) return HEADER_NAMES_SESSION_UNAVAILABLE;
    const state: unknown = Object.getOwnPropertyDescriptor(raw, 'state')?.value;
    switch (state) {
      case 'idle':
        viewFields(raw, []);
        return headerNamesView({ state });
      case 'error': {
        const [code] = viewFields(raw, ['code']);
        const known = ERRORS.find(value => value === code);
        if (known) return headerNamesView({ state, code: known });
        break;
      }
      case 'running': {
        const [runId, phase] = viewFields(raw, ['runId', 'phase']);
        if (validHeaderNamesRunId(runId) && isRunningPhase(phase))
          return headerNamesView({ state, runId, phase });
        break;
      }
      case 'interrupted':
        return interruptedView(raw) ?? HEADER_NAMES_SESSION_UNAVAILABLE;
      case 'final': {
        const [record] = viewFields(raw, ['record']);
        return headerNamesView({ state, record: snapshotHeaderNamesFinal(record) });
      }
    }
  } catch {
    // Invalid or inaccessible session state has the same fixed public failure.
  }
  return HEADER_NAMES_SESSION_UNAVAILABLE;
}

export function snapshotStartHeaderNames(raw: unknown): ChatGptRequestGrammarTarget | undefined {
  try {
    const [action, target] = requestGrammarFields(raw, ['action', 'target']);
    if (action !== START_HEADER_NAMES) return undefined;
    const [id, windowId, url] = requestGrammarFields(target, ['tabId', 'windowId', 'url']);
    if (typeof id === 'number' && typeof windowId === 'number' && typeof url === 'string')
      return selectedChatGptRequestGrammarTarget([{ id, windowId, url, active: true }]);
  } catch {
    // No inherited or accessor-backed message fields.
  }
  return undefined;
}

export function isReadHeaderNames(raw: unknown): boolean {
  try {
    return requestGrammarFields(raw, ['action'])[0] === READ_HEADER_NAMES;
  } catch {
    return false;
  }
}

export function validHeaderNamesNonce(value: unknown): value is string {
  return typeof value === 'string' && GRAMMAR_NONCE.test(value);
}
