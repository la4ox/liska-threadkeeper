import { storageCode } from '../chatgpt-local-slots/database';
import { validSlotId } from '../lib/chatgpt-local-slot-contract';
import type { ScopeBindingCode } from '../lib/chatgpt-local-scope-binding-contract';
import { decodeScopeBinding } from './codec';
import { openScopeBindings } from './database';
import { transactScopeBindings, type BindingOperation } from './transaction';

const STORAGE_TIMEOUT_MS = 2500;

export async function runScopeBindingStore(
  operation: BindingOperation,
  factory?: IDBFactory,
  timeoutMs = STORAGE_TIMEOUT_MS,
  terminal?: () => void
): Promise<ScopeBindingCode> {
  if (!validSlotId(operation.slotId)) return 'invalid-message';
  if (operation.kind === 'retain') {
    if (decodeScopeBinding(operation.bytes)?.slotId !== operation.slotId) return 'invalid-message';
    if (!operation.consentCurrent()) return 'consent-invalid';
    operation = { ...operation, bytes: operation.bytes.slice() };
  }
  let db: IDBDatabase | undefined;
  try {
    db = await openScopeBindings(factory ?? indexedDB, operation.kind === 'retain', timeoutMs);
    if (!db) return 'absent';
    return await transactScopeBindings(db, operation, timeoutMs, terminal);
  } catch (error) {
    return storageCode(error, 'unavailable');
  } finally {
    db?.close();
  }
}
