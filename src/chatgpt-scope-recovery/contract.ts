import { collectorFields } from '../lib/account-slot-read-contract';
import {
  snapshotLocalSlotInventory,
  validRevision,
  validSlotId,
  type ChatGptLocalSlot,
} from '../lib/chatgpt-local-slot-contract';
import { MAX_SCOPE_CAPSULE_BYTES, verifyScopeCapsule } from './capsule';
import { LIST_SCOPE_RECOVERY, prepareRequest, stopCode, type ScopeRecoveryStop } from './protocol';

export { SCOPE_RECOVERY_PAGE, type ScopeRecoveryStop } from './protocol';

export async function listScopeRecoverySlots(): Promise<readonly ChatGptLocalSlot[]> {
  try {
    const raw: unknown = await chrome.runtime.sendMessage({ action: LIST_SCOPE_RECOVERY });
    const inventory = snapshotLocalSlotInventory(raw);
    if (inventory?.code === 'listed') return inventory.slots;
  } catch {
    // Neither transport text nor the original response belongs in the page.
  }
  throw new Error('inventory-unavailable');
}

export async function prepareScopeRecoveryBytes(
  slotId: string,
  expectedRevision: number
): Promise<{ bytes: Uint8Array } | { code: ScopeRecoveryStop }> {
  if (!validSlotId(slotId) || !validRevision(expectedRevision))
    return { code: 'invalid-selection' };
  try {
    const raw: unknown = await chrome.runtime.sendMessage(prepareRequest(slotId, expectedRevision));
    const code = stopCode(raw);
    if (code) return { code };
    const row = collectorFields(raw, ['status', 'capsule']);
    if (
      row?.status === 'prepared' &&
      typeof row.capsule === 'string' &&
      row.capsule.length <= MAX_SCOPE_CAPSULE_BYTES
    ) {
      const bytes = new TextEncoder().encode(row.capsule);
      await verifyScopeCapsule(bytes, slotId, expectedRevision);
      return { bytes };
    }
  } catch {
    // No retry on malformed or missing private reply.
  }
  return { code: 'prepare-failed' };
}
