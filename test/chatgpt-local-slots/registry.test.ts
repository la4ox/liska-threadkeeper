// @vitest-environment node
import { IDBDatabase, IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeLocalSlot, encodeLocalSlot } from '../../src/chatgpt-local-slots/codec';
import { DATABASE, STORE } from '../../src/chatgpt-local-slots/database';
import { runLocalSlotRequest } from '../../src/chatgpt-local-slots/registry';
import {
  CREATE_LOCAL_SLOT,
  LIST_LOCAL_SLOTS,
  RENAME_LOCAL_SLOT,
  localSlot,
} from '../../src/lib/chatgpt-local-slot-contract';

const id = (n: number) => `chatgpt-local-slot/1:${n.toString(16).padStart(32, '0')}`;
const list = { action: LIST_LOCAL_SLOTS } as const;
const create = (n: number, label = 'Personal') =>
  ({ action: CREATE_LOCAL_SLOT, slotId: id(n), label }) as const;
const rename = (n: number, label: string, expectedRevision = 0) =>
  ({ action: RENAME_LOCAL_SLOT, slotId: id(n), label, expectedRevision }) as const;
const text = new TextEncoder();

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let factory: IDBFactory;
beforeEach(() => {
  factory = new IDBFactory();
});
afterEach(() => vi.restoreAllMocks());

async function seedDatabase(version: number, setup: (db: IDBDatabase) => void): Promise<void> {
  const open = factory.open(DATABASE, version);
  open.onupgradeneeded = () => setup(open.result);
  (await done(open)).close();
}

