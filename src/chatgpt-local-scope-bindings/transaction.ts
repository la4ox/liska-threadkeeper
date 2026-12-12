import { equalBytes } from '../chatgpt-local-slots/codec';
import { LocalSlotStoreError, storageCode } from '../chatgpt-local-slots/database';
import { watchTransaction } from '../chatgpt-local-slots/transaction';
import { SLOT_LIMIT } from '../lib/chatgpt-local-slot-contract';
import type { ScopeBindingCode } from '../lib/chatgpt-local-scope-binding-contract';
import { decodeScopeBinding } from './codec';
import { BINDING_STORE } from './database';

export type BindingOperation =
  | { kind: 'inspect'; slotId: string }
  | { kind: 'retain'; slotId: string; bytes: Uint8Array; consentCurrent: () => boolean }
  | { kind: 'forget'; slotId: string };

function decide(
  operation: BindingOperation,
  count: number,
  found: Uint8Array | undefined,
  store: IDBObjectStore,
  write: (request: IDBRequest) => void
): ScopeBindingCode {
  if (operation.kind === 'inspect') return found ? 'present' : 'absent';
  if (operation.kind === 'forget') {
    if (!found) return 'absent';
    write(store.delete(operation.slotId));
    return 'forgotten';
  }
  if (!operation.consentCurrent()) return 'consent-invalid';
  if (found) return equalBytes(found, operation.bytes) ? 'unchanged' : 'conflict';
  if (count === SLOT_LIMIT) return 'full';
  write(store.add(operation.bytes, operation.slotId));
  return 'retained';
}

function scan(
  store: IDBObjectStore,
  operation: BindingOperation,
  events: ReturnType<typeof watchTransaction<ScopeBindingCode>>
): void {
  let count = 0;
  let found: Uint8Array | undefined;
  const request = store.openCursor();
  request.onerror = () => events.stop(storageCode(request.error, 'aborted'));
  request.onsuccess = () => {
    if (!events.active()) return;
    try {
      const cursor = request.result;
      if (!cursor)
        return events.setResult(decide(operation, count, found, store, events.watchWrite));
      const bytes: unknown = cursor.value;
      const row = count < SLOT_LIMIT && decodeScopeBinding(bytes);
      if (!row || row.slotId !== cursor.key) throw new LocalSlotStoreError('corrupt');
      count++;
      if (row.slotId === operation.slotId) found = bytes as Uint8Array;
      cursor.continue();
    } catch (error) {
      events.stop(storageCode(error, 'aborted'));
    }
  };
}

/** Validate every bounded row before discussing or changing a binding. */
export function transactScopeBindings(
  db: IDBDatabase,
  operation: BindingOperation,
  timeoutMs: number,
  terminal?: () => void
): Promise<ScopeBindingCode> {
  return new Promise(resolve => {
    const writable = operation.kind !== 'inspect';
    const tx = writable
      ? db.transaction(BINDING_STORE, 'readwrite', { durability: 'strict' })
      : db.transaction(BINDING_STORE, 'readonly');
    const events = watchTransaction<ScopeBindingCode>(
      db,
      tx,
      timeoutMs,
      code => code,
      resolve,
      terminal
    );
    try {
      const store = tx.objectStore(BINDING_STORE);
      if (
        store.keyPath !== null ||
        store.autoIncrement ||
        store.indexNames.length ||
        (writable && tx.durability !== 'strict')
      )
        return events.stop('unsupported');
      scan(store, operation, events);
    } catch (error) {
      events.stop(storageCode(error, 'aborted'));
    }
  });
}
