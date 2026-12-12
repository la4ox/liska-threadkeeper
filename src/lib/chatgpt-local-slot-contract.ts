import { collectorFields, validSlotLabel } from './account-slot-read-contract';

export { validSlotLabel };
export const SLOT_LIMIT = 16;
export const SLOT_BYTE_LIMIT = 512;
export const SLOT_PREFIX = 'chatgpt-local-slot/1:';
const SLOT_SCHEMA = 'liska-chatgpt-local-slot/1';

export interface ChatGptLocalSlot {
  readonly schema: typeof SLOT_SCHEMA;
  readonly provider: 'chatgpt';
  readonly slotId: string;
  readonly label: string;
  readonly revision: number;
}

export function localSlotDisplayLabel(
  slot: ChatGptLocalSlot,
  slots: readonly ChatGptLocalSlot[]
): string {
  let length = 6;
  while (
    length < 32 &&
    slots.some(
      other =>
        other.slotId !== slot.slotId && other.slotId.slice(-length) === slot.slotId.slice(-length)
    )
  )
    length++;
  return `${slot.label} · ${slot.slotId.slice(-length)}`;
}

export function newSlotId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return SLOT_PREFIX + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function validSlotId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^chatgpt-local-slot\/1:[0-9a-f]{32}$/u.test(value) &&
    value.length === SLOT_PREFIX.length + 32
  );
}

export function validRevision(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && !Object.is(value, -0)
  );
}

export function localSlot(slotId: string, label: string, revision: number): ChatGptLocalSlot {
  return { schema: SLOT_SCHEMA, provider: 'chatgpt', slotId, label, revision };
}

export function snapshotLocalSlot(value: unknown): ChatGptLocalSlot | undefined {
  try {
    const row = collectorFields(value, ['schema', 'provider', 'slotId', 'label', 'revision']);
    if (
      row?.schema === SLOT_SCHEMA &&
      row.provider === 'chatgpt' &&
      validSlotId(row.slotId) &&
      validSlotLabel(row.label) &&
      validRevision(row.revision)
    ) {
      const slot = localSlot(row.slotId, row.label, row.revision);
      if (new TextEncoder().encode(JSON.stringify(slot)).length <= SLOT_BYTE_LIMIT) return slot;
    }
  } catch {
    return;
  }
}

export const LIST_LOCAL_SLOTS = 'listChatGptLocalSlots';
export const CREATE_LOCAL_SLOT = 'createChatGptLocalSlot';
export const RENAME_LOCAL_SLOT = 'renameChatGptLocalSlot';

export type LocalSlotMutation =
  | Readonly<{ action: typeof CREATE_LOCAL_SLOT; slotId: string; label: string }>
  | Readonly<{
      action: typeof RENAME_LOCAL_SLOT;
      slotId: string;
      label: string;
      expectedRevision: number;
    }>;
export type LocalSlotRequest = Readonly<{ action: typeof LIST_LOCAL_SLOTS }> | LocalSlotMutation;

export function snapshotLocalSlotRequest(
  value: unknown,
  entry: PropertyDescriptor
): LocalSlotRequest | undefined {
  try {
    const action: unknown = entry.value;
    if (action === LIST_LOCAL_SLOTS && collectorFields(value, ['action'], entry)) return { action };
    if (action !== CREATE_LOCAL_SLOT && action !== RENAME_LOCAL_SLOT) return;
    const keys =
      action === CREATE_LOCAL_SLOT
        ? ['action', 'slotId', 'label']
        : ['action', 'slotId', 'label', 'expectedRevision'];
    const row = collectorFields(value, keys, entry);
    if (!row || !validSlotId(row.slotId) || !validSlotLabel(row.label)) return;
    if (action === CREATE_LOCAL_SLOT) return { action, slotId: row.slotId, label: row.label };
    if (validRevision(row.expectedRevision))
      return {
        action,
        slotId: row.slotId,
        label: row.label,
        expectedRevision: row.expectedRevision,
      };
  } catch {
    return;
  }
}

const failures = [
  'invalid-sender',
  'invalid-message',
  'result-invalid',
  'unavailable',
  'unsupported',
  'corrupt',
  'aborted',
  'quota-exceeded',
  'timed-out',
  'version-changed',
] as const;
export type LocalSlotFailure = (typeof failures)[number];
const mutationFailures = ['outcome-unknown', 'conflict', 'full', 'revision-limit'] as const;
type MutationFailure = LocalSlotFailure | (typeof mutationFailures)[number];
type MutationSuccess = 'created' | 'already-created' | 'renamed' | 'unchanged';
const LIST_SCHEMA = 'liska-chatgpt-local-slot-inventory/1';
const MUTATION_SCHEMA = 'liska-chatgpt-local-slot-mutation/1';

