// @vitest-environment node
import { performance as nodeClock } from 'node:perf_hooks';
import { afterEach, expect, it, vi } from 'vitest';
import { routeClaudeSlotProgress } from '../../src/background/claude-slot-progress-route';
import {
  CLAUDE_PROGRESS_ACTION,
  progressObserved,
  progressStopped,
  readProgressReceipt,
  type ProgressCounts,
} from '../../src/lib/claude-slot-progress-contract';
import * as storage from '../../src/lib/storage';
import { setup } from './fixture';

const counts: ProgressCounts = {
  seedTargets: 12,
  held: 12,
  candidates: 0,
  untouched: 0,
  charged: 0,
  confirmed: 0,
  confirmedEmpty: 0,
  reserved: 0,
  partial: 0,
  uncertain: 0,
  scopeStopped: 0,
  destinationUnverified: 0,
};
const sender = { id: 'synthetic', url: 'chrome-extension://synthetic/src/popup/index.html' };
const ask = (slotId: string) => ({ action: CLAUDE_PROGRESS_ACTION, slotId });

function request(
  raw: object,
  from: chrome.runtime.MessageSender = sender,
  active = new Set<number>()
) {
  return new Promise<unknown>(resolve => {
    const handled = routeClaudeSlotProgress(
      raw,
      Object.getOwnPropertyDescriptor(raw, 'action'),
      from,
      resolve,
      active
    );
    if (handled === undefined) resolve(undefined);
  });
}

async function fixture() {
  const t = await setup(true);
  vi.stubGlobal('performance', nodeClock);
  vi.stubGlobal('indexedDB', t.factory);
  vi.stubGlobal('chrome', {
    runtime: { id: sender.id, getURL: (path: string) => 'chrome-extension://synthetic/' + path },
  });
  const settings = vi.spyOn(storage, 'getSettingsOrThrow').mockResolvedValue(t.settings as never);
  return { t, settings, raw: ask(t.owner.slotId) };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('releases the inspection lock on timeout and never publishes a late result', async () => {
  const { raw, settings } = await fixture();
  const late = Promise.withResolvers<Awaited<ReturnType<typeof storage.getSettingsOrThrow>>>();
  const started = Promise.withResolvers<void>();
  const healthy = await settings();
  settings.mockImplementationOnce(() => {
    started.resolve();
    return late.promise;
  });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const pending = request(raw);
  await started.promise;
  await vi.advanceTimersByTimeAsync(15_000);
  expect(await pending).toEqual(progressStopped('unavailable'));
  vi.useRealTimers();
  expect(await request(raw)).toEqual(progressObserved(counts, false));
  late.resolve(healthy);
  await new Promise(resolve => setImmediate(resolve));
  expect(await pending).toEqual(progressStopped('unavailable'));
});

it('allows only one explicit popup slot, without caller evidence or operation tokens', async () => {
  const { t, raw, settings } = await fixture();
  const open = vi.spyOn(t.factory, 'open');
  for (const from of [
    { ...sender, id: 'other' },
    { ...sender, tab: { id: 17 } as chrome.tabs.Tab },
    { ...sender, url: sender.url + '?x' },
    { ...sender, frameId: 2 },
  ]) {
    expect(await request(raw, from)).toEqual(progressStopped('invalid-sender'));
  }
  const getter = vi.fn(() => raw.slotId);
  for (const malformed of [
    { ...raw, slotId: 'bad' },
    { ...raw, exportOperationId: 'x' },
    { ...raw, confirmed: 1 },
    Object.defineProperty({ ...raw }, 'slotId', { enumerable: true, get: getter }),
  ]) {
    expect(await request(malformed)).toEqual(progressStopped('invalid-request'));
  }
  expect(getter).not.toHaveBeenCalled();
  expect(await request(raw, sender, new Set([1]))).toEqual(progressStopped('busy'));
  expect(open).not.toHaveBeenCalled();
  expect(settings).not.toHaveBeenCalled();
  expect(await request(raw)).toEqual(progressObserved(counts, false));
  expect(t.arm).not.toHaveBeenCalled();
  expect(t.send).not.toHaveBeenCalled();
  expect(t.write).not.toHaveBeenCalled();
});

it('rejects concurrent inspections and discards a result if another action is now active', async () => {
  const { raw, settings } = await fixture();
  const active = new Set<number>();
  const first = request(raw, sender, active);
  expect(await request(raw)).toEqual(progressStopped('busy'));
  active.add(1);
  expect(await first).toEqual(progressStopped('busy'));
  active.clear();
  settings.mockRejectedValueOnce(Error('private'));
  expect(await request(raw)).toEqual(progressStopped('changed'));
  expect(await request(raw)).toEqual(progressObserved(counts, false));
});

it('only admits exact self-consistent bounded aggregate receipts, never authority or identities', () => {
  const full = progressObserved({ ...counts, candidates: 64, charged: 64, confirmed: 64 }, true);
  expect(readProgressReceipt(full)).toEqual(full);
  for (const malformed of [
    { ...full, newWorkBlocked: false },
    { ...full, confirmed: 63 },
    { ...full, held: 13 },
    { ...full, charged: 65, confirmed: 65, candidates: 65 },
    { ...full, seedTargets: 31, held: 31 },
    { ...full, confirmed: 62, reserved: 2 },
    { ...full, untouched: -0 },
    { ...full, charged: 0.5 },
    { ...full, slotId: 'private' },
    { ...full, paused: false },
    { ...full, executionAuthorized: true },
    { ...full, accountComplete: true },
    { ...full, status: 'unavailable' },
    { ...progressStopped('busy'), held: 0 },
    { ...progressObserved(counts, false), held: 11, untouched: 0, charged: 1, uncertain: 1 },
    { ...progressObserved(counts, false), held: 11, untouched: 0, charged: 1, scopeStopped: 1 },
    { ...progressObserved(counts, false), held: 11, untouched: 0, charged: 1, reserved: 1 },
  ])
    expect(readProgressReceipt(malformed)).toBeUndefined();
});
