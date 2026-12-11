// @vitest-environment node
import { IDBDatabase, IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openAccountCatalog } from '../../src/account-catalog-owner';
import { ACCOUNT_CATALOG_DATABASE, SLOTS } from '../../src/account-catalog-owner/database';
import { prepareClaude } from '../../src/account-catalog-owner/codec';
import {
  listRecoverySlots,
  readRecoveryAccount,
} from '../../src/account-catalog-owner/recovery-reader';
import { sealDecision } from '../../src/claude-candidate-decision/codec';
import { appendCandidate } from '../../src/claude-candidate-decision/storage';
import {
  decodeAttempt,
  initial,
  keyFor,
  phases,
  type Attempt,
} from '../../src/claude-manual-attempt/codec';
import {
  observeAttemptAbsence,
  observeCandidateAbsence,
} from '../../src/claude-owner-recovery/absence';
import { PREPARE_TIMEOUT_MS, prepareRecovery } from '../../src/claude-owner-recovery/prepare';
import { ARCHIVE_COMPANION_RELATIVE_PATHS } from '../../src/lib/types';
import { STORE, SLOT_OWNER_DATABASE } from '../../src/slot-execution-owner/database';
import { makeInput, openRaw, rawPut, slotId, terminal } from '../account-catalog-owner/fixture';
import { conversationId } from '../browser/claude-account-baseline-owner/fixture';
import { attemptDB, candidateDB, setup, writeRows } from './fixture';

const digest = '5'.repeat(64);
const keyWith = (
  execution: NonNullable<Awaited<ReturnType<typeof setup>>['execution']>,
  target: string
) => [...execution.key, digest, 'liska-conversation-key/1:' + target];
const prepare = (source: Awaited<ReturnType<typeof setup>>, operations = new Set<number>()) =>
  prepareRecovery(source.slotId, 17, operations, source.factory);
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function attempt(source: Awaited<ReturnType<typeof setup>>, phase: Attempt['phase']) {
  // Deliberately not the current seed or a known seed target: only the physical owner matters.
  const a = initial(
    {
      ...source.ref,
      seedDigest: digest,
      ownerDigest: digest,
      pausedDigest: digest,
      selectedDigest: digest,
      catalogDigest: digest,
      observationDigest: digest,
      candidateDigest: null,
      basis: 'unresolved',
      conversationId: conversationId(98),
      conversationKey: 'liska-conversation-key/1:' + digest,
    },
    digest
  );
  if (phase === 'reserved') return a;
  if (phase === 'issued' || phase === 'unknown' || phase === 'scope-stopped')
    return { ...a, phase, revision: phase === 'issued' ? 1 : 2 };
  const shape =
    phase === 'confirmed-empty' ? 'empty' : phase === 'partial' ? 'partial' : 'nonempty';
  const artifacts = (['raw', 'manifest', 'canonical'] as const)
    .slice(0, shape === 'nonempty' ? 3 : 2)
    .map(kind => ({
      kind,
      relativePath: ARCHIVE_COMPANION_RELATIVE_PATHS[kind],
      byteLength: 42,
      sha256: digest,
    }));
  const complete = phase !== 'prepared' && phase !== 'writing';
  const readbacks = complete
    ? artifacts.map(({ byteLength, sha256 }) => ({
        kind: 'byte-readback-sha256' as const,
        byteLength,
        sha256,
      }))
    : [];
  return {
    ...a,
    phase,
    revision: complete ? 2 + artifacts.length * 2 : phase === 'writing' ? 3 : 2,
    prepared: {
      status: 'prepared' as const,
      shape,
      captureId: a.captureId,
      capturedAt: '2026-01-01T00:00:00.000Z',
      legacyRoutingDigest: digest,
      artifacts,
    },
    readbacks,
  };
}