export function localSlotInventory(
  code: 'listed' | LocalSlotFailure,
  slots: readonly ChatGptLocalSlot[] = []
) {
  return { schema: LIST_SCHEMA, code, slots };
}
export type LocalSlotInventory = ReturnType<typeof localSlotInventory>;

type FailedMutation = {
  schema: typeof MUTATION_SCHEMA;
  code: MutationFailure;
  slot: null;
};
type SuccessfulMutation = {
  schema: typeof MUTATION_SCHEMA;
  code: MutationSuccess;
  slot: ChatGptLocalSlot;
};
export type LocalSlotMutationResult = FailedMutation | SuccessfulMutation;
export function localSlotMutation(code: MutationFailure): FailedMutation;
export function localSlotMutation(
  code: MutationSuccess,
  slot: ChatGptLocalSlot
): SuccessfulMutation;
export function localSlotMutation(
  code: MutationFailure | MutationSuccess,
  slot: ChatGptLocalSlot | null = null
) {
  return { schema: MUTATION_SCHEMA, code, slot };
}
function snapshotRows(value: unknown): ChatGptLocalSlot[] | undefined {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return;
  const length = Object.getOwnPropertyDescriptor(value, 'length')?.value as number;
  if (
    !Number.isSafeInteger(length) ||
    length < 0 ||
    length > SLOT_LIMIT ||
    Reflect.ownKeys(value).length !== length + 1
  )
    return;
  const rows: ChatGptLocalSlot[] = [];
  for (let index = 0; index < length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor?.enumerable || !('value' in descriptor)) return;
    const row = snapshotLocalSlot(descriptor.value);
    if (!row || rows.some(item => item.slotId === row.slotId)) return;
    rows.push(row);
  }
  return rows;
}

export function snapshotLocalSlotInventory(value: unknown): LocalSlotInventory | undefined {
  try {
    const row = collectorFields(value, ['schema', 'code', 'slots']);
    if (row?.schema !== LIST_SCHEMA) return;
    const slots = snapshotRows(row.slots);
    if (!slots) return;
    if (row.code === 'listed') return localSlotInventory('listed', slots);
    if (!slots.length && failures.includes(row.code as LocalSlotFailure))
      return localSlotInventory(row.code as LocalSlotFailure);
  } catch {
    return;
  }
}

function failedMutation(code: unknown, request?: LocalSlotMutation): FailedMutation | undefined {
  if (failures.includes(code as LocalSlotFailure))
    return localSlotMutation(code as LocalSlotFailure);
  if (!request || !mutationFailures.includes(code as (typeof mutationFailures)[number])) return;
  if (code === 'full' && request.action !== CREATE_LOCAL_SLOT) return;
  if (code === 'revision-limit' && request.action !== RENAME_LOCAL_SLOT) return;
  return localSlotMutation(code as MutationFailure);
}

function successfulMutation(
  code: unknown,
  slot: ChatGptLocalSlot,
  request: LocalSlotMutation
): SuccessfulMutation | undefined {
  if (slot.slotId !== request.slotId || slot.label !== request.label) return;
  if (request.action === CREATE_LOCAL_SLOT) {
    if ((code === 'created' || code === 'already-created') && slot.revision === 0)
      return localSlotMutation(code, slot);
  } else if (
    (code === 'renamed' && slot.revision === request.expectedRevision + 1) ||
    (code === 'unchanged' && slot.revision === request.expectedRevision)
  ) {
    return localSlotMutation(code, slot);
  }
}

/** A success must describe the exact request and the one permissible resulting revision. */
export function snapshotLocalSlotMutation(
  value: unknown,
  request?: LocalSlotMutation
): LocalSlotMutationResult | undefined {
  try {
    const row = collectorFields(value, ['schema', 'code', 'slot']);
    if (row?.schema !== MUTATION_SCHEMA) return;
    if (row.slot === null) return failedMutation(row.code, request);
    const slot = snapshotLocalSlot(row.slot);
    if (slot && request) return successfulMutation(row.code, slot, request);
  } catch {
    return;
  }
}
