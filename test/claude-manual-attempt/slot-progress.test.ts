// @vitest-environment node
import { performance as nodePerformance } from 'node:perf_hooks';
import { IDBDatabase } from 'fake-indexeddb';
import { afterEach, expect, it, vi } from 'vitest';
import { ACCOUNT_CATALOG_DATABASE } from '../../src/account-catalog-owner/database';
import { DECISION_DATABASE } from '../../src/claude-candidate-decision/storage';
import { keyFor } from '../../src/claude-manual-attempt/codec';
import { ATTEMPT_DB, ATTEMPT_STORE } from '../../src/claude-manual-attempt/database';
import { inspectSlotProgress } from '../../src/claude-manual-attempt/progress';
import { readManualSource } from '../../src/claude-manual-attempt/source';
import { inspectAttempt } from '../../src/claude-manual-attempt/storage';
import {
  readProgressReceipt,
  type ProgressCounts,
  type ProgressReceipt,
} from '../../src/lib/claude-slot-progress-contract';
import { SLOT_OWNER_DATABASE, STORE } from '../../src/slot-execution-owner/database';
import { openRaw, snapshot, terminal } from '../account-catalog-owner/fixture';
import { openManualContext, setup } from './fixture';

type Context = Awaited<ReturnType<typeof setup>>;
const base = {
  schema: 'liska-claude-slot-progress/1',
  paused: true,
  accountComplete: false,
  executionAuthorized: false,
};
const zero = {
  seedTargets: 0,
  held: 0,
  candidates: 0,
  untouched: 0,
  charged: 0,
  confirmed: 0,
  confirmedEmpty: 0,
  partial: 0,
  reserved: 0,
  uncertain: 0,
  scopeStopped: 0,
  destinationUnverified: 0,
} satisfies ProgressCounts;
const mixedSeed = { seedTargets: 12, held: 9, untouched: 3 };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function observe(t: Context, settings = t.deps.settings) {
  // The list harness stubs resource entries, but progress also uses a monotonic deadline.
  performance.now = () => nodePerformance.now();
  return inspectSlotProgress(t.owner.slotId, { factory: t.factory, settings });
}

function expectCounts(result: ProgressReceipt, counts: Partial<ProgressCounts>, blocked = false) {
  // Assert the entire wire shape: no source keys, IDs, artifacts, paths or private values.
  expect(result).toEqual({
    ...base,
    status: 'observed',
    ...zero,
    ...counts,
    newWorkBlocked: blocked,
  });
  expect(readProgressReceipt(result)).toEqual(result);
}

function expectStopped(result: ProgressReceipt, status: 'unavailable' | 'conflict' | 'changed') {
  expect(result).toEqual({ ...base, status });
  expect(readProgressReceipt(result)).toEqual(result);
}

async function reserve(t: Context) {
  for (let i = 0; i < 4; i++) t.h.deps.permitted.mockResolvedValueOnce(true);
  t.h.deps.permitted.mockResolvedValueOnce(false);
  expect((await t.run('start')).state).toBe('reserved');
}

async function replaceRow(
  t: Context,
  database: string,
  store: string,
  key: IDBValidKey,
  value: unknown
) {
  const db = await openRaw(t.factory, 1, undefined, database);
  try {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    expect(await terminal(tx)).toBe('complete');
  } finally {
    db.close();
  }
}

