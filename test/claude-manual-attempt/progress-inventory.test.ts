// @vitest-environment node
import {
  IDBDatabase as FakeDatabase,
  IDBFactory as FakeFactory,
  IDBObjectStore as FakeObjectStore,
} from 'fake-indexeddb';
import { afterEach, expect, it, vi } from 'vitest';
import { RECORD_LIMIT } from '../../src/claude-candidate-decision/codec';
import { keyFor, type Attempt } from '../../src/claude-manual-attempt/codec';
import { readProgressInventory } from '../../src/claude-manual-attempt/progress-inventory';
import { ARCHIVE_COMPANION_RELATIVE_PATHS } from '../../src/lib/types';

const attempts = ['liska-claude-manual-attempts-v1', 'attempts'] as const;
const decisions = ['liska-claude-slot-candidate-decisions-v1', 'decisions'] as const;
const domains = [attempts, decisions].map(domain => ({ store: domain[1], domain }));
const hex = (n: number, length = 64) => n.toString(16).padStart(length, '0');
const owner = {
  provider: 'claude' as const,
  slotId: 'account-slot/1:' + hex(1, 32),
  scopeKey: 'claude-list-scope/1:' + hex(1),
  collectionId: 'claude-account-collection/1:' + hex(1, 32),
  seedDigest: hex(1),
};
const unrelated = { ...owner, slotId: 'account-slot/1:' + hex(2, 32) };
const otherSeed = { ...owner, seedDigest: hex(2) };
const empty = { attempts: [], candidates: [], occupied: false, full: false };
const revisions = { reserved: 0, issued: 1, prepared: 2, writing: 3, unknown: 2 } as const;

function attempt(
  index: number,
  source = owner,
  phase: keyof typeof revisions = 'unknown'
): Attempt {
  const uuid = `12345678-1234-4321-a321-${hex(index, 12)}`;
  const captureId = 'capture-claude-' + uuid;
  return {
    schema: 'liska-claude-manual-attempt/1',
    binding: {
      ...source,
      ownerDigest: hex(3),
      pausedDigest: hex(4),
      selectedDigest: hex(5),
      catalogDigest: hex(6),
      observationDigest: hex(7),
      conversationId: uuid,
      conversationKey: `liska-conversation-key/1:${hex(index)}`,
      basis: 'unresolved',
      candidateDigest: null,
    },
    destinationPlanDigest: hex(8),
    operationId: 'operation-' + uuid,
    attemptId: 'attempt-' + uuid,
    captureId,
    destination: 'obsidian',
    charge: 1,
    revision: revisions[phase],
    phase,
    prepared:
      phase === 'prepared' || phase === 'writing'
        ? {
            captureId,
            shape: 'empty',
            status: 'prepared',
            legacyRoutingDigest: hex(9),
            capturedAt: '2026-01-01T00:00:00.000Z',
            artifacts: (['raw', 'manifest'] as const).map(kind => ({
              kind,
              relativePath: ARCHIVE_COMPANION_RELATIVE_PATHS[kind],
              byteLength: 1,
              sha256: hex(10),
            })),
          }
        : null,
    readbacks: [],
  };
}

type Row = [IDBValidKey, unknown];
const row = (a: Attempt, value: unknown = JSON.stringify(a)): Row => [keyFor(a.binding), value];

