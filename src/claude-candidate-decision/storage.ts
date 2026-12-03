import type { sealDecision } from './codec';
import { RECORD_LIMIT, isSealedDecision } from './codec';
import { DecisionError } from './errors';

export const DECISION_DATABASE = 'liska-claude-slot-candidate-decisions-v1';
const STORE = 'decisions';
type Ready = Awaited<ReturnType<typeof sealDecision>>;
type Outcome = 'recorded' | 'already-recorded';
function initialize(req: IDBOpenDBRequest, allowed: boolean, oldVersion: number) {
  try {
    if (allowed && oldVersion === 0 && !req.result.objectStoreNames.length)
      req.result.createObjectStore(STORE);
    else req.transaction?.abort();
  } catch {
    req.transaction?.abort();
  }
}
function openDatabase(factory: IDBFactory, signal: AbortSignal, ms: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DecisionError('context-invalid'));
    const req = factory.open(DECISION_DATABASE, 1);
    let pending = true;
    const done = () => {
      pending = false;
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    };
    const fail = (context = false) => {
      if (!pending) return;
      done();
      try {
        req.transaction?.abort();
      } catch {
        /* Already terminal. */
      }
      reject(new DecisionError(context ? 'context-invalid' : 'storage-unavailable'));
    };
    const cancel = () => fail(true);
    const timer = setTimeout(fail, ms);
    signal.addEventListener('abort', cancel, { once: true });
    req.onerror = req.onblocked = () => fail();
    req.onupgradeneeded = event => initialize(req, pending && !signal.aborted, event.oldVersion);
    req.onsuccess = () => {
      const db = req.result;
      if (!pending) return db.close();
      try {
        if (db.version !== 1 || db.objectStoreNames.length !== 1) throw Error();
        const store = db.transaction(STORE, 'readonly').objectStore(STORE);
        if (store.keyPath !== null || store.autoIncrement || store.indexNames.length) throw Error();
        done();
        resolve(db);
      } catch {
        db.close();
        fail();
      }
    };
  });
}
function failCode(error: unknown) {
  return error instanceof DecisionError
    ? error
    : new DecisionError(
        error instanceof DOMException && error.name === 'QuotaExceededError'
          ? 'quota-exceeded'
          : 'transaction-aborted'
      );
}
function equals(value: unknown, bytes: Uint8Array) {
  return (
    value instanceof Uint8Array &&
    Object.getPrototypeOf(value) === Uint8Array.prototype &&
    value.buffer instanceof ArrayBuffer &&
    value.byteOffset === 0 &&
    value.byteLength === bytes.length &&
    value.buffer.byteLength === bytes.length &&
    bytes.every((n, i) => n === value[i])
  );
}
/** No non-IDB awaits inside the transaction. Lookup precedes count so a full store can reconcile. */
function write(
  tx: IDBTransaction,
  key: string[],
  bytes: Uint8Array,
  finish: (v: Outcome) => void,
  stop: (error?: unknown) => void
) {
  function request<T>(req: IDBRequest<T>, next: (v: T) => void) {
    req.onerror = event => {
      // This session requests the abort and waits for its terminal event. Do not
      // also run the request error event's independent default abort action.
      event.preventDefault();
      stop(req.error);
    };
    req.onsuccess = () => {
      try {
        next(req.result);
      } catch (error) {
        stop(error);
      }
    };
  }
  if (tx.durability !== 'strict') throw new DecisionError('storage-unavailable');
  const store = tx.objectStore(STORE);
  request(store.openCursor(key), cursor => {
    if (cursor) {
      if (!equals(cursor.value, bytes)) throw new DecisionError('conflict');
      finish('already-recorded');
      return;
    }
    request(store.count(), count => {
      if (count >= 64) throw new DecisionError('capacity');
      request(store.add(bytes, key), () => finish('recorded'));
    });
  });
}
/** A one-shot terminal latch; abort requests and successful adds aren't receipts. */
class PendingAppend {
  private result?: Outcome;
  private failure?: DecisionError;
  private ended = false;
  private timer: ReturnType<typeof setTimeout>;
  constructor(
    private readonly tx: IDBTransaction,
    private readonly signal: AbortSignal,
    private readonly ms: number,
    private readonly resolve: (out: Outcome) => void,
    private readonly reject: (e: DecisionError) => void
  ) {
    this.timer = setTimeout(this.cancel, ms);
    tx.db.onversionchange = tx.db.onclose = () => {
      this.cancel();
      tx.db.close();
    };
    signal.addEventListener('abort', this.cancel, { once: true });
    tx.oncomplete = () => {
      if (!this.ended && this.result) {
        this.done();
        this.resolve(this.result);
      } else this.unknown();
    };
    tx.onabort = () => {
      if (!this.ended) {
        this.done();
        this.reject(this.failure ?? failCode(tx.error));
      }
    };
    tx.onerror = () => this.stop(tx.error);
  }
  private done() {
    this.ended = true;
    clearTimeout(this.timer);
    this.signal.removeEventListener('abort', this.cancel);
    this.tx.db.onversionchange = this.tx.db.onclose = null;
  }
  private readonly unknown = () => {
    if (this.ended) return;
    this.done();
    this.tx.db.close();
    this.reject(new DecisionError('transaction-outcome-unknown'));
  };
  private readonly cancel = () => this.stop(new DecisionError('transaction-aborted'));
  private readonly stop = (error?: unknown) => {
    if (this.ended || this.failure) return;
    this.failure = failCode(error);
    clearTimeout(this.timer);
    this.timer = setTimeout(this.unknown, this.ms);
    try {
      this.tx.abort();
    } catch {
      /* Commit may have won: await a terminal event. */
    }
  };
  run(key: string[], bytes: Uint8Array) {
    try {
      write(
        this.tx,
        key,
        bytes,
        value => {
          this.result = value;
        },
        this.stop
      );
    } catch (error) {
      this.stop(error);
    }
  }
}
function terminal(
  db: IDBDatabase,
  key: string[],
  bytes: Uint8Array,
  signal: AbortSignal,
  ms: number
): Promise<Outcome> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DecisionError('context-invalid'));
    const tx = db.transaction(STORE, 'readwrite', { durability: 'strict' });
    new PendingAppend(tx, signal, ms, resolve, reject).run(key, bytes);
  });
}
/** Single-use connection; every terminal or uncertain path closes and no operation retries. */
export async function appendCandidate(
  ready: Ready,
  signal: AbortSignal,
  factory = globalThis.indexedDB,
  timeoutMs = 5000
) {
  if (!isSealedDecision(ready)) throw new DecisionError('baseline-changed');
  const bytes = new TextEncoder().encode(ready.canonical),
    key = [...ready.key];
  if (!bytes.length || bytes.length > RECORD_LIMIT) throw new DecisionError('baseline-changed');
  const db = await openDatabase(factory, signal, timeoutMs);
  try {
    return await terminal(db, key, bytes, signal, timeoutMs);
  } finally {
    db.close();
  }
}