describe('ChatGPT local slot registry', () => {
  it('does not open or create an absent registry during list or rename', async () => {
    const open = vi.spyOn(factory, 'open');
    expect(await runLocalSlotRequest(list, factory)).toMatchObject({ code: 'listed', slots: [] });
    expect(await runLocalSlotRequest(rename(1, 'Unknown'), factory)).toMatchObject({
      code: 'conflict',
    });
    expect(open).not.toHaveBeenCalled();
    expect(await factory.databases()).toEqual([]);
  });

  it('aborts accidental initialization if enumeration raced with removal', async () => {
    const databases = vi
      .spyOn(factory, 'databases')
      .mockResolvedValueOnce([{ name: DATABASE, version: 1 }]);
    expect(await runLocalSlotRequest(list, factory)).toMatchObject({ code: 'listed', slots: [] });
    expect(databases).toHaveBeenCalledOnce();
    expect(await factory.databases()).toEqual([]);
  });

  it('creates v1 canonical bytes, reopens, reconciles and never merges duplicate labels', async () => {
    const first = localSlot(id(1), 'Personal', 0);
    expect(await runLocalSlotRequest(create(1), factory)).toMatchObject({
      code: 'created',
      slot: first,
    });
    expect(await runLocalSlotRequest(create(1), factory)).toMatchObject({
      code: 'already-created',
      slot: first,
    });
    expect(await runLocalSlotRequest(create(1, 'Different'), factory)).toMatchObject({
      code: 'conflict',
      slot: null,
    });
    expect(await runLocalSlotRequest(create(2), factory)).toMatchObject({
      code: 'created',
      slot: localSlot(id(2), 'Personal', 0),
    });
    expect((await runLocalSlotRequest(list, factory)).slots).toEqual([
      first,
      localSlot(id(2), 'Personal', 0),
    ]);
    expect(await factory.databases()).toEqual([{ name: DATABASE, version: 1 }]);
    const db = await done(factory.open(DATABASE));
    expect([...db.objectStoreNames]).toEqual([STORE]);
    const store = db.transaction(STORE).objectStore(STORE);
    expect(store.keyPath).toBe(null);
    expect(store.autoIncrement).toBe(false);
    expect(await done(store.get(id(1)))).toStrictEqual(encodeLocalSlot(first));
    db.close();
  });

  it('serializes simultaneous identical creates and simultaneous competing creates across fresh connections', async () => {
    const codes = async (left: ReturnType<typeof create>, right: ReturnType<typeof create>) =>
      (await Promise.all([runLocalSlotRequest(left, factory), runLocalSlotRequest(right, factory)]))
        .map(r => r.code)
        .sort();
    expect(await codes(create(1), create(1))).toEqual(['already-created', 'created']);
    expect(await codes(create(2, 'First'), create(2, 'Second'))).toEqual(['conflict', 'created']);
    expect((await runLocalSlotRequest(list, factory)).slots).toHaveLength(2);
  });

  it('applies capacity atomically and reconciles exact existing records at capacity', async () => {
    const results = await Promise.all(
      Array.from({ length: 17 }, (_, n) => runLocalSlotRequest(create(n), factory))
    );
    expect(results.filter(r => r.code === 'created')).toHaveLength(16);
    expect(results.filter(r => r.code === 'full')).toHaveLength(1);
    const listed = await runLocalSlotRequest(list, factory);
    expect(listed.slots).toHaveLength(16);
    const existing = listed.slots[0];
    expect(
      (
        await runLocalSlotRequest(
          { action: CREATE_LOCAL_SLOT, slotId: existing.slotId, label: existing.label },
          factory
        )
      ).code
    ).toBe('already-created');
  });

  it('applies atomic rename CAS, reconciles same label without increment, and rejects stale writes', async () => {
    await runLocalSlotRequest(create(1), factory);
    const write = vi.spyOn(IDBObjectStore.prototype, 'put');
    expect(await runLocalSlotRequest(rename(1, 'Personal'), factory)).toMatchObject({
      code: 'unchanged',
      slot: localSlot(id(1), 'Personal', 0),
    });
    expect(write).not.toHaveBeenCalled();
    const pair = await Promise.all([
      runLocalSlotRequest(rename(1, 'Blue'), factory),
      runLocalSlotRequest(rename(1, 'Green'), factory),
    ]);
    expect(pair.map(r => r.code).sort()).toEqual(['conflict', 'renamed']);
    expect(write).toHaveBeenCalledOnce();
    const kept = pair.find(r => r.code === 'renamed')!.slot!;
    expect(kept.revision).toBe(1);
    expect((await runLocalSlotRequest(rename(1, kept.label), factory)).code).toBe('conflict');
    expect((await runLocalSlotRequest(create(1, kept.label), factory)).code).toBe('conflict');
    expect((await runLocalSlotRequest(list, factory)).slots).toEqual([kept]);
  });

  it('rejects rename overflow without modifying the row', async () => {
    const row = localSlot(id(1), 'End', Number.MAX_SAFE_INTEGER);
    await seedDatabase(1, db => db.createObjectStore(STORE).add(encodeLocalSlot(row), row.slotId));
    expect((await runLocalSlotRequest(rename(1, 'Different', row.revision), factory)).code).toBe(
      'revision-limit'
    );
    expect((await runLocalSlotRequest(list, factory)).slots).toEqual([row]);
  });

  it.each([
    ['future version', 2, (db: IDBDatabase) => db.createObjectStore(STORE)],
    ['wrong store', 1, (db: IDBDatabase) => db.createObjectStore('unfamiliar')],
    ['wrong key path', 1, (db: IDBDatabase) => db.createObjectStore(STORE, { keyPath: 'slotId' })],
    [
      'unknown index',
      1,
      (db: IDBDatabase) => db.createObjectStore(STORE).createIndex('name', 'label'),
    ],
  ] as const)('preserves %s without rewriting it', async (_name, version, setup) => {
    await seedDatabase(version, setup);
    expect((await runLocalSlotRequest(list, factory)).code).toBe('unsupported');
    expect((await runLocalSlotRequest(create(1), factory)).code).toBe('unsupported');
    expect((await runLocalSlotRequest(rename(1, 'No'), factory)).code).toBe('unsupported');
    expect(await factory.databases()).toEqual([{ name: DATABASE, version }]);
  });

  it.each([
    ['malformed UTF-8', () => Uint8Array.of(0xc0, 0xaf)],
    ['mismatched key', () => encodeLocalSlot(localSlot(id(2), 'Different', 0))],
    ['wrong storage type', () => localSlot(id(1), 'Object', 0)],
    [
      'noncanonical whitespace',
      () => text.encode(` ${JSON.stringify(localSlot(id(1), 'Personal', 0))}`),
    ],
    ['over the byte cap', () => new Uint8Array(513)],
  ] as const)('fails all operations closed on %s', async (_name, bytes) => {
    const original = bytes();
    await seedDatabase(1, db => db.createObjectStore(STORE).add(original, id(1)));
    expect(await runLocalSlotRequest(list, factory)).toMatchObject({ code: 'corrupt', slots: [] });
    expect((await runLocalSlotRequest(create(2), factory)).code).toBe('corrupt');
    expect((await runLocalSlotRequest(rename(1, 'No'), factory)).code).toBe('corrupt');
    const db = await done(factory.open(DATABASE));
    expect(await done(db.transaction(STORE).objectStore(STORE).get(id(1)))).toEqual(original);
    db.close();
  });

  it('reports pre-existing over-capacity data as corrupt, not a truncated inventory', async () => {
    await seedDatabase(1, db => {
      const store = db.createObjectStore(STORE);
      for (let n = 0; n < 17; n++)
        store.add(encodeLocalSlot(localSlot(id(n), 'Existing', 0)), id(n));
    });
    expect(await runLocalSlotRequest(list, factory)).toMatchObject({ code: 'corrupt', slots: [] });
    expect((await runLocalSlotRequest(create(18), factory)).code).toBe('corrupt');
  });

  it('returns quota failure without leaking exception text', async () => {
    const add = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementationOnce(() => {
      throw new DOMException('sensitive filesystem details', 'QuotaExceededError');
    });
    expect(await runLocalSlotRequest(create(1), factory)).toStrictEqual({
      schema: 'liska-chatgpt-local-slot-mutation/1',
      code: 'quota-exceeded',
      slot: null,
    });
    expect(add).toHaveBeenCalledOnce();
    expect((await runLocalSlotRequest(list, factory)).slots).toEqual([]);
  });

  it('does not report an add request as successful when its transaction aborts', async () => {
    const add = IDBObjectStore.prototype.add;
    vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementationOnce(function (
      this: IDBObjectStore,
      value,
      key
    ) {
      const request = add.call(this, value, key);
      this.transaction.abort();
      return request;
    });
    expect((await runLocalSlotRequest(create(1), factory)).code).toBe('aborted');
    expect((await runLocalSlotRequest(list, factory)).slots).toEqual([]);
  });

  it('times out a stalled noncreating lookup without opening anything', async () => {
    vi.spyOn(factory, 'databases').mockImplementationOnce(() => new Promise(() => {}));
    const open = vi.spyOn(factory, 'open');
    expect((await runLocalSlotRequest(list, factory, 10)).code).toBe('timed-out');
    expect(open).not.toHaveBeenCalled();
  });

  it('does not fall back to opening storage if noncreating enumeration is unsupported', async () => {
    Object.defineProperty(factory, 'databases', { value: undefined });
    const open = vi.spyOn(factory, 'open');
    expect((await runLocalSlotRequest(list, factory)).code).toBe('unsupported');
    expect((await runLocalSlotRequest(rename(1, 'New'), factory)).code).toBe('unsupported');
    expect(open).not.toHaveBeenCalled();
  });

  it('aborts database initialization if creation of the store fails', async () => {
    vi.spyOn(IDBDatabase.prototype, 'createObjectStore').mockImplementationOnce(() => {
      throw new DOMException('private quota detail', 'QuotaExceededError');
    });
    expect(await runLocalSlotRequest(create(1), factory)).toMatchObject({
      code: 'quota-exceeded',
      slot: null,
    });
    // A later read queues behind the rollback, not a partially initialized database.
    expect((await runLocalSlotRequest(list, factory)).slots).toEqual([]);
    expect(await factory.databases()).toEqual([]);
  });

  it('reports a blocked open without keeping a connection arriving after the receipt', async () => {
    const late = { close: vi.fn(), transaction: vi.fn() };
    const request = {
      result: late,
      onblocked: undefined as (() => void) | undefined,
      onsuccess: undefined as (() => void) | undefined,
    };
    const open = vi
      .spyOn(factory, 'open')
      .mockReturnValueOnce(request as unknown as IDBOpenDBRequest);
    const pending = runLocalSlotRequest(create(1), factory);
    request.onblocked?.();
    expect((await pending).code).toBe('unavailable');
    request.onsuccess?.();
    expect(late.close).toHaveBeenCalledOnce();
    expect(late.transaction).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledOnce();
  });

  it('prevents a delayed open from initializing storage after its timeout', async () => {
    const db = { close: vi.fn(), createObjectStore: vi.fn() };
    const tx = { abort: vi.fn() };
    const request = {
      result: db,
      transaction: tx,
      onupgradeneeded: undefined as
        | ((event: { oldVersion: number; newVersion: number }) => void)
        | undefined,
    };
    vi.spyOn(factory, 'open').mockReturnValueOnce(request as unknown as IDBOpenDBRequest);
    expect((await runLocalSlotRequest(create(1), factory, 10)).code).toBe('timed-out');
    request.onupgradeneeded?.({ oldVersion: 0, newVersion: 1 });
    expect(tx.abort).toHaveBeenCalledOnce();
    expect(db.close).toHaveBeenCalledOnce();
    expect(db.createObjectStore).not.toHaveBeenCalled();
  });
});

