import { collectorFields } from '../lib/account-slot-read-contract';
import { validRevision, validSlotId } from '../lib/chatgpt-local-slot-contract';

export const SCOPE_RECOVERY_PAGE = 'src/chatgpt-scope-recovery/index.html';
export const LIST_SCOPE_RECOVERY = 'listChatGptScopeRecoverySlots';
export const PREPARE_SCOPE_RECOVERY = 'prepareChatGptScopeRecovery';
export const SCOPE_RECOVERY_CONSENT = 'export-unencrypted-local-slot-and-linkable-association/1';

const stops = [
  'invalid-sender',
  'invalid-request',
  'invalid-selection',
  'busy',
  'pair-unavailable',
  'source-changed',
  'storage-unavailable',
  'timeout',
  'prepare-failed',
] as const;
export type ScopeRecoveryStop = (typeof stops)[number];
export const stopped = (code: ScopeRecoveryStop) => ({ status: 'stopped' as const, code });

export function stopCode(value: unknown): ScopeRecoveryStop | undefined {
  const row = collectorFields(value, ['status', 'code']);
  if (row?.status === 'stopped') return stops.find(code => code === row.code);
}

export function prepareRequest(slotId: string, expectedRevision: number) {
  return {
    action: PREPARE_SCOPE_RECOVERY,
    slotId,
    expectedRevision,
    consent: SCOPE_RECOVERY_CONSENT,
  } as const;
}

export function readScopeRequest(value: unknown, action: PropertyDescriptor) {
  try {
    if (action.value === LIST_SCOPE_RECOVERY && collectorFields(value, ['action'], action))
      return { action: LIST_SCOPE_RECOVERY } as const;
    if (action.value !== PREPARE_SCOPE_RECOVERY) return;
    const row = collectorFields(value, ['action', 'slotId', 'expectedRevision', 'consent'], action);
    if (
      row?.consent === SCOPE_RECOVERY_CONSENT &&
      validSlotId(row.slotId) &&
      validRevision(row.expectedRevision)
    )
      return prepareRequest(row.slotId, row.expectedRevision);
  } catch {
    // Unknown envelopes, including throwing descriptors, never reach the reader.
  }
}
