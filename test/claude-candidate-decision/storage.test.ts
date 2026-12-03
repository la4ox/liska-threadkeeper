// @vitest-environment node
import { IDBDatabase, IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, expect, it, vi } from 'vitest';
import { prepareClaude } from '../../src/account-catalog-owner/codec';
import { pausedRecord } from '../../src/slot-execution-owner/codec';
import { deriveSlotPreview } from '../../src/slot-preview/seed';
import { SAME_SLOT } from '../../src/lib/slot-preview-contract';
import { sha256Hex } from '../../src/lib/sha256';
import { RECORD_LIMIT, sealDecision } from '../../src/claude-candidate-decision/codec';
import { appendCandidate, DECISION_DATABASE } from '../../src/claude-candidate-decision/storage';
import { openRaw, makeInput, snapshot, terminal } from '../account-catalog-owner/fixture';
import { asText, evidence } from '../slot-preview/fixture';
import { conversationId } from '../browser/claude-account-baseline-owner/fixture';
const marker = (token: string) => ({
  source: 'claude-chat-conversations-v2.updated_at/1' as const,
  token,
});
const encode = (s: string) => new TextEncoder().encode(s);
async function source() {
  const owner = prepareClaude(makeInput(0, 0, 12, 'old-token')).owner.value;
  const r = await deriveSlotPreview(owner, owner.slotId, SAME_SLOT, asText(await evidence()));
  return pausedRecord(r.sourceOwner, r.seed);
}
const fresh = (token = 'new-token') => ({
  conversationId: conversationId(11),
  marker: marker(token),
});
const signal = () => new AbortController().signal;
const dump = async (f: IDBFactory) =>
  (await snapshot(f, ['decisions'], DECISION_DATABASE)).decisions;
afterEach(() => vi.restoreAllMocks());
it('refuses invalid evidence, wrong derived identity and oversize bytes before storage', async () => {
  const r = await source(),
    observed = fresh();
  for (const bad of [
    { ...observed, conversationId: 'not-uuid' },
    { conversationId: conversationId(99), marker: marker('x'.repeat(257)) },
  ])
    await expect(sealDecision(r, bad)).rejects.toMatchObject({ code: 'baseline-changed' });
  const targets = r.seed.targets.map(t => ({ ...t, conversationKey: 'wrong' }));
  await expect(
    sealDecision({ ...r, seed: { ...r.seed, targets } }, observed)
  ).rejects.toMatchObject({ code: 'baseline-changed' });
  await expect(
    sealDecision({ ...r, seed: { ...r.seed, ownerDigest: 'x'.repeat(RECORD_LIMIT) } }, observed)
  ).rejects.toMatchObject({ code: 'baseline-changed' });
  const db = new IDBFactory(),
    ctrl = new AbortController();
  ctrl.abort();
  await expect(
    appendCandidate(await sealDecision(r, observed), ctrl.signal, db)
  ).rejects.toMatchObject({ code: 'context-invalid' });
  expect(await db.databases()).toEqual([]);
});
it('refuses a native transaction downgrade instead of silently accepting relaxed durability', async () => {
  const db = new IDBFactory(),
    ready = await sealDecision(await source(), fresh()),
    original = IDBDatabase.prototype.transaction;
  const add = vi.spyOn(IDBObjectStore.prototype, 'add');
  vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
    this: IDBDatabase,
    ...args
  ) {
    const tx = original.apply(this, args);
    if (args[1] === 'readwrite') Object.defineProperty(tx, 'durability', { value: 'relaxed' });
    return tx;
  });
  await expect(appendCandidate(ready, signal(), db)).rejects.toMatchObject({
    code: 'storage-unavailable',
  });
  expect(add).not.toHaveBeenCalled();
  expect(await dump(db)).toEqual([]);
});
it.each(['request-error', 'lost-add-success'] as const)(
  'does not acknowledge or retry a %s without terminal and request evidence',
  async mode => {
    const db = new IDBFactory(),
      ready = await sealDecision(await source(), fresh()),
      original = IDBObjectStore.prototype.add;
    const add = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
      this: IDBObjectStore,
      v,
      k
    ) {
      if (mode === 'request-error') original.call(this, new Uint8Array([1]), k);
      const req = original.call(this, v, k);
      if (mode === 'lost-add-success')
        req.addEventListener('success', event => event.stopImmediatePropagation(), { once: true });
      return req;
    });
    await expect(appendCandidate(ready, signal(), db)).rejects.toMatchObject({
      code: mode === 'request-error' ? 'transaction-aborted' : 'transaction-outcome-unknown',
    });
    expect(add).toHaveBeenCalledOnce();
    add.mockRestore();
    expect(await appendCandidate(ready, signal(), db)).toBe(
      mode === 'request-error' ? 'recorded' : 'already-recorded'
    );
  }
);