describe('existing-only recovery storage', () => {
  it('only reads the selected source and leaves missing DBs absent', async () => {
    const empty = new IDBFactory();
    expect(await listRecoverySlots({ indexedDB: empty })).toEqual([]);
    expect(await readRecoveryAccount(slotId(0), { indexedDB: empty })).toBe(null);
    expect(await empty.databases()).toEqual([]);
    const source = await setup();
    const before = await source.factory.databases();
    const opens = vi.spyOn(source.factory, 'open');
    const transaction = vi.spyOn(IDBDatabase.prototype, 'transaction');
    expect(await prepare(source)).toHaveProperty('capsule');
    expect(transaction.mock.calls).not.toContainEqual(expect.arrayContaining(['readwrite']));
    expect(
      transaction.mock.calls.filter(([, mode]) => mode === 'readonly').map(([stores]) => stores)
    ).toEqual([['slots', 'owners'], ['owners'], ['slots', 'owners'], ['owners']]);
    expect(opens.mock.calls).toEqual([
      [ACCOUNT_CATALOG_DATABASE],
      [SLOT_OWNER_DATABASE],
      [candidateDB],
      [attemptDB],
      [candidateDB],
      [attemptDB],
      [ACCOUNT_CATALOG_DATABASE],
      [SLOT_OWNER_DATABASE],
    ]);
    expect(await source.factory.databases()).toEqual(before);
  });

  it('rejects zero or multiple owners and missing paused execution without initialization', async () => {
    const source = await setup(1, undefined, 0, false);
    expect(await prepare(source)).toEqual({ status: 'stopped', code: 'owner-unavailable' });
    expect((await source.factory.databases()).map(row => row.name)).toEqual([
      ACCOUNT_CATALOG_DATABASE,
    ]);
    const catalog = await openAccountCatalog(source.options);
    await rawPut(source.factory, SLOTS, slotId(2), prepareClaude(makeInput(2)).slot.bytes);
    expect(await prepareRecovery(slotId(2), 17, new Set(), source.factory)).toEqual({
      status: 'stopped',
      code: 'owner-unavailable',
    });
    await catalog.createPausedClaude(makeInput(0, 1));
    await catalog.close();
    expect(await prepare(source)).toEqual({ status: 'stopped', code: 'owner-unavailable' });
    expect((await source.factory.databases()).map(row => row.name)).toEqual([
      ACCOUNT_CATALOG_DATABASE,
    ]);
  });

  it('rejects an actually retained candidate and unrelated records do not enter the capsule', async () => {
    const source = await setup();
    const unrelated = await setup(12, source.factory, 1);
    const baseline = await prepare(source);
    const ctrl = new AbortController();
    const candidate = (s: typeof source) =>
      sealDecision(s.execution!.value, { conversationId: conversationId(99) });
    await appendCandidate(await candidate(unrelated), ctrl.signal, source.factory);
    const manual = attempt(unrelated, 'confirmed');
    await writeRows(source.factory, attemptDB, 'attempts', [
      [keyFor(manual.binding), JSON.stringify(manual)],
    ]);
    expect(await prepare(source)).toEqual(baseline);
    await appendCandidate(await candidate(source), ctrl.signal, source.factory);
    expect(await prepare(source)).toEqual({ status: 'stopped', code: 'retained-state' });
  });

  it.each(phases)(
    'rejects a selected-owner manual attempt in phase %s across other seeds/targets',
    async phase => {
      const source = await setup();
      const stored = attempt(source, phase);
      const key = keyFor(stored.binding);
      const wire = JSON.stringify(stored);
      expect(decodeAttempt(wire, key).phase).toBe(phase);
      await writeRows(source.factory, attemptDB, 'attempts', [[key, wire]]);
      expect(await prepare(source)).toEqual({ status: 'stopped', code: 'retained-state' });
    }
  );

  it.each(['shape', 'key', 'too-many', 'row-value'] as const)(
    'fails closed for %s optional storage',
    async fault => {
      const source = await setup();
      if (fault === 'shape') await writeRows(source.factory, candidateDB, 'unexpected');
      if (fault === 'key')
        await writeRows(source.factory, candidateDB, 'decisions', [['bad-key', null]]);
      if (fault === 'row-value')
        await writeRows(source.factory, candidateDB, 'decisions', [
          [keyWith(source.execution!, digest), null],
        ]);
      if (fault === 'too-many') {
        const unrelated = await setup(12, source.factory, 2);
        await writeRows(
          source.factory,
          candidateDB,
          'decisions',
          Array.from({ length: 65 }, (_, i) => [
            keyWith(unrelated.execution!, i.toString(16).padStart(64, '0')),
            null,
          ])
        );
      }
      expect(await prepare(source)).toEqual({
        status: 'stopped',
        code: fault === 'row-value' ? 'retained-state' : 'storage-unavailable',
      });
    }
  );

  it('does not repair a corrupt paused source or guess when the DB version is unsupported', async () => {
    const source = await setup();
    await writeRows(source.factory, SLOT_OWNER_DATABASE, STORE, [
      [source.execution!.key, new Uint8Array([0xff])],
    ]);
    expect(await prepare(source)).toEqual({ status: 'stopped', code: 'prepare-failed' });
    const fresh = await setup();
    (await openRaw(fresh.factory, 2, db => db.createObjectStore('attempts'), attemptDB)).close();
    expect(await prepare(fresh)).toEqual({ status: 'stopped', code: 'storage-unavailable' });
    expect(await fresh.factory.databases()).toContainEqual({ name: attemptDB, version: 2 });
  });

  it('fails on blocked/timeout, aborts even a late upgrade, and closes a late handle', async () => {
    vi.useFakeTimers();
    for (const blocked of [true, false]) {
      const close = vi.fn(),
        abort = vi.fn(),
        createObjectStore = vi.fn();
      const request = {
        result: { close, createObjectStore },
        transaction: { abort },
      } as unknown as IDBOpenDBRequest;
      const opts = { indexedDB: { open: () => request } as unknown as IDBFactory, timeoutMs: 42 };
      const result = observeCandidateAbsence(
        {
          provider: 'claude',
          slotId: makeInput().slotId,
          scopeKey: makeInput().admission.catalog.scopeKey,
          collectionId: makeInput().collectionId,
        },
        opts
      );
      const outcome = expect(result).rejects.toMatchObject({
        code: blocked ? 'unavailable' : 'timeout',
      });
      if (blocked) request.onblocked!.call(request, {} as IDBVersionChangeEvent);
      else await vi.advanceTimersByTimeAsync(43);
      await outcome;
      request.onupgradeneeded!.call(request, { oldVersion: 0 } as IDBVersionChangeEvent);
      request.onsuccess!.call(request, {} as Event);
      expect(close).toHaveBeenCalledTimes(2);
      expect(abort).toHaveBeenCalledOnce();
      expect(createObjectStore).not.toHaveBeenCalled();
    }
  });

  it('stops on an aborted absence transaction, including abort after the request result', async () => {
    const source = await setup();
    await writeRows(source.factory, attemptDB, 'attempts');
    const native = IDBObjectStore.prototype.openKeyCursor;
    vi.spyOn(IDBObjectStore.prototype, 'openKeyCursor').mockImplementation(function (
      this: IDBObjectStore,
      ...args
    ) {
      const request = native.apply(this, args);
      request.addEventListener('success', () => this.transaction.abort(), { once: true });
      return request;
    });
    await expect(observeAttemptAbsence(source.ref, source.options)).rejects.toMatchObject({
      code: 'unavailable',
    });
  });

  it.each(['slot', 'cardinality', 'presence', 'row'] as const)(
    'stops on %s drift between reads and bars concurrent preparation',
    async drift => {
      const source = await setup();
      const operations = new Set<number>();
      const hash = crypto.subtle.digest.bind(crypto.subtle);
      let injected = false;
      vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (algorithm, data) => {
        const input =
          data instanceof ArrayBuffer
            ? Buffer.from(data)
            : Buffer.from(data.buffer, data.byteOffset, data.byteLength);
        if (!injected && input.equals(Buffer.from(source.account.slot.bytes))) {
          injected = true;
          expect(operations.has(17)).toBe(true);
          expect(await prepare(source, operations)).toEqual({ status: 'stopped', code: 'busy' });
          if (drift === 'slot')
            await rawPut(
              source.factory,
              SLOTS,
              source.slotId,
              prepareClaude({ ...source.input, label: 'Changed label' }).slot.bytes
            );
          if (drift === 'cardinality') {
            const catalog = await openAccountCatalog(source.options);
            await catalog.createPausedClaude(makeInput(0, 7));
            await catalog.close();
          }
          if (drift === 'presence') await writeRows(source.factory, attemptDB, 'attempts');
          if (drift === 'row')
            await writeRows(source.factory, candidateDB, 'decisions', [
              [keyWith(source.execution!, digest), null],
            ]);
        }
        return hash(algorithm, data);
      });
      const result = await prepare(source, operations);
      expect(injected).toBe(true);
      expect(result).toEqual({
        status: 'stopped',
        code:
          drift === 'row'
            ? 'retained-state'
            : drift === 'cardinality'
              ? 'owner-unavailable'
              : 'source-changed',
      });
      expect(operations.size).toBe(0);
    }
  );

  it('releases exclusion at the deadline and does not resume rereads after late hashing', async () => {
    const source = await setup();
    const operations = new Set<number>();
    let start!: () => void;
    let resume!: () => void;
    const observed = new Promise<void>(resolve => {
      start = resolve;
    });
    const paused = new Promise<void>(resolve => {
      resume = resolve;
    });
    const hash = crypto.subtle.digest.bind(crypto.subtle);
    const opens = vi.spyOn(source.factory, 'open');
    vi.spyOn(crypto.subtle, 'digest').mockImplementation(async (algorithm, data) => {
      const input =
        data instanceof ArrayBuffer
          ? Buffer.from(data)
          : Buffer.from(data.buffer, data.byteOffset, data.byteLength);
      if (input.equals(Buffer.from(source.account.slot.bytes))) {
        start();
        await paused;
      }
      return hash(algorithm, data);
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const preparing = prepare(source, operations);
      await observed;
      expect(operations.has(17)).toBe(true);
      await vi.advanceTimersByTimeAsync(PREPARE_TIMEOUT_MS);
      expect(await preparing).toEqual({ status: 'stopped', code: 'timeout' });
      expect(operations.size).toBe(0);
      resume();
      await vi.advanceTimersByTimeAsync(1);
      expect(opens.mock.calls.map(([name]) => name)).toEqual([
        ACCOUNT_CATALOG_DATABASE,
        SLOT_OWNER_DATABASE,
        candidateDB,
        attemptDB,
      ]);
    } finally {
      resume();
    }
  });
});