async function seed(indexedDB: IDBFactory, [name, store]: readonly [string, string], rows: Row[]) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      for (const [key, value] of rows) tx.objectStore(store).add(value, key);
    });
  } finally {
    db.close();
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

it('treats missing databases as empty without leaving either one behind', async () => {
  const indexedDB = new FakeFactory();
  expect(await readProgressInventory(owner, { indexedDB })).toEqual(empty);
  expect(await indexedDB.databases()).toEqual([]);
});

it.each(['reserved', 'issued', 'prepared', 'writing'] as const)(
  'returns only selected rows, but preserves an unrelated %s hold',
  async phase => {
    const indexedDB = new FakeFactory();
    const selected = attempt(1);
    const foreign = attempt(2, unrelated, phase);
    const candidate = attempt(3);
    const bytes = Uint8Array.of(1, 2, 3);
    await seed(indexedDB, attempts, [row(selected), row(foreign)]);
    await seed(indexedDB, decisions, [row(candidate, bytes), row(foreign, 'opaque')]);
    const get = vi.spyOn(FakeObjectStore.prototype, 'get');
    const transaction = vi.spyOn(FakeDatabase.prototype, 'transaction');
    expect(await readProgressInventory(owner, { indexedDB })).toEqual({
      attempts: [selected],
      candidates: [{ key: candidate.binding.conversationKey, bytes }],
      occupied: true,
      full: false,
    });
    expect(get.mock.calls.map(([key]) => key)).toEqual([
      keyFor(selected.binding),
      keyFor(foreign.binding),
      keyFor(candidate.binding),
    ]);
    expect(transaction.mock.calls.map(([, mode]) => mode)).toEqual(['readonly', 'readonly']);
  }
);

it.each(domains)(
  'caps the entire $store inventory, not just selected rows',
  async ({ domain, store }) => {
    const indexedDB = new FakeFactory();
    const foreignRow = (i: number) => row(attempt(i, unrelated));
    await seed(
      indexedDB,
      domain,
      Array.from({ length: 64 }, (_, i) => foreignRow(i))
    );
    const full = store === 'attempts';
    expect(await readProgressInventory(owner, { indexedDB })).toEqual({ ...empty, full });
    await seed(indexedDB, domain, [foreignRow(64)]);
    const get = vi.spyOn(FakeObjectStore.prototype, 'get');
    await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
    expect(get).toHaveBeenCalledTimes(full ? 64 : 0);
  }
);

it.each(domains)(
  'rejects a different seed for the same owner in $store',
  async ({ domain, store }) => {
    const indexedDB = new FakeFactory();
    const a = attempt(1, otherSeed);
    await seed(indexedDB, domain, [store === 'attempts' ? row(a) : row(a, Uint8Array.of(1))]);
    await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
  }
);

it('rejects unrecognized unrelated decision keys without reading their values', async () => {
  const indexedDB = new FakeFactory();
  const key = [...keyFor(attempt(1, unrelated).binding).slice(0, -1), 'unqualified'];
  await seed(indexedDB, decisions, [[key, Uint8Array.of(1)]]);
  const get = vi.spyOn(FakeObjectStore.prototype, 'get');
  await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
  expect(get).not.toHaveBeenCalled();
});

it.each([
  'not bytes',
  new Uint8Array(0),
  new Uint8Array(2).subarray(1),
  new Uint8Array(2).subarray(0, 1),
  new Uint8Array(RECORD_LIMIT + 1),
])('rejects invalid selected decision containers (%#)', async value => {
  const indexedDB = new FakeFactory();
  await seed(indexedDB, decisions, [row(attempt(1), value)]);
  await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
});

it('rejects a structurally valid but displaced unrelated attempt', async () => {
  const indexedDB = new FakeFactory();
  await seed(indexedDB, attempts, [row(attempt(1, unrelated), JSON.stringify(attempt(1)))]);
  await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
});

it('rejects concurrent outstanding rows even when both belong to other owners', async () => {
  const indexedDB = new FakeFactory();
  await seed(indexedDB, attempts, [
    row(attempt(1, unrelated, 'reserved')),
    row(
      attempt(
        2,
        { ...unrelated, collectionId: 'claude-account-collection/1:' + hex(2, 32) },
        'issued'
      )
    ),
  ]);
  await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
});

it.each(['operationId', 'attemptId', 'captureId'] as const)(
  'rejects globally duplicated %s even after attempts stop',
  async field => {
    const indexedDB = new FakeFactory();
    const first = attempt(1);
    const second = { ...attempt(2, unrelated), [field]: first[field] };
    await seed(indexedDB, attempts, [row(first), row(second)]);
    await expect(readProgressInventory(owner, { indexedDB })).rejects.toThrow();
  }
);
