/** Existing popup protocol; the pure picker projection is also used by the catalog page. */
import { collectorFields, isSlotId, validSlotLabel } from './account-slot-read-contract';
export {
  collectorFields,
  slotDisplayLabel,
  validSlotLabel,
  slotInventory,
  snapshotSlotInventory,
  type PickerSlot,
  type SlotInventory,
} from './account-slot-read-contract';

export interface NewSlotTarget {
  readonly kind: 'new';
  readonly slotId: string;
  readonly label: string;
}
export type SlotTarget = NewSlotTarget | { readonly kind: 'existing'; readonly slotId: string };
export function newSlotId(): string {
  return (
    'account-slot/1:' +
    Array.from(crypto.getRandomValues(new Uint8Array(16)), b =>
      b.toString(16).padStart(2, '0')
    ).join('')
  );
}
export function snapshotSlotTarget(v: unknown): SlotTarget | undefined {
  try {
    if (!v || typeof v !== 'object') return;
    const kind = Object.getOwnPropertyDescriptor(v, 'kind');
    if (!kind || !('value' in kind)) return;
    const d = collectorFields(
      v,
      kind.value === 'new' ? ['kind', 'slotId', 'label'] : ['kind', 'slotId'],
      kind,
      'kind'
    );
    if (!d || !isSlotId(d.slotId)) return;
    if (d.kind === 'existing' && !('label' in d)) return { kind: 'existing', slotId: d.slotId };
    if (d.kind === 'new' && validSlotLabel(d.label))
      return { kind: 'new', slotId: d.slotId, label: d.label };
  } catch {
    /* reject non-data input */
  }
}
export type SlotRequest =
  | { action: 'listAccountCatalogSlots' }
  | { action: 'adoptLegacyClaudeCatalog'; slot: NewSlotTarget };
export function snapshotSlotRequest(
  value: unknown,
  action: PropertyDescriptor
): SlotRequest | undefined {
  try {
    if (action.value === 'listAccountCatalogSlots') {
      if (collectorFields(value, ['action'], action)) return { action: 'listAccountCatalogSlots' };
    } else if (action.value === 'adoptLegacyClaudeCatalog') {
      const data = collectorFields(value, ['action', 'slot'], action);
      const slot = snapshotSlotTarget(data?.slot);
      if (slot?.kind === 'new') return { action: 'adoptLegacyClaudeCatalog', slot };
    }
  } catch {
    /* reject non-data input */
  }
}

const adoptionCodes = [
  'created',
  'already-created',
  'legacy-absent',
  'legacy-empty',
  'invalid-sender',
  'invalid-message',
  'source-cancelled',
  'source-unsupported',
  'source-unavailable',
  'source-read-unknown',
  'source-corrupt',
  'destination-conflict',
  'destination-capacity',
  'destination-quota',
  'destination-corrupt',
  'destination-unsupported',
  'destination-cancelled',
  'destination-unavailable',
  'destination-outcome-unknown',
  'result-invalid',
] as const;
export type AdoptionCode = (typeof adoptionCodes)[number];
export type CopyVerification =
  | 'not-performed'
  | 'verified'
  | 'owner-mismatch'
  | 'readback-unavailable';
export type CopyCleanup = 'not-opened' | 'closed' | 'close-failed';
export function adoptionReceipt(
  code: AdoptionCode,
  verification: CopyVerification = 'not-performed',
  cleanup: CopyCleanup = 'not-opened'
) {
  const copied = code === 'created' || code === 'already-created';
  return {
    schema: 'liska-legacy-catalog-copy/1' as const,
    status: copied ? ('copied' as const) : ('stopped' as const),
    code,
    retention: copied ? ('owner-committed' as const) : ('not-confirmed' as const),
    verification,
    cleanup,
  };
}
export type AdoptionReceipt = ReturnType<typeof adoptionReceipt>;
export function snapshotAdoptionReceipt(value: unknown): AdoptionReceipt | undefined {
  try {
    const data = collectorFields(value, Object.keys(adoptionReceipt('result-invalid')));
    if (!data || !adoptionCodes.includes(data.code as AdoptionCode)) return;
    const code = data.code as AdoptionCode;
    if (!['not-opened', 'closed', 'close-failed'].includes(data.cleanup as string)) return;
    if (code === 'created' || code === 'already-created') {
      if (
        !['verified', 'owner-mismatch', 'readback-unavailable'].includes(
          data.verification as string
        ) ||
        data.cleanup === 'not-opened'
      )
        return;
    } else if (
      data.verification !== 'not-performed' ||
      (!code.startsWith('destination-') && data.cleanup !== 'not-opened')
    )
      return;
    const receipt = adoptionReceipt(
      code,
      data.verification as CopyVerification,
      data.cleanup as CopyCleanup
    );
    if (Object.entries(receipt).every(([key, val]) => data[key] === val)) return receipt;
  } catch {
    /* reject non-data input */
  }
}
