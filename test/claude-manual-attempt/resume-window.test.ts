// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { performance as nodeClock } from 'node:perf_hooks';
import { ATTEMPT_DB, ATTEMPT_STORE } from '../../src/claude-manual-attempt/database';
import { SLOT_OWNER_DATABASE, STORE } from '../../src/slot-execution-owner/database';
import { snapshot } from '../account-catalog-owner/fixture';
import { openManualContext, setup } from './fixture';

type Context = Awaited<ReturnType<typeof openManualContext>>;
const confirmed = {
  state: 'confirmed',
  charged: 1,
  verifiedArtifacts: 3,
  paused: true,
  accountComplete: false,
};
const attempts = async ({ factory }: Context) =>
  (await snapshot(factory, [ATTEMPT_STORE], ATTEMPT_DB))[ATTEMPT_STORE];

function expectDispatch(t: Context, kinds: string[]) {
  expect(
    t.send.mock.calls.flatMap(([, , m]) =>
      m.action === 'claudeManualPrepare' ? [m.intent.conversationId] : []
    )
  ).toEqual([t.id]);
  expect(
    t.write.mock.calls.map(([, intent, , artifact]) => [intent.conversationId, artifact.kind])
  ).toEqual(kinds.map(kind => [t.id, kind]));
  expect(t.h.fetch).not.toHaveBeenCalled();
}

function expectLocalOnly(t: Context) {
  expect(t.arm).not.toHaveBeenCalled();
  expect(t.send).not.toHaveBeenCalled();
  expect(t.write).not.toHaveBeenCalled();
  expect(t.h.fetch).not.toHaveBeenCalled();
}

async function reopen() {
  vi.resetModules(); // Fresh worker-local state; the caller will reuse only the persisted factory.
  return (await import('./fixture')).openManualContext;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('preserves sixteen confirmed manual attempts after restart; only a separate Start takes the seventeenth', async () => {
  // Nine held members precede 17 unresolved targets in one immutable owner and paused seed.
  const first = await setup(false, 9, undefined, 0, 0, undefined, 26);
  const { factory, owner } = first;
  const sources = () =>
    Promise.all([snapshot(factory), snapshot(factory, [STORE], SLOT_OWNER_DATABASE)]);
  const before = await sources();
  const completed = [];
  for (let index = 9; index < 25; index++) {
    const t = index === 9 ? first : await openManualContext(factory, owner, index);
    const receipt = await t.run('start');
    expect(receipt).toMatchObject(confirmed);
    expectDispatch(t, ['raw', 'manifest', 'canonical']);
    completed.push({ index, receipt });
  }
  const firstSixteen = await attempts(first);
  expect(firstSixteen).toHaveLength(16);

  const open = await reopen();
  for (const { index, receipt } of completed) {
    const t = await open(factory, owner, index);
    expect(await t.run('inspect')).toEqual(receipt);
    expect(await t.run('start')).toEqual(receipt);
    expectLocalOnly(t);
  }
  const last = await open(factory, owner, 25);
  vi.stubGlobal('performance', nodeClock);
  const { inspectSlotProgress } = await import('../../src/claude-manual-attempt/progress');
  const progress = () => inspectSlotProgress(owner.slotId, last.deps);
  expect(await progress()).toMatchObject({
    status: 'observed',
    seedTargets: 26,
    held: 9,
    untouched: 1,
    charged: 16,
    confirmed: 16,
    accountComplete: false,
    executionAuthorized: false,
  });
  expect(await last.run('inspect')).toMatchObject({
    state: 'eligible',
    charged: 0,
    verifiedArtifacts: 0,
  });
  expectLocalOnly(last);
  expect(await attempts(last)).toEqual(firstSixteen);

  expect(await last.run('start')).toMatchObject(confirmed);
  expectDispatch(last, ['raw', 'manifest', 'canonical']);
  expect(await progress()).toMatchObject({
    status: 'observed',
    seedTargets: 26,
    held: 9,
    untouched: 0,
    charged: 17,
    confirmed: 17,
    accountComplete: false,
    executionAuthorized: false,
  });
  const all = await attempts(last);
  expect(all).toHaveLength(17);
  expect(all).toEqual(expect.arrayContaining(firstSixteen));
  expect(await sources()).toEqual(before);
});

it('preserves an unknown attempt after a lost readback and fences the next target of that owner', async () => {
  const first = await setup(false, 9);
  const { factory, owner } = first;
  const eligible = await openManualContext(factory, owner, 10);
  expect(await eligible.run('inspect')).toMatchObject({ state: 'eligible', charged: 0 });
  expectLocalOnly(eligible);

  const t = await openManualContext(factory, owner, 9);
  // Raw readback confirmed; the writer cannot confirm the manifest readback.
  t.write.mockResolvedValueOnce('verified').mockResolvedValueOnce('unknown');
  const receipt = await t.run('start');
  expect(receipt).toMatchObject({ state: 'unknown', charged: 1, verifiedArtifacts: 1 });
  expectDispatch(t, ['raw', 'manifest']);
  const before = await attempts(t);
  expect(before).toHaveLength(1);

  const open = await reopen();
  const prior = await open(factory, owner, 9);
  expect(await prior.run('inspect')).toEqual(receipt);
  expect(await prior.run('start')).toEqual(receipt);
  expectLocalOnly(prior);

  const next = await open(factory, owner, 10);
  expect((await next.run('inspect')).state).toBe('stopped');
  expect((await next.run('start')).state).toBe('stopped');
  expectLocalOnly(next);
  expect(await attempts(next)).toEqual(before);
});
