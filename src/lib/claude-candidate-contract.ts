import { collectorFields, isSlotId } from './account-slot-read-contract';
import { snapshotCollectorSource } from './claude-account-collector-contract';
import { snapshotUpdateReceipt, type UpdateReceipt } from './claude-update-check-contract';

export const RECORD_CLAUDE_CANDIDATE = 'recordClaudeCandidateOnly';
const isHandle = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(value);

export function readCandidateRequest(raw: unknown, entry?: PropertyDescriptor) {
  try {
    const r = collectorFields(raw, ['action', 'slotId', 'source', 'handle'], entry);
    if (r?.action !== RECORD_CLAUDE_CANDIDATE || !isSlotId(r.slotId) || !isHandle(r.handle)) return;
    const source = snapshotCollectorSource(r.source);
    if (source)
      return {
        action: RECORD_CLAUDE_CANDIDATE,
        source,
        slotId: r.slotId,
        handle: r.handle,
      } as const;
  } catch {
    return;
  }
}
export type CandidateRequest = NonNullable<ReturnType<typeof readCandidateRequest>>;
type Offer = { receipt: UpdateReceipt; available: true; handle: string };
export type UpdateReply = UpdateReceipt | Offer;
/** The aggregate receipt is unchanged; only a single eligible observation has an offer. */
export function snapshotUpdateReply(raw: unknown): UpdateReply | undefined {
  try {
    const plain = snapshotUpdateReceipt(raw);
    if (plain) return plain;
    const d = collectorFields(raw, ['receipt', 'available', 'handle']);
    if (!d || d.available !== true || !isHandle(d.handle)) return;
    const receipt = snapshotUpdateReceipt(d.receipt);
    if (receipt?.code === 'compared' && receipt.changed + receipt.new + receipt.incomparable === 1)
      return { receipt, available: true, handle: d.handle };
  } catch {
    return;
  }
}
const codes = [
  'invalid-sender',
  'invalid-message',
  'result-invalid',
  'handle-unavailable',
  'operation-in-progress',
  'context-invalid',
  'baseline-changed',
  'storage-unavailable',
  'capacity',
  'conflict',
  'quota-exceeded',
  'transaction-aborted',
  'transaction-outcome-unknown',
  'recorded',
  'already-recorded',
] as const;
export type CandidateCode = (typeof codes)[number];
export function candidateReceipt(code: CandidateCode, contextValid = false) {
  return {
    schema: 'liska-claude-slot-candidate-receipt/1' as const,
    status:
      code === 'recorded' || code === 'already-recorded'
        ? ('saved' as const)
        : code === 'transaction-outcome-unknown' || code === 'result-invalid'
          ? ('unknown' as const)
          : ('stopped' as const),
    code,
    recorded: Number(code === 'recorded'),
    reconciled: Number(code === 'already-recorded'),
    contextValid,
    operations: 0,
    providerRequests: 0,
    listRequests: 0,
    detailRequests: 0,
    exportDispatches: 0,
    downloads: 0,
    destinationWrites: 0,
    schedulerActions: 0,
  };
}
export function snapshotCandidateReceipt(raw: unknown) {
  try {
    const r = collectorFields(raw, Object.keys(candidateReceipt('invalid-message')));
    if (!r || !codes.includes(r.code as CandidateCode) || typeof r.contextValid !== 'boolean')
      return;
    const receipt = candidateReceipt(r.code as CandidateCode, r.contextValid);
    if (receipt.status !== 'saved' && receipt.contextValid) return;
    if (Object.entries(receipt).every(([k, v]) => Object.is(r[k], v))) return receipt;
  } catch {
    return;
  }
}
