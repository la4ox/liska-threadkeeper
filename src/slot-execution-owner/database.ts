import { collectorFields } from '../lib/account-slot-read-contract';
import { SlotOwnerError } from './errors';

export const SLOT_OWNER_DATABASE = 'liska-claude-slot-execution-owner-v1';
export const SLOT_OWNER_DATABASE_VERSION = 1;
export const STORE = 'owners';
const DEFAULT_TIMEOUT_MS = 5000;

export interface SlotOwnerOptions {
  /** Trusted platform/test dependency, not catalog data. */
  readonly indexedDB?: IDBFactory;
  readonly timeoutMs?: number;
}

function optionsData(raw: unknown) {
  try {
    const data = collectorFields(
      raw,
      ['timeoutMs', 'indexedDB'].filter(key => Object.prototype.hasOwnProperty.call(raw, key))
    );
    if (!data) throw new Error();
    const timeoutMs = 'timeoutMs' in data ? data.timeoutMs : DEFAULT_TIMEOUT_MS;
    if (
      typeof timeoutMs !== 'number' ||
      !Number.isSafeInteger(timeoutMs) ||
      timeoutMs <= 0 ||
      timeoutMs > DEFAULT_TIMEOUT_MS
    )
      throw new SlotOwnerError('invalid-options');
    return {
      factory: (data.indexedDB as IDBFactory | undefined) ?? globalThis.indexedDB,
      timeoutMs,
    };
  } catch {
    throw new SlotOwnerError('invalid-options');
  }
}

function supportedSchema(database: IDBDatabase): boolean {
  if (
    database.version !== SLOT_OWNER_DATABASE_VERSION ||
    database.objectStoreNames.length !== 1 ||
    !database.objectStoreNames.contains(STORE)
  )
    return false;
  const store = database.transaction(STORE, 'readonly').objectStore(STORE);
  return store.keyPath === null && !store.autoIncrement && store.indexNames.length === 0;
}

function initialize(request: IDBOpenDBRequest, oldVersion: number, pending: boolean): void {
  try {
    if (!pending || oldVersion !== 0 || request.result.objectStoreNames.length !== 0) {
      request.transaction?.abort();
      return;
    }
    request.result.createObjectStore(STORE);
  } catch {
    request.transaction?.abort();
  }
}

export async function openOwnerDatabase(options: SlotOwnerOptions, allowCreate: boolean) {
  const { factory, timeoutMs } = optionsData(options);
  if (!factory) throw new SlotOwnerError('unavailable');
  return { database: await requestDatabase(factory, timeoutMs, allowCreate), timeoutMs };
}

function requestDatabase(
  factory: IDBFactory,
  timeoutMs: number,
  allowCreate: boolean
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(SLOT_OWNER_DATABASE, SLOT_OWNER_DATABASE_VERSION);
    } catch {
      return reject(new SlotOwnerError('open-failed'));
    }
    let pending = true;
    const finish = () => {
      pending = false;
      clearTimeout(timer);
    };
    const fail = (error: SlotOwnerError) => {
      if (!pending) return;
      finish();
      reject(error);
    };
    const timer = setTimeout(() => fail(new SlotOwnerError('open-timeout')), timeoutMs);
    request.onblocked = () => fail(new SlotOwnerError('open-blocked'));
    request.onerror = () =>
      fail(
        new SlotOwnerError(request.error?.name === 'VersionError' ? 'unsupported' : 'open-failed')
      );
    request.onupgradeneeded = event =>
      initialize(request, event.oldVersion, pending && allowCreate);
    request.onsuccess = () => {
      const database = request.result;
      if (!pending) return database.close();
      try {
        if (supportedSchema(database)) {
          finish();
          resolve(database);
          return;
        }
      } catch {
        // Unreadable schema: no adoption or repair.
      }
      database.close();
      fail(new SlotOwnerError('unsupported'));
    };
  });
}
