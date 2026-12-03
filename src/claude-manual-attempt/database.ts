/** One-shot connections. An absent optional database is not a failed read of an existing one. */
export const ATTEMPT_DB = 'liska-claude-manual-attempts-v1';
export const ATTEMPT_STORE = 'attempts';
const ms = 5000;
export class MissingStorageReceipt extends Error {}
const failure = (terminal: string) =>
  terminal === 'abort' ? new Error('storage-aborted') : new MissingStorageReceipt();

export async function openStore(
  factory: IDBFactory,
  name: string,
  store: string,
  create = false
): Promise<IDBDatabase | null> {
  if (create && (name !== ATTEMPT_DB || store !== ATTEMPT_STORE))
    throw Error('unsupported-write-domain');
  return new Promise((resolve, reject) => {
    let pending = true,
      absent = false;
    const req = factory.open(name, 1);
    function end(db?: IDBDatabase | null) {
      if (!pending) return;
      pending = false;
      clearTimeout(timer);
      if (db === undefined) reject(new Error('storage-unavailable'));
      else resolve(db);
    }
    const timer = setTimeout(end, ms);
    req.onblocked = () => end();
    req.onerror = () => end(absent && req.error?.name === 'AbortError' ? null : undefined);
    req.onupgradeneeded = event => {
      if (pending && create && event.oldVersion === 0 && !req.result.objectStoreNames.length)
        req.result.createObjectStore(store);
      else {
        absent = pending && !create && event.oldVersion === 0;
        req.transaction!.abort();
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      if (!pending) return db.close();
      try {
        if (db.objectStoreNames.length !== 1 || db.version !== 1) throw Error();
        const schema = db.transaction(store).objectStore(store);
        if (schema.autoIncrement || schema.keyPath !== null || schema.indexNames.length)
          throw Error();
        end(db);
      } catch {
        db.close();
        end();
      }
    };
  });
}

type Context<T> = {
  store: IDBObjectStore;
  request<V>(req: IDBRequest<V>, next: (value: V) => void): void;
  finish(value: T): void;
};
function queue<T>(
  request: IDBRequest<T>,
  next: (v: T) => void,
  live: () => boolean,
  abort: () => void
) {
  request.onsuccess = () => {
    if (!live()) return;
    try {
      next(request.result);
    } catch {
      abort();
    }
  };
  request.onerror = event => {
    event.preventDefault();
    abort();
  };
}
function validateWrite(db: IDBDatabase, name: string, mode: 'readonly' | 'readwrite') {
  if (mode === 'readwrite' && (db.name !== ATTEMPT_DB || name !== ATTEMPT_STORE))
    throw Error('unsupported-write-domain');
  return mode === 'readonly'
    ? db.transaction(name)
    : db.transaction(name, mode, { durability: 'strict' });
}
function requestAbort(tx: IDBTransaction) {
  try {
    tx.abort();
  } catch {
    /* Commit may already have won. Wait for the terminal event. */
  }
}
/** A write is a fact only after terminal complete. Timeout/close fences this handle. */
export async function runStore<T>(
  db: IDBDatabase,
  name: string,
  mode: 'readonly' | 'readwrite',
  action: (ctx: Context<T>) => void,
  signal?: AbortSignal
): Promise<T> {
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = validateWrite(db, name, mode);
      let result: { value: T } | undefined,
        stopped = false,
        finished = false;
      const abort = () => {
        if (stopped || finished) return;
        stopped = true;
        clearTimeout(timer);
        timer = setTimeout(() => done('unknown'), ms);
        requestAbort(tx);
      };
      const done = (outcome: 'complete' | 'abort' | 'unknown') => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        if (outcome === 'complete' && result) resolve(result.value);
        else reject(failure(outcome));
      };
      let timer = setTimeout(abort, ms);
      tx.oncomplete = () => done('complete');
      tx.onabort = () => done('abort');
      db.onclose = db.onversionchange = abort;
      signal?.addEventListener('abort', abort, { once: true });
      try {
        if (signal?.aborted || (mode === 'readwrite' && tx.durability !== 'strict')) return abort();
        action({
          store: tx.objectStore(name),
          finish: value => {
            result = { value };
          },
          request: (req, next) => queue(req, next, () => !finished && !stopped, abort),
        });
      } catch {
        abort();
      }
    });
  } finally {
    db.close();
  }
}
