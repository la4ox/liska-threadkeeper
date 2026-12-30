// @vitest-environment node
import { IDBDatabase, IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, expect, it, vi } from 'vitest';
import {
  BINDING_BYTE_LIMIT,
  encodeScopeBinding,
  localScopeBinding,
} from '../../src/chatgpt-local-scope-bindings/codec';
import { BINDING_DATABASE, BINDING_STORE } from '../../src/chatgpt-local-scope-bindings/database';
import { encodeLocalSlot } from '../../src/chatgpt-local-slots/codec';
import { DATABASE, STORE } from '../../src/chatgpt-local-slots/database';
import { readScopeRecoveryPair } from '../../src/chatgpt-scope-recovery/reader';
import {
  localSlot,
  SLOT_BYTE_LIMIT,
  SLOT_LIMIT,
  SLOT_PREFIX,
} from '../../src/lib/chatgpt-local-slot-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../../src/lib/chatgpt-request-scope-contract';
import { ReadonlyStorageError } from '../../src/lib/readonly-existing-idb';

const id = (index: number) => SLOT_PREFIX + index.toString(16).padStart(32, '0');
const selected = id(1);
const outsider = id(2);
const revision = 3;
const label = 'Синтетика 🚀';
const slot = (key: string) => encodeLocalSlot(localSlot(key, label, revision))!;
const binding = (key: string) =>
  encodeScopeBinding(localScopeBinding(key, CHATGPT_REQUEST_SCOPE_KEY_PREFIX + '7'.repeat(64)))!;

// Test-only imports of the authoritative names ensure parity with the offline reader literals.
const registry = [
  { database: DATABASE, store: STORE, row: slot, limit: SLOT_BYTE_LIMIT },
  { database: BINDING_DATABASE, store: BINDING_STORE, row: binding, limit: BINDING_BYTE_LIMIT },
] as const;
type Registry = (typeof registry)[number];
type Row = [IDBValidKey, unknown];

function seed(
  factory: IDBFactory,
  { database, store }: Registry,
  rows: Row[],
  version = 1
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = factory.open(database, version);
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(store, 'readwrite');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      for (const [key, bytes] of rows) tx.objectStore(store).put(bytes, key);
    };
  });
}

async function seedPair(factory: IDBFactory, entries: string[] = [selected]) {
  await Promise.all(
    registry.map(source =>
      seed(
        factory,
        source,
        entries.map(key => [key, source.row(key)])
      )
    )
  );
}

afterEach(() => vi.restoreAllMocks());

it('opens only the v1 sources, uses readonly inventory requests, and returns detached original bytes', async () => {
  const indexedDB = new IDBFactory();
  const keys = Array.from({ length: SLOT_LIMIT }, (_, i) => id(i + 1));
  await seedPair(indexedDB, keys);
  const before = await indexedDB.databases();
  const open = vi.spyOn(indexedDB, 'open');
  const transaction = vi.spyOn(IDBDatabase.prototype, 'transaction');
  const openKeyCursor = vi.spyOn(IDBObjectStore.prototype, 'openKeyCursor');
  const get = vi.spyOn(IDBObjectStore.prototype, 'get');
  const writes = (['add', 'put', 'delete', 'clear'] as const).map(method =>
    vi.spyOn(IDBObjectStore.prototype, method)
  );

  const pair = await readScopeRecoveryPair(selected, revision, { indexedDB });
  const expected = { slot: slot(selected), binding: binding(selected) };
  expect(pair).toEqual(expected);
  expect(open.mock.calls).toEqual(registry.map(source => [source.database]));
  expect(transaction.mock.calls).toEqual(registry.map(source => [[source.store], 'readonly']));
  expect(openKeyCursor).toHaveBeenCalledTimes(2);
  expect(get.mock.calls.flat()).toEqual([...keys, ...keys]);
  const originalSlot = get.mock.results[0].value.result as Uint8Array;
  const originalBinding = get.mock.results[SLOT_LIMIT].value.result as Uint8Array;
  expect(pair!.slot.buffer).not.toBe(originalSlot.buffer);
  expect(pair!.binding.buffer).not.toBe(originalBinding.buffer);
  pair!.slot.fill(0);
  pair!.binding.fill(0);
  expect(await readScopeRecoveryPair(selected, revision, { indexedDB })).toEqual(expected);
  for (const write of writes) expect(write).not.toHaveBeenCalled();
  expect(await indexedDB.databases()).toEqual(before);
});