it('reconstructs target-only stable physical and canonical evidence for unresolved + fresh change; same is ineligible', async () => {
  const record = await source(),
    ready = await sealDecision(record, fresh());
  expect(await sealDecision(record, fresh())).toEqual(ready);
  const target = record.seed.targets.find(t => t.conversationId === conversationId(11))!;
  expect(target.disposition).toBe('unresolved');
  const body = JSON.parse(ready.canonical),
    { owner, ownerDigest, seedDigest } = record.seed;
  expect(body).toEqual({
    schema: 'liska-claude-slot-candidate-decision/1',
    revision: 0,
    phase: 'recorded',
    sourceOwner: owner,
    ownerDigest,
    seedDigest,
    pausedRecordSha256: await sha256Hex(encode(JSON.stringify(record))),
    conversationId: target.conversationId,
    conversationKey: target.conversationKey,
    decision: 'retain-candidate',
    reason: 'changed',
    baseline: { disposition: 'unresolved', marker: { state: 'present', ...marker('old-token') } },
    observed: {
      marker: { state: 'present', ...marker('new-token') },
      admission: 'manual-owner-bound-terminal-list-pair/1',
      provenance: 'caller-projected',
      scopeDerivation: 'provided-header-pair-sha256',
      personalContextAssertion: 'manual-same-visible-personal-context',
    },
    accountComplete: false,
    executionAuthorized: false,
    operations: [],
  });
  expect(ready.key).toEqual([
    owner.provider,
    owner.slotId,
    owner.scopeKey,
    owner.collectionId,
    seedDigest,
    target.conversationKey,
  ]);
  expect(ready.digest).toBe(await sha256Hex(encode(ready.canonical)));
  expect(encode(ready.canonical).byteLength).toBeLessThanOrEqual(RECORD_LIMIT);
  expect(ready.canonical).not.toContain(conversationId(0));
  await expect(sealDecision(record, fresh('old-token'))).rejects.toMatchObject({
    code: 'baseline-changed',
  });
  const db = new IDBFactory();
  for (const forged of [
    { ...ready, key: ['x'] },
    { ...ready, canonical: 'x'.repeat(RECORD_LIMIT + 1) },
  ])
    await expect(appendCandidate(forged, signal(), db)).rejects.toMatchObject({
      code: 'baseline-changed',
    });
  expect(await db.databases()).toEqual([]);
});
it('serializes concurrently identical and conflicting writers and reconciles at capacity', async () => {
  const r = await source(),
    a = await sealDecision(r, fresh()),
    b = await sealDecision(r, fresh('different'));
  const db = new IDBFactory(),
    insert = (value: typeof a) => appendCandidate(value, signal(), db);
  expect((await Promise.all([insert(a), insert(a)])).sort()).toEqual([
    'already-recorded',
    'recorded',
  ]);
  const other = new IDBFactory();
  const outcomes = await Promise.allSettled(
    [a, b].map(value => appendCandidate(value, signal(), other))
  );
  expect(outcomes.filter(o => o.status === 'fulfilled')).toHaveLength(1);
  expect(outcomes.find(o => o.status === 'rejected')).toMatchObject({
    reason: { code: 'conflict' },
  });
  const native = await openRaw(db, 1, undefined, DECISION_DATABASE);
  const tx = native.transaction('decisions', 'readwrite');
  for (let i = 0; i < 63; i++)
    tx.objectStore('decisions').add(new Uint8Array([42]), ['fixture', i]);
  await terminal(tx);
  native.close();
  const before = await dump(db);
  expect(await insert(a)).toBe('already-recorded');
  await expect(insert(b)).rejects.toMatchObject({ code: 'conflict' });
  await expect(
    insert(await sealDecision(r, { conversationId: conversationId(99) }))
  ).rejects.toMatchObject({ code: 'capacity' });
  expect(await dump(db)).toEqual(before);
});
it.each(['quota', 'abort', 'lost-complete', 'lost-abort', 'versionchange'] as const)(
  'settles on terminal evidence only: %s',
  async mode => {
    const ready = await sealDecision(await source(), fresh()),
      db = new IDBFactory(),
      ctrl = new AbortController();
    const original = IDBObjectStore.prototype.add;
    let actual: Promise<string> | undefined;
    const add = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
      this: IDBObjectStore,
      v,
      k
    ) {
      const tx = this.transaction;
      actual = terminal(tx);
      if (mode === 'quota') throw new DOMException('private', 'QuotaExceededError');
      const req = original.call(this, v, k);
      req.addEventListener(
        'success',
        () => {
          if (mode === 'lost-complete') tx.oncomplete = null;
          else if (mode === 'versionchange')
            tx.db.onversionchange!.call(tx.db, { newVersion: null } as IDBVersionChangeEvent);
          else {
            if (mode === 'lost-abort') tx.onabort = null;
            ctrl.abort();
          }
        },
        { once: true }
      );
      return req;
    });
    await expect(appendCandidate(ready, ctrl.signal, db, 80)).rejects.toMatchObject({
      code:
        mode === 'quota'
          ? 'quota-exceeded'
          : mode.startsWith('lost')
            ? 'transaction-outcome-unknown'
            : 'transaction-aborted',
    });
    expect(await actual).toBe(mode === 'lost-complete' ? 'complete' : 'abort');
    expect(add).toHaveBeenCalledOnce();
    add.mockRestore();
    expect(await appendCandidate(ready, signal(), db)).toBe(
      mode === 'lost-complete' ? 'already-recorded' : 'recorded'
    );
  }
);
it.each(['blocked', 'deadline', 'cancel'] as const)(
  'refuses a late initial upgrade and closes late success after %s',
  async mode => {
    const ready = await sealDecision(await source(), fresh()),
      ctrl = new AbortController(),
      abort = vi.fn(),
      close = vi.fn(),
      createObjectStore = vi.fn();
    const req = {
      transaction: { abort },
      result: { objectStoreNames: [], close, createObjectStore },
    } as unknown as IDBOpenDBRequest;
    const open = vi.fn(() => req),
      f = { open } as unknown as IDBFactory;
    const pending = appendCandidate(ready, ctrl.signal, f, 30);
    if (mode === 'blocked') req.onblocked!.call(req, {} as IDBVersionChangeEvent);
    if (mode === 'cancel') ctrl.abort();
    await expect(pending).rejects.toMatchObject({
      code: mode === 'cancel' ? 'context-invalid' : 'storage-unavailable',
    });
    req.onupgradeneeded!.call(req, { oldVersion: 0 } as IDBVersionChangeEvent);
    req.onsuccess!.call(req, {} as Event);
    expect(abort).toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
    expect(createObjectStore).not.toHaveBeenCalled();
  }
);
it.each(['higher-version', 'index', 'inline-key', 'auto-increment', 'extra-store'])(
  'does not adopt or migrate %s',
  async mode => {
    const db = new IDBFactory(),
      version = mode === 'higher-version' ? 2 : 1;
    const native = await openRaw(
      db,
      version,
      d => {
        const s = d.createObjectStore('decisions', {
          autoIncrement: mode === 'auto-increment',
          keyPath: mode === 'inline-key' ? 'id' : null,
        });
        if (mode === 'index') s.createIndex('foreign', 'foreign');
        if (mode === 'extra-store') d.createObjectStore('foreign');
      },
      DECISION_DATABASE
    );
    native.close();
    await expect(
      appendCandidate(await sealDecision(await source(), fresh()), signal(), db)
    ).rejects.toMatchObject({ code: 'storage-unavailable' });
    expect(await db.databases()).toEqual([{ name: DECISION_DATABASE, version }]);
  }
);