it('twelve histories held with no attempts or decisions is a read-only, non-authorizing receipt', async () => {
  const t = await setup(true);
  const catalogBefore = await snapshot(t.factory);
  const baselineBefore = await snapshot(t.factory, [STORE], SLOT_OWNER_DATABASE);
  const databases = await t.factory.databases();
  const transaction = vi.spyOn(IDBDatabase.prototype, 'transaction');
  const createStore = vi.spyOn(IDBDatabase.prototype, 'createObjectStore');
  expectCounts(await observe(t), { seedTargets: 12, held: 12 });
  const modes = transaction.mock.results.map(call => call.value.mode);
  expect(modes).toContain('readonly');
  // FakeIndexedDB models a missing DB open as an internal versionchange transaction.
  // It must be aborted without creating any stores or leaving a database.
  expect(modes.every(mode => mode === 'readonly' || mode === 'versionchange')).toBe(true);
  expect(createStore).not.toHaveBeenCalled();
  expect(await t.factory.databases()).toEqual(databases);
  expect(await snapshot(t.factory)).toEqual(catalogBefore);
  expect(await snapshot(t.factory, [STORE], SLOT_OWNER_DATABASE)).toEqual(baselineBefore);
  for (const effect of [t.arm, t.h.fetch, t.send, t.write, t.h.browser.tabs.query]) {
    expect(effect).not.toHaveBeenCalled();
  }
});

it('counts unresolved seed work and held/new candidates once, then projects three distinct outcomes', async () => {
  const seed = await setup();
  const held = await openManualContext(seed.factory, seed.owner, 1);
  await held.candidate();
  const fresh = await openManualContext(seed.factory, seed.owner, 90);
  await fresh.candidate();
  expectCounts(await observe(seed), { ...mixedSeed, candidates: 2, untouched: 5 });

  const unresolved = await openManualContext(seed.factory, seed.owner, 10);
  expect((await unresolved.run('start')).state).toBe('confirmed');
  const empty = await openManualContext(seed.factory, seed.owner, 1);
  empty.send.mockImplementationOnce(async (_tab, _doc, msg) => {
    if (msg.action !== 'claudeManualPrepare') throw Error('unexpected fixture message');
    return empty.prep(msg.intent.captureId, 'empty');
  });
  expect((await empty.run('start')).state).toBe('confirmed-empty');
  const partial = await openManualContext(seed.factory, seed.owner, 90);
  partial.write.mockResolvedValueOnce('verified').mockResolvedValueOnce('not-dispatched');
  expect(await partial.run('start')).toMatchObject({ state: 'partial', verifiedArtifacts: 1 });

  const attempts = await snapshot(seed.factory, [ATTEMPT_STORE], ATTEMPT_DB);
  const decisions = await snapshot(seed.factory, ['decisions'], DECISION_DATABASE);
  expectCounts(await observe(seed), {
    ...mixedSeed,
    candidates: 2,
    untouched: 2,
    charged: 3,
    confirmed: 1,
    confirmedEmpty: 1,
    partial: 1,
  });
  expect(await snapshot(seed.factory, [ATTEMPT_STORE], ATTEMPT_DB)).toEqual(attempts);
  expect(await snapshot(seed.factory, ['decisions'], DECISION_DATABASE)).toEqual(decisions);
});

it('keeps confirmations and reservations charged across destination drift and restores their classification', async () => {
  const t = await setup();
  expect((await t.run('start')).state).toBe('confirmed');
  const other = await openManualContext(t.factory, t.owner, 11);
  await reserve(other);
  const charged = { ...mixedSeed, untouched: 1, charged: 2 };
  const current = { ...charged, confirmed: 1, reserved: 1 };
  expectCounts(await observe(t), current, true);
  t.settings.vaultPath += '/elsewhere';
  expectCounts(await observe(t), { ...charged, destinationUnverified: 2 }, true);
  const readSettings = t.deps.settings;
  t.deps.settings = async () => {
    throw Error('private settings unavailable');
  };
  expectCounts(await observe(t), { ...charged, destinationUnverified: 2 }, true);
  t.deps.settings = readSettings;
  t.settings.vaultPath = ' Liska ';
  t.settings.obsidianUrl += '/';
  expectCounts(await observe(t), current, true);
});

it('an unavailable destination blocks new work even without a charge', async () => {
  const t = await setup();
  expectCounts(await observe(t), mixedSeed);
  t.settings.outputOptions.obsidian = false;
  expectCounts(await observe(t), mixedSeed, true);
});

