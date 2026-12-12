import {
  SLOT_LIMIT,
  type ChatGptLocalSlot,
  type LocalSlotFailure,
} from '../lib/chatgpt-local-slot-contract';
import { decodeLocalSlot } from './codec';
import { STORE, LocalSlotStoreError, storageCode } from './database';

export interface StoredSlot {
  readonly slot: ChatGptLocalSlot;
  readonly bytes: Uint8Array;
}

type WriteSlot = (operation: 'add' | 'put', key: string, bytes: Uint8Array) => void;
type FaultResult<T> = (code: LocalSlotFailure | 'outcome-unknown') => T;

/** A successful request or attempted abort cannot substitute for the transaction terminal event. */
export function watchTransaction<T>(
  db: IDBDatabase,
  tx: IDBTransaction,
  timeoutMs: number,
  failed: FaultResult<T>,
  resolve: (value: T) => void,
  terminal?: () => void
) {
  let settled = false;
  let enqueued = false;
  let stopping: LocalSlotFailure | undefined;
  let result: { value: T } | undefined;
  let timer = setTimeout(() => stop('timed-out'), timeoutMs);
  const finish = (value: T, terminalEvent = false) => {
    if (terminalEvent) terminal?.();
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    db.close();
    resolve(value);
  };
  const stop = (code: LocalSlotFailure) => {
    if (settled || stopping) return;
    stopping = code;
    clearTimeout(timer);
    timer = setTimeout(() => finish(failed(enqueued ? 'outcome-unknown' : code)), 250);
    try {
      tx.abort();
    } catch {
      // A commit can win the race; still wait for the terminal event.
    }
  };
  tx.oncomplete = () =>
    finish(result?.value ?? failed(enqueued ? 'outcome-unknown' : (stopping ?? 'aborted')), true);
  tx.onabort = () => finish(failed(stopping ?? storageCode(tx.error, 'aborted')), true);
  db.onversionchange = () => stop('version-changed');
  db.onclose = () => stop('unavailable');
  return {
    stop,
    active: () => !settled && !stopping,
    setResult: (value: T) => {
      result = { value };
    },
    watchWrite: (request: IDBRequest) => {
      enqueued = true;
      request.onerror = () => stop(storageCode(request.error, 'aborted'));
    },
  };
}

/** A bounded scan and any conditional write are in the same transaction. */
export function transactLocalSlots<T>(
  db: IDBDatabase,
  writable: boolean,
  timeoutMs: number,
  use: (rows: readonly StoredSlot[], write: WriteSlot) => T,
  failed: FaultResult<T>,
  terminal?: () => void
): Promise<T> {
  return new Promise(resolve => {
    const tx = writable
      ? db.transaction(STORE, 'readwrite', { durability: 'strict' })
      : db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const events = watchTransaction(db, tx, timeoutMs, failed, resolve, terminal);
    try {
      if (
        store.keyPath !== null ||
        store.autoIncrement ||
        store.indexNames.length ||
        (writable && tx.durability !== 'strict')
      ) {
        return events.stop('unsupported');
      }
      scan(
        store,
        rows =>
          events.setResult(
            use(rows, (operation, key, bytes) => events.watchWrite(store[operation](bytes, key)))
          ),
        events.stop,
        events.active
      );
    } catch (error) {
      events.stop(storageCode(error, 'aborted'));
    }
  });
}

function scan(
  store: IDBObjectStore,
  ready: (rows: StoredSlot[]) => void,
  fail: (code: LocalSlotFailure) => void,
  active: () => boolean
): void {
  const rows: StoredSlot[] = [];
  const request = store.openCursor();
  request.onerror = () => fail(storageCode(request.error, 'aborted'));
  request.onsuccess = () => {
    if (!active()) return;
    try {
      const cursor = request.result;
      if (!cursor) return ready(rows);
      const bytes: unknown = cursor.value;
      const slot = rows.length < SLOT_LIMIT && decodeLocalSlot(bytes);
      if (!slot || slot.slotId !== cursor.key) throw new LocalSlotStoreError('corrupt');
      rows.push({ slot, bytes: bytes as Uint8Array });
      cursor.continue();
    } catch (error) {
      fail(storageCode(error, 'aborted'));
    }
  };
}