it('does not initialize absent databases', async () => {
  const indexedDB = new IDBFactory();
  const create = vi.spyOn(IDBDatabase.prototype, 'createObjectStore');
  expect(await readScopeRecoveryPair(selected, revision, { indexedDB })).toBeUndefined();
  expect(create).not.toHaveBeenCalled();
  expect(await indexedDB.databases()).toEqual([]);
});

it.each(registry)('returns undefined for a missing selected row in $store', async missing => {
  const indexedDB = new IDBFactory();
  for (const source of registry) {
    const key = source === missing ? outsider : selected;
    await seed(indexedDB, source, [[key, source.row(key)]]);
  }
  expect(await readScopeRecoveryPair(selected, revision, { indexedDB })).toBeUndefined();
});

it('returns undefined for a stale expected slot revision', async () => {
  const indexedDB = new IDBFactory();
  await seedPair(indexedDB);
  expect(await readScopeRecoveryPair(selected, revision - 1, { indexedDB })).toBeUndefined();
});

it.each([
  ['synthetic-invalid-id', revision],
  [selected, -0],
  [selected, 1.5],
  [selected, Number.MAX_SAFE_INTEGER + 1],
])('rejects invalid arguments before touching storage', async (key, expectedRevision) => {
  const indexedDB = new IDBFactory();
  const open = vi.spyOn(indexedDB, 'open');
  await expect(readScopeRecoveryPair(key, expectedRevision, { indexedDB })).rejects.toThrow(
    /^invalid-scope-recovery-arguments$/u
  );
  expect(open).not.toHaveBeenCalled();
});

it.each(registry)('rejects malformed unrelated keys and bytes in $store', async target => {
  const extraSpace = new TextEncoder().encode(new TextDecoder().decode(target.row(outsider)) + ' ');
  const corruptions: Row[] = [
    [42, target.row(outsider)],
    [outsider, target.row(selected)],
    [outsider, extraSpace],
    [outsider, new Uint8Array(target.limit + 1)],
  ];
  for (const corrupt of corruptions) {
    const indexedDB = new IDBFactory();
    for (const source of registry) {
      const rows: Row[] = [[selected, source.row(selected)]];
      if (target === source) rows.push(corrupt);
      await seed(indexedDB, source, rows);
    }
    await expect(readScopeRecoveryPair(selected, revision, { indexedDB })).rejects.toThrow(
      /^invalid-scope-recovery-inventory$/u
    );
  }
});

it.each(registry)(
  'rejects an oversized $store inventory without loading its overflow row',
  async target => {
    const indexedDB = new IDBFactory();
    const overflow = id(SLOT_LIMIT + 1);
    for (const source of registry) {
      const count = source === target ? SLOT_LIMIT + 1 : 1;
      const rows: Row[] = Array.from({ length: count }, (_, i) => [
        id(i + 1),
        source.row(id(i + 1)),
      ]);
      await seed(indexedDB, source, rows);
    }
    const get = vi.spyOn(IDBObjectStore.prototype, 'get');
    await expect(readScopeRecoveryPair(selected, revision, { indexedDB })).rejects.toThrow(
      /^invalid-scope-recovery-inventory$/u
    );
    expect(get).not.toHaveBeenCalledWith(overflow);
  }
);

it('checks binding integrity even when the slot is absent or stale', async () => {
  const indexedDB = new IDBFactory();
  await seed(indexedDB, registry[0], [[selected, slot(selected)]]);
  await seed(indexedDB, registry[1], [[selected, binding(outsider)]]);
  for (const [key, expectedRevision] of [
    [outsider, revision],
    [selected, revision - 1],
  ] as const) {
    await expect(readScopeRecoveryPair(key, expectedRevision, { indexedDB })).rejects.toThrow(
      /^invalid-scope-recovery-inventory$/u
    );
  }
});

it('preserves readonly adapter errors', async () => {
  const indexedDB = new IDBFactory();
  const signal = AbortSignal.abort();
  await seed(indexedDB, registry[0], [], 2);
  await expect(readScopeRecoveryPair(selected, revision, { indexedDB })).rejects.toEqual(
    new ReadonlyStorageError('unavailable')
  );
  await expect(readScopeRecoveryPair(selected, revision, { indexedDB, signal })).rejects.toEqual(
    new ReadonlyStorageError('timeout')
  );
});
