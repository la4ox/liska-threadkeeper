import type { LocalSlotFailure } from '../lib/chatgpt-local-slot-contract';

export const DATABASE = 'liska-chatgpt-local-slots-v1';
export const STORE = 'slots';
const VERSION = 1;
const LOCAL_SLOT_DATABASE = { name: DATABASE, store: STORE };

type RegistryDatabase = Readonly<{ name: string; store: string }>;

export class LocalSlotStoreError extends Error {
  constructor(readonly code: LocalSlotFailure) {
    super(code);
  }
}

export function storageCode(error: unknown, fallback: LocalSlotFailure): LocalSlotFailure {
  if (error instanceof LocalSlotStoreError) return error.code;
  if (error instanceof DOMException && error.name === 'QuotaExceededError') return 'quota-exceeded';
  return fallback;
}

function withDeadline<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new LocalSlotStoreError('timed-out')), timeoutMs);
    void promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function abortUpgrade(request: IDBOpenDBRequest): void {
  try {
    request.transaction!.abort();
  } finally {
    request.result.close();
  }
}

function initializeNewDatabase(
  request: IDBOpenDBRequest,
  store: string,
  fail: (code: LocalSlotFailure) => void
): void {
  try {
    request.result.createObjectStore(store);
  } catch (error) {
    fail(storageCode(error, 'unavailable'));
    abortUpgrade(request);
  }
}

function supportedDatabase(db: IDBDatabase, store: string): boolean {
  return (
    db.version === VERSION &&
    db.objectStoreNames.length === 1 &&
    db.objectStoreNames.contains(store)
  );
}

/** Only Create can initialize the DB. Enumeration alone cannot arbitrate a deletion/open race. */
export function openLocalSlots(
  factory: IDBFactory,
  create: boolean,
  timeoutMs: number
): Promise<IDBDatabase | undefined> {
  return openLocalRegistry(factory, LOCAL_SLOT_DATABASE, create, timeoutMs);
}

/** Both local registries use the same one-store v1 layout and existing-only open semantics. */
export async function openLocalRegistry(
  factory: IDBFactory,
  database: RegistryDatabase,
  create: boolean,
  timeoutMs: number
): Promise<IDBDatabase | undefined> {
  if (!create) {
    if (typeof factory.databases !== 'function') throw new LocalSlotStoreError('unsupported');
    const databases = await withDeadline(factory.databases(), timeoutMs);
    if (!databases.some(db => db.name === database.name)) return;
  }
  return waitForOpen(factory.open(database.name), database.store, create, timeoutMs);
}

function waitForOpen(
  request: IDBOpenDBRequest,
  store: string,
  create: boolean,
  timeoutMs: number
): Promise<IDBDatabase | undefined> {
  return new Promise((resolve, reject) => {
    let finished = false;
    let refusedCreation = false;
    const timer = setTimeout(() => fail('timed-out'), timeoutMs);
    const settle = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      return true;
    };
    const fail = (code: LocalSlotFailure) => {
      if (settle()) reject(new LocalSlotStoreError(code));
    };
    request.onblocked = () => fail('unavailable');
    request.onupgradeneeded = event => {
      if (!create || finished || event.oldVersion !== 0 || event.newVersion !== VERSION) {
        refusedCreation = !create && event.oldVersion === 0;
        abortUpgrade(request);
        return;
      }
      initializeNewDatabase(request, store, fail);
    };
    request.onerror = () => {
      if (refusedCreation && request.error?.name === 'AbortError') {
        if (settle()) resolve(undefined);
      } else fail(storageCode(request.error, 'unavailable'));
    };
    request.onsuccess = () => {
      const db = request.result;
      if (finished) return db.close();
      if (!supportedDatabase(db, store)) {
        db.close();
        return fail('unsupported');
      }
      if (settle()) resolve(db);
    };
  });
}