describe('canonical slot byte codec', () => {
  it('round trips exact UTF-8 including NFC, emoji and escapes', () => {
    const row = localSlot(id(1), 'Café 🐈 "notes" \\', 3);
    const bytes = encodeLocalSlot(row)!;
    expect(new TextDecoder().decode(bytes)).toBe(JSON.stringify(row));
    expect(decodeLocalSlot(bytes)).toStrictEqual(row);
  });

  it('rejects BOM, reordered and duplicate keys, alternative escapes and noncanonical numbers', () => {
    const original = JSON.stringify(localSlot(id(1), 'A', 0));
    for (const raw of [
      `\uFEFF${original}`,
      original.replace('"revision":0', '"revision":-0'),
      original.replace('"revision":0', '"revision":0e0'),
      original.replace('"revision":0', '"revision":0,"revision":0'),
      original.replace('"A"', '"\\u0041"'),
      '{"revision":0,' + original.slice(1).replace(',"revision":0', ''),
    ]) {
      expect(decodeLocalSlot(text.encode(raw)), raw).toBeUndefined();
    }
  });

  it('rejects extra fields, wrong provider or schema, future revision and invalid labels or IDs', () => {
    const row = localSlot(id(1), 'Valid', 0);
    for (const invalid of [
      { ...row, account: 'private' },
      { ...row, provider: 'claude' },
      { ...row, schema: 'liska-chatgpt-local-slot/2' },
      { ...row, revision: Number.MAX_SAFE_INTEGER + 1 },
      { ...row, revision: -1 },
      { ...row, revision: 0.1 },
      { ...row, revision: -0 },
      { ...row, slotId: `${id(1)}\n` },
      { ...row, slotId: id(10).toUpperCase() },
      ...['Bad ', 'Cafe\u0301', 'A\u202e', 'A\nB', '\ud800', '🐈'.repeat(65), 'a'.repeat(81)].map(
        label => ({ ...row, label })
      ),
    ]) {
      expect(encodeLocalSlot(invalid)).toBeUndefined();
    }
  });
});
