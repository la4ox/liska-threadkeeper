import { collectorFields, isSlotId } from '../lib/account-slot-read-contract';

export const RECOVERY_PAGE = 'src/claude-owner-recovery/claude-owner-recovery.html';
export const PREPARE_RECOVERY = 'prepareClaudeOwnerRecoveryCapsule';
export const RECOVERY_CONSENT = 'export-private-unencrypted-owner-recovery-metadata/1';
export const MAX_CAPSULE_BYTES = 384 * 1024;
const STOP_CODES = [
  'invalid-sender',
  'invalid-request',
  'busy',
  'owner-unavailable',
  'retained-state',
  'source-changed',
  'storage-unavailable',
  'timeout',
  'prepare-failed',
] as const;
export type StopCode = (typeof STOP_CODES)[number];

export function recoveryRequest(slotId: string) {
  return { action: PREPARE_RECOVERY, slotId, consent: RECOVERY_CONSENT };
}

export function readRecoveryRequest(raw: unknown, action: PropertyDescriptor) {
  try {
    const data = collectorFields(raw, ['action', 'slotId', 'consent'], action);
    if (
      data?.action === PREPARE_RECOVERY &&
      data.consent === RECOVERY_CONSENT &&
      isSlotId(data.slotId)
    )
      return recoveryRequest(data.slotId);
  } catch {
    /* A non-data envelope has no route authority. */
  }
}

// Public receipt excludes the private transport body, picker data and all source identities.
export const stopped = (code: StopCode) => ({ status: 'stopped' as const, code });
export const prepared = (bytes: number) => ({ status: 'prepared' as const, recordCount: 3, bytes });

export function readRecoveryReply(raw: unknown) {
  try {
    const result = collectorFields(raw, ['receipt', 'capsule']);
    if (result) {
      const { capsule } = result;
      const receipt = collectorFields(result.receipt, ['status', 'recordCount', 'bytes']);
      if (
        receipt?.status === 'prepared' &&
        receipt.recordCount === 3 &&
        typeof receipt.bytes === 'number' &&
        Number.isSafeInteger(receipt.bytes) &&
        receipt.bytes > 0 &&
        receipt.bytes <= MAX_CAPSULE_BYTES &&
        typeof capsule === 'string' &&
        capsule.length === receipt.bytes
      )
        return { receipt: prepared(receipt.bytes), capsule };
    } else {
      const result = collectorFields(raw, ['status', 'code']);
      if (result?.status === 'stopped' && STOP_CODES.includes(result.code as StopCode))
        return { receipt: stopped(result.code as StopCode) };
    }
  } catch {
    /* No arbitrary transport errors or data are exposed to the page. */
  }
  return { receipt: stopped('prepare-failed') };
}
