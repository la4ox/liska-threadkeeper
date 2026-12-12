// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import {
  BINDING_BYTE_LIMIT,
  decodeScopeBinding,
  encodeScopeBinding,
  localScopeBinding,
} from '../../src/chatgpt-local-scope-bindings/codec';
import { BINDING_DATABASE, BINDING_STORE } from '../../src/chatgpt-local-scope-bindings/database';
import { runScopeBindingStore } from '../../src/chatgpt-local-scope-bindings/registry';
import { SLOT_LIMIT, SLOT_PREFIX } from '../../src/lib/chatgpt-local-slot-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../../src/lib/chatgpt-request-scope-contract';

const slot = (number: number) => SLOT_PREFIX + number.toString(16).padStart(32, '0');
const key = (n: string) => CHATGPT_REQUEST_SCOPE_KEY_PREFIX + n.repeat(64);
const target = slot(99);
const value = localScopeBinding(target, key('a'));
const bytes = encodeScopeBinding(value)!;
const retain = (slotId = target, scopeKey = key('a')) => ({
  kind: 'retain' as const,
  slotId,
  bytes: encodeScopeBinding(localScopeBinding(slotId, scopeKey))!,
  consentCurrent: () => true,
});
const inspect = { kind: 'inspect', slotId: target } as const;
const forget = { kind: 'forget', slotId: target } as const;

function open(factory: IDBFactory, version: number, upgrade?: (db: IDBDatabase) => void) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(BINDING_DATABASE, version);
    request.onupgradeneeded = () => upgrade?.(request.result);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function read(db: IDBDatabase, key: IDBValidKey): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(BINDING_STORE).objectStore(BINDING_STORE).get(key);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

describe('canonical slot/scope association bytes', () => {
  it('pins the exact field order, values, evidence domains and full immutable key', () => {
    const json =
      `{"schema":"liska-chatgpt-local-slot-scope-binding/1","provider":"chatgpt","slotId":"${target}",` +
      `"scopeKey":"liska-chatgpt-request-scope/1:sha256:${'a'.repeat(64)}",` +
      '"derivationSchema":"liska-chatgpt-request-scope/1",' +
      '"evidenceSchema":"liska-chatgpt-interactive-request-scope/1",' +
      '"relation":"accepted-client-request-input","crossRunLinkable":true,' +
      '"scopeBinding":"unresolved","responseOwner":"unresolved","principal":"unresolved"}';
    expect(new TextDecoder().decode(bytes)).toBe(json);
    expect(bytes.byteLength).toBe(515);
    expect(decodeScopeBinding(bytes)).toEqual(value);
  });

  it('rejects optional claims, other domains, wrong key casing and accessor fields', () => {
    const accessor = vi.fn(() => value.scopeKey);
    for (const invalid of [
      { ...value, evidenceSchema: 'liska-chatgpt-interactive-request-scope/2' },
      { ...value, derivationSchema: 'liska-chatgpt-request-scope/2' },
      { ...value, scopeKey: value.scopeKey.replace('/1:', '/2:') },
      { ...value, scopeKey: key('A') },
      { ...value, scopeKey: key('a') + '\n' },
      { ...value, slotId: target.slice(-6) },
      { ...value, responseOwner: 'verified' },
      { ...value, crossRunLinkable: false },
      { ...value, expectedRevision: 0 },
      { ...value, label: 'extra' },
      Object.defineProperty({ ...value }, 'scopeKey', { get: accessor }),
    ])
      expect(encodeScopeBinding(invalid)).toBeUndefined();
    expect(accessor).not.toHaveBeenCalled();
  });

  it('rejects invalid UTF-8, padded views, oversized, BOM, whitespace, duplicate and reordered JSON', () => {
    const encoder = new TextEncoder();
    const json = new TextDecoder().decode(bytes);
    for (const invalid of [
      '{}',
      new Uint8Array(BINDING_BYTE_LIMIT + 1),
      Uint8Array.of(0xff),
      new Uint8Array(new ArrayBuffer(bytes.length + 2), 1, bytes.length),
      new Uint8ClampedArray(bytes),
      encoder.encode('\ufeff' + json),
      encoder.encode(json + '\n'),
      encoder.encode(
        json.replace('"provider":"chatgpt"', '"provider":"chatgpt","provider":"chatgpt"')
      ),
      encoder.encode(JSON.stringify(Object.fromEntries(Object.entries(value).reverse()))),
    ])
      expect(decodeScopeBinding(invalid)).toBeUndefined();
  });
});