it.each([
  ['unknown', 'uncertain'],
  ['scope-stopped', 'scopeStopped'],
] as const)(
  'owner %s is counted and fences untouched work only in its owner',
  async (state, count) => {
    const t = await setup();
    if (state === 'unknown') t.write.mockResolvedValueOnce('unknown');
    else t.send.mockResolvedValueOnce({ status: 'scope-stopped' });
    expect((await t.run('start')).state).toBe(state);
    expectCounts(await observe(t), { ...mixedSeed, untouched: 2, charged: 1, [count]: 1 }, true);
    const other = await setup(false, 10, t.factory, 1, 1);
    expectCounts(await observe(other), mixedSeed);
  }
);

it('an outstanding reservation in another owner fences new work without moving its charge', async () => {
  const t = await setup();
  const other = await setup(false, 10, t.factory, 1, 1);
  await reserve(other);
  expectCounts(await observe(other), { ...mixedSeed, untouched: 2, charged: 1, reserved: 1 }, true);
  expectCounts(await observe(t), mixedSeed, true);
});

it('never promotes an unresolved seed item with an additional candidate seal into two units of work', async () => {
  const t = await setup();
  await t.candidate();
  expectStopped(await observe(t), 'conflict');
  expect((await t.factory.databases()).map(x => x.name)).not.toContain(ATTEMPT_DB);
});

it('does not publish the first snapshot if a valid candidate arrives during observation', async () => {
  const t = await setup(true);
  const settings = vi.fn(t.deps.settings).mockImplementationOnce(async () => {
    await t.candidate();
    return t.deps.settings();
  });
  expectStopped(await observe(t, settings), 'changed');
  expectCounts(await observe(t), { seedTargets: 12, held: 12, candidates: 1, untouched: 1 });
});

it('a well-shaped decision with a tampered paused receipt never contributes counts', async () => {
  const t = await setup(true);
  const decision = await t.candidate();
  expectCounts(await observe(t), { seedTargets: 12, held: 12, candidates: 1, untouched: 1 });
  const tampered = JSON.parse(decision.canonical);
  tampered.pausedRecordSha256 = 'f'.repeat(64);
  await replaceRow(
    t,
    DECISION_DATABASE,
    'decisions',
    [...decision.key],
    new TextEncoder().encode(JSON.stringify(tampered))
  );
  expectStopped(await observe(t), 'conflict');
});

it.each(['selectedDigest', 'pausedDigest', 'observationDigest', 'candidateDigest'] as const)(
  'rebinds a structurally valid terminal attempt to the exact current %s',
  async field => {
    const t = await setup(true);
    await t.candidate();
    expect((await t.run('start')).state).toBe('confirmed');
    const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
    const attempt = (await inspectAttempt(t.factory, identity))!;
    const altered = { ...attempt, binding: { ...attempt.binding, [field]: 'f'.repeat(64) } };
    await replaceRow(
      t,
      ATTEMPT_DB,
      ATTEMPT_STORE,
      keyFor(attempt.binding),
      JSON.stringify(altered)
    );
    // The attempt codec alone accepts this: slot projection must reconstruct its input binding.
    expect(await inspectAttempt(t.factory, identity)).toEqual(altered);
    expectStopped(await observe(t), 'conflict');
  }
);

it.each([ACCOUNT_CATALOG_DATABASE, SLOT_OWNER_DATABASE, DECISION_DATABASE, ATTEMPT_DB])(
  'a failed read of present %s cannot be mistaken for an empty inventory',
  async unavailable => {
    const t = await setup(true);
    await t.candidate();
    expect((await t.run('start')).state).toBe('confirmed');
    const before = await t.factory.databases();
    const open = t.factory.open.bind(t.factory);
    vi.spyOn(t.factory, 'open').mockImplementation((name, version) => {
      if (name === unavailable) throw Error('synthetic private storage error');
      return open(name, version);
    });
    expectStopped(await observe(t), 'unavailable');
    expect(await t.factory.databases()).toEqual(before);
  }
);
