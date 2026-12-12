import { collectorFields } from './account-slot-read-contract';
import { validRevision, validSlotId } from './chatgpt-local-slot-contract';

export const INSPECT_SCOPE_BINDING = 'inspectChatGptLocalScopeBinding';
export const PREPARE_SCOPE_BINDING = 'prepareChatGptLocalScopeBinding';
export const RETAIN_SCOPE_BINDING = 'retainChatGptLocalScopeBinding';
export const FORGET_SCOPE_BINDING = 'forgetChatGptLocalScopeBinding';
export const SCOPE_BINDING_ACK = 'retain-linkable-client-request-input-locally/1';
export const SCOPE_BINDING_HANDLE_MS = 60_000;

const actions = [
  INSPECT_SCOPE_BINDING,
  PREPARE_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  FORGET_SCOPE_BINDING,
] as const;
export type ScopeBindingAction = (typeof actions)[number];

export type ScopeBindingTarget = Readonly<{ slotId: string; expectedRevision: number }>;
export type ScopeBindingRequest = ScopeBindingTarget &
  (
    | Readonly<{ action: Exclude<ScopeBindingAction, typeof RETAIN_SCOPE_BINDING> }>
    | Readonly<{
        action: typeof RETAIN_SCOPE_BINDING;
        acknowledgement: typeof SCOPE_BINDING_ACK;
        handle: string;
      }>
  );

export function isScopeBindingAction(value: unknown): value is ScopeBindingAction {
  return actions.some(action => action === value);
}

function isHandle(value: unknown): value is string {
  return typeof value === 'string' && value.length === 32 && !/[^0-9a-f]/u.test(value);
}

export function snapshotScopeBindingRequest(
  value: unknown,
  entry: PropertyDescriptor
): ScopeBindingRequest | undefined {
  try {
    const action: unknown = entry.value;
    if (!isScopeBindingAction(action)) return;
    const keys = ['action', 'slotId', 'expectedRevision'];
    const row = collectorFields(
      value,
      action === RETAIN_SCOPE_BINDING ? [...keys, 'acknowledgement', 'handle'] : keys,
      entry
    );
    if (!row || !validSlotId(row.slotId) || !validRevision(row.expectedRevision)) return;
    const target = { slotId: row.slotId, expectedRevision: row.expectedRevision };
    if (action !== RETAIN_SCOPE_BINDING) return { action, ...target };
    if (row.acknowledgement === SCOPE_BINDING_ACK && isHandle(row.handle))
      return { action, ...target, acknowledgement: SCOPE_BINDING_ACK, handle: row.handle };
  } catch {
    return;
  }
}

const REPLY_SCHEMA = 'liska-chatgpt-local-scope-binding-result/1';
const commonCodes = [
  'invalid-sender',
  'invalid-message',
  'result-invalid',
  'operation-in-progress',
  'slot-changed',
  'unavailable',
  'unsupported',
  'corrupt',
  'aborted',
  'quota-exceeded',
  'timed-out',
  'version-changed',
] as const;

const actionCodes = {
  [INSPECT_SCOPE_BINDING]: ['absent', 'present'],
  [PREPARE_SCOPE_BINDING]: ['evidence-unavailable'],
  [RETAIN_SCOPE_BINDING]: [
    'retained',
    'unchanged',
    'conflict',
    'full',
    'consent-invalid',
    'evidence-changed',
    'outcome-unknown',
  ],
  [FORGET_SCOPE_BINDING]: ['absent', 'forgotten', 'outcome-unknown'],
} as const;
export type ScopeBindingCode =
  | (typeof commonCodes)[number]
  | (typeof actionCodes)[ScopeBindingAction][number];
export type ScopeBindingResult =
  | Readonly<{ schema: typeof REPLY_SCHEMA; code: ScopeBindingCode }>
  | Readonly<{ schema: typeof REPLY_SCHEMA; code: 'prepared'; handle: string }>;

export function scopeBindingResult(code: ScopeBindingCode): ScopeBindingResult {
  return { schema: REPLY_SCHEMA, code };
}

export function preparedScopeBinding(handle: string): ScopeBindingResult {
  return { schema: REPLY_SCHEMA, code: 'prepared', handle };
}

export function snapshotScopeBindingResult(
  value: unknown,
  action: ScopeBindingAction
): ScopeBindingResult | undefined {
  try {
    if (action === PREPARE_SCOPE_BINDING) {
      const prepared = collectorFields(value, ['schema', 'code', 'handle']);
      if (
        prepared?.schema === REPLY_SCHEMA &&
        prepared.code === 'prepared' &&
        isHandle(prepared.handle)
      )
        return preparedScopeBinding(prepared.handle);
    }
    const row = collectorFields(value, ['schema', 'code']);
    if (
      row?.schema === REPLY_SCHEMA &&
      [...commonCodes, ...actionCodes[action]].some(code => code === row.code)
    )
      return scopeBindingResult(row.code as ScopeBindingCode);
  } catch {
    return;
  }
}