describe('isolated scope association storage', () => {
  it('does not open a missing DB on Inspect/Forget, or on invalid/expired Retain', async () => {
    const factory = new IDBFactory();
    const opens = vi.spyOn(factory, 'open');
    expect(await runScopeBindingStore(inspect, factory)).toBe('absent');
    expect(await runScopeBindingStore(forget, factory)).toBe('absent');
    expect(await runScopeBindingStore({ ...retain(), bytes: Uint8Array.of(0) }, factory)).toBe(
      'invalid-message'
    );
    expect(await runScopeBindingStore({ ...retain(), consentCurrent: () => false }, factory)).toBe(
      'consent-invalid'
    );
    expect(opens).not.toHaveBeenCalled();
    expect(await factory.databases()).toEqual([]);
  });

  it('aborts accidental creation if the DB disappears between enumerate and open', async () => {
    const factory = new IDBFactory();
    vi.spyOn(factory, 'databases').mockResolvedValue([{ name: BINDING_DATABASE, version: 1 }]);
    expect(await runScopeBindingStore(inspect, factory)).toBe('absent');
    expect(await runScopeBindingStore(forget, factory)).toBe('absent');
    vi.restoreAllMocks();
    expect(await factory.databases()).toEqual([]);
  });

  it('initializes one out-of-line store and supports exact unchanged, conflict and explicit Forget', async () => {
    const factory = new IDBFactory();
    expect(await runScopeBindingStore(retain(), factory)).toBe('retained');
    expect(await runScopeBindingStore(retain(), factory)).toBe('unchanged');
    expect(await runScopeBindingStore(retain(target, key('b')), factory)).toBe('conflict');
    expect(await runScopeBindingStore(retain(slot(100)), factory)).toBe('retained');
    expect(await runScopeBindingStore(inspect, factory)).toBe('present');
    const db = await open(factory, 1);
    const store = db.transaction(BINDING_STORE).objectStore(BINDING_STORE);
    expect(Array.from(db.objectStoreNames)).toEqual([BINDING_STORE]);
    expect([store.keyPath, store.autoIncrement, store.indexNames.length]).toEqual([null, false, 0]);
    expect(await read(db, target)).toEqual(bytes);
    expect(await runScopeBindingStore(forget, factory)).toBe('forgotten');
    expect(await runScopeBindingStore(inspect, factory)).toBe('absent');
    expect(await runScopeBindingStore(forget, factory)).toBe('absent');
    expect(await read(db, slot(100))).toEqual(retain(slot(100)).bytes);
    db.close();
    expect(await factory.databases()).toEqual([{ name: BINDING_DATABASE, version: 1 }]);
  });

  it.each([
    ['a', 'unchanged'],
    ['b', 'conflict'],
  ])('arbitrates concurrent Retains atomically (%s)', async (second, result) => {
    const factory = new IDBFactory();
    expect(
      await Promise.all([
        runScopeBindingStore(retain(), factory),
        runScopeBindingStore(retain(target, key(second)), factory),
      ])
    ).toEqual(['retained', result]);
    const db = await open(factory, 1);
    expect(await read(db, target)).toEqual(bytes);
    db.close();
  });

  it.each(['wrong version', 'extra store', 'inline key', 'auto increment', 'index'])(
    'does not try to repair an unsupported layout (%s)',
    async problem => {
      const factory = new IDBFactory();
      const db = await open(factory, problem === 'wrong version' ? 2 : 1, db => {
        const store = db.createObjectStore(BINDING_STORE, {
          keyPath: problem === 'inline key' ? 'slotId' : undefined,
          autoIncrement: problem === 'auto increment',
        });
        if (problem === 'index') store.createIndex('by-slot', 'slotId');
        if (problem === 'extra store') db.createObjectStore('unrecognized');
      });
      db.close();
      for (const operation of [inspect, retain(), forget])
        expect(await runScopeBindingStore(operation, factory)).toBe('unsupported');
    }
  );

  it.each(['wrong key', 'extra field', 'wrong domain', 'out of bounds'])(
    'fails closed on malformed storage even outside the selected row (%s)',
    async problem => {
      const factory = new IDBFactory();
      const db = await open(factory, 1, db => {
        const store = db.createObjectStore(BINDING_STORE);
        if (problem === 'out of bounds') {
          for (let n = 0; n <= SLOT_LIMIT; n++) store.add(retain(slot(n)).bytes, slot(n));
        } else {
          const invalid = {
            ...value,
            ...(problem === 'extra field' ? { extra: 'unexpected' } : {}),
            ...(problem === 'wrong domain'
              ? { scopeKey: value.scopeKey.replace('/1:', '/2:') }
              : {}),
          };
          store.add(new TextEncoder().encode(JSON.stringify(invalid)), slot(50));
        }
      });
      db.close();
      for (const operation of [inspect, retain(), forget])
        expect(await runScopeBindingStore(operation, factory)).toBe('corrupt');
    }
  );

  it('rejects append at capacity but still reads exact existing rows', async () => {
    const factory = new IDBFactory();
    const db = await open(factory, 1, db => {
      const store = db.createObjectStore(BINDING_STORE);
      for (let n = 0; n < SLOT_LIMIT; n++) store.add(retain(slot(n)).bytes, slot(n));
    });
    expect(await runScopeBindingStore(retain(), factory)).toBe('full');
    expect(await runScopeBindingStore(retain(slot(0)), factory)).toBe('unchanged');
    expect(await runScopeBindingStore(inspect, factory)).toBe('absent');
    db.close();
  });
});
