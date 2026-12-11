/** One-shot, existing-only IndexedDB access. Missing is proven only by our own
 * aborted version-zero open. No callback can obtain a database handle. */
export class ReadonlyStorageError extends Error {
  constructor(readonly code: 'unavailable' | 'timeout') {
    super(code);
  }
}

export interface ReadonlyStore {
  get(key: IDBValidKey): IDBRequest<unknown>;
  openKeyCursor(): IDBRequest<IDBCursor | null>;
}

interface ReadonlySession<T> {
  store(name: string): ReadonlyStore;
  request<V>(request: IDBRequest<V>, onSuccess: (value: V) => void): void;
  finish(value: T): void;
}

export interface ReadonlyStorageOptions {
  readonly indexedDB?: IDBFactory;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
}

function closeUpgrade(request: IDBOpenDBRequest) {
  const tx = request.transaction;
  if (!tx) return false;
  try {
    tx.abort();
    return true;
  } catch {
    return false;
  } finally {
    request.result.close();
  }
}

function openExisting(
  factory: IDBFactory,
  name: string,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<IDBDatabase | null> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new ReadonlyStorageError('timeout'));
    const request = factory.open(name);
    let pending = true;
    let missing = false;
    const finish = (result: IDBDatabase | null | ReadonlyStorageError) => {
      if (!pending) return;
      pending = false;
      clearTimeout(timer);
      signal?.removeEventListener('abort', timeout);
      if (result instanceof ReadonlyStorageError) reject(result);
      else resolve(result);
    };
    const timeout = () => finish(new ReadonlyStorageError('timeout'));
    const timer = setTimeout(timeout, timeoutMs);
    signal?.addEventListener('abort', timeout, { once: true });
    request.onblocked = () => finish(new ReadonlyStorageError('unavailable'));
    request.onupgradeneeded = event => {
      const aborted = closeUpgrade(request);
      missing = pending && event.oldVersion === 0 && aborted;
      if (!missing) finish(new ReadonlyStorageError('unavailable'));
    };
    request.onerror = () =>
      finish(
        missing && request.error?.name === 'AbortError'
          ? null
          : new ReadonlyStorageError('unavailable')
      );
    request.onsuccess = () => {
      if (pending && !missing) finish(request.result);
      else {
        request.result.close();
        if (pending) finish(new ReadonlyStorageError('unavailable'));
      }
    };
  });
}

function checkedTransaction(database: IDBDatabase, names: readonly string[]) {
  if (
    database.version !== 1 ||
    database.objectStoreNames.length !== names.length ||
    !names.every(name => database.objectStoreNames.contains(name))
  )
    throw new ReadonlyStorageError('unavailable');
  return database.transaction([...names], 'readonly');
}

function exposedStores(transaction: IDBTransaction, names: readonly string[]) {
  return new Map(
    names.map(name => {
      const store = transaction.objectStore(name);
      if (store.keyPath !== null || store.autoIncrement || store.indexNames.length)
        throw new ReadonlyStorageError('unavailable');
      return [
        name,
        {
          get: (key: IDBValidKey) => store.get(key) as IDBRequest<unknown>,
          openKeyCursor: () => store.openKeyCursor(),
        },
      ] as const;
    })
  );
}

function readRequest<V>(
  request: IDBRequest<V>,
  onSuccess: (value: V) => void,
  live: () => boolean,
  unavailable: () => void
) {
  request.onerror = unavailable;
  request.onsuccess = () => {
    if (!live()) return;
    try {
      onSuccess(request.result);
    } catch {
      unavailable();
    }
  };
}

function run<T>(
  transaction: IDBTransaction,
  names: readonly string[],
  timeoutMs: number,
  signal: AbortSignal | undefined,
  read: (session: ReadonlySession<T>) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const db = transaction.db;
    let settled = false;
    let result: { value: T } | undefined;
    const finish = (failure?: ReadonlyStorageError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', timeout);
      db.onversionchange = db.onclose = null;
      if (!failure && result) resolve(result.value);
      else reject(failure ?? new ReadonlyStorageError('unavailable'));
    };
    const stop = (code: ReadonlyStorageError['code']) => {
      if (settled) return;
      try {
        transaction.abort();
      } catch {
        /* Commit won the race, but a failed read is never evidence. */
      }
      finish(new ReadonlyStorageError(code));
    };
    const timeout = () => stop('timeout');
    const unavailable = () => stop('unavailable');
    const timer = setTimeout(timeout, timeoutMs);
    signal?.addEventListener('abort', timeout, { once: true });
    db.onversionchange = db.onclose = transaction.onabort = transaction.onerror = unavailable;
    transaction.oncomplete = () => finish();
    try {
      if (signal?.aborted) return timeout();
      const stores = exposedStores(transaction, names);
      read({
        store: name => stores.get(name)!,
        request: (request, onSuccess) =>
          readRequest(request, onSuccess, () => !settled, unavailable),
        finish: value => {
          result = { value };
        },
      });
    } catch {
      unavailable();
    }
  });
}

export async function readonlyExisting<T>(
  name: string,
  stores: readonly string[],
  options: ReadonlyStorageOptions,
  read: (session: ReadonlySession<T>) => void
): Promise<{ value: T } | null> {
  const { indexedDB = globalThis.indexedDB, timeoutMs = 2500, signal } = options;
  if (!indexedDB || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 5000)
    throw new ReadonlyStorageError('unavailable');
  let database: IDBDatabase | null = null;
  try {
    database = await openExisting(indexedDB, name, timeoutMs, signal);
    if (signal?.aborted) throw new ReadonlyStorageError('timeout');
    if (!database) return null;
    return {
      value: await run(checkedTransaction(database, stores), stores, timeoutMs, signal, read),
    };
  } catch (error) {
    if (error instanceof ReadonlyStorageError) throw error;
    throw new ReadonlyStorageError('unavailable');
  } finally {
    database?.close();
  }
}
