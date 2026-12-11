/** Read-only picker projection; no mutation request or generator. */
export function collectorFields(
  value: unknown,
  keys: readonly string[],
  entryDescriptor?: PropertyDescriptor,
  entryKey = 'action'
): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const proto = Object.getPrototypeOf(value);
  if (proto !== null && proto !== Object.prototype) return;
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.length !== keys.length || keys.some(key => !ownKeys.includes(key))) return;
  const snapshot: Record<string, unknown> = Object.create(null);
  for (const key of keys) {
    const descriptor =
      key === entryKey && entryDescriptor
        ? entryDescriptor
        : Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor?.enumerable || !('value' in descriptor)) return;
    snapshot[key] = descriptor.value;
  }
  return snapshot;
}

export interface PickerSlot {
  readonly provider: 'claude';
  readonly slotId: string;
  readonly label: string;
}
const SLOT_PREFIX = 'account-slot/1:';
export function isSlotId(v: unknown): v is string {
  return typeof v === 'string' && /^account-slot\/1:[0-9a-f]{32}$/u.test(v);
}
/** Give every label a short suffix, extending it until the displayed suffix is unique. */
export function slotDisplayLabel(slot: PickerSlot, slots: readonly PickerSlot[]): string {
  const hex = slot.slotId.slice(SLOT_PREFIX.length);
  let length = 6;
  while (
    length < hex.length &&
    slots.some(
      item => item.slotId !== slot.slotId && item.slotId.slice(-length) === hex.slice(-length)
    )
  )
    length++;
  return `${slot.label} · ${hex.slice(-length)}`;
}
export function validSlotLabel(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    v.length > 0 &&
    v.length <= 160 &&
    v === v.trim() &&
    v === v.normalize('NFC') &&
    !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(v) &&
    [...v].length <= 80 &&
    new TextEncoder().encode(v).length <= 256
  );
}
const inventoryCodes = [
  'listed',
  'unavailable',
  'invalid-sender',
  'invalid-message',
  'result-invalid',
] as const;
type InventoryCode = (typeof inventoryCodes)[number];
export function slotInventory(code: InventoryCode, slots: readonly PickerSlot[] = []) {
  return { schema: 'liska-account-slot-picker/1' as const, code, slots };
}
export type SlotInventory = ReturnType<typeof slotInventory>;
function pickerRow(array: unknown[], index: number): PickerSlot | undefined {
  const desc = Object.getOwnPropertyDescriptor(array, String(index));
  if (!desc?.enumerable || !('value' in desc)) return;
  const row = collectorFields(desc.value, ['provider', 'slotId', 'label']);
  if (row?.provider === 'claude' && isSlotId(row.slotId) && validSlotLabel(row.label))
    return { provider: 'claude', slotId: row.slotId, label: row.label };
}
function pickerRows(array: unknown): PickerSlot[] | undefined {
  if (!Array.isArray(array) || Object.getPrototypeOf(array) !== Array.prototype) return;
  const length = Object.getOwnPropertyDescriptor(array, 'length')?.value as number;
  if (
    !Number.isSafeInteger(length) ||
    length < 0 ||
    length > 16 ||
    Reflect.ownKeys(array).length !== length + 1
  )
    return;
  const slots: PickerSlot[] = [];
  for (let i = 0; i < length; i++) {
    const row = pickerRow(array, i);
    if (!row || slots.some(s => s.slotId === row.slotId)) return;
    slots.push(row);
  }
  return slots;
}
export function snapshotSlotInventory(value: unknown): SlotInventory | undefined {
  try {
    const d = collectorFields(value, ['schema', 'code', 'slots']);
    if (
      !d ||
      d.schema !== 'liska-account-slot-picker/1' ||
      !inventoryCodes.includes(d.code as InventoryCode)
    )
      return;
    const slots = pickerRows(d.slots);
    if (slots && (d.code === 'listed' || slots.length === 0))
      return slotInventory(d.code as InventoryCode, slots);
  } catch {
    return;
  }
}
