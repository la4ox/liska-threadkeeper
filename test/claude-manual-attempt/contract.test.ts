// @vitest-environment node
import { afterEach, it, expect, vi } from 'vitest';
import { routeClaudeManual } from '../../src/background/claude-manual-route';
import {
  MANUAL_ACTION,
  manualReceipt,
  readManualReceipt,
  readManualRequest,
} from '../../src/lib/claude-manual-contract';
import { snapshotManualIntent } from '../../src/lib/claude-manual-private';
import { setup } from './fixture';
import { initial, intentFor } from '../../src/claude-manual-attempt/codec';
import { readManualSource } from '../../src/claude-manual-attempt/source';
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('public strict protocol accepts only the exact command-specific fields and bounded aggregate facts', async () => {
  const t = await setup(true),
    start = t.request('start'),
    inspect = t.request('inspect');
  for (const raw of [
    null,
    {},
    { ...start, action: 'other' },
    { ...inspect, command: 'batch' },
    { ...inspect, assertion: start.assertion },
    { ...start, assertion: undefined },
    { ...start, source: { ...start.source, url: start.source.url + '?x' } },
    { ...start, slotId: 'x' },
    { ...start, attemptId: 'not a caller capability' },
    Object.defineProperty({ ...inspect }, 'source', {
      get() {
        throw Error();
      },
    }),
  ])
    expect(readManualRequest(raw)).toBeUndefined();
  for (const v of [start, inspect, t.request('recover')]) expect(readManualRequest(v)).toEqual(v);
  const good = manualReceipt('confirmed', 1, 3);
  expect(readManualReceipt(good)).toEqual(good);
  for (const value of [
    null,
    { ...good, url: 'private' },
    { ...good, charged: 3 },
    { ...good, paused: false },
    { ...good, accountComplete: true },
    { ...good, verifiedArtifacts: NaN },
    { ...good, verifiedArtifacts: 4 },
    manualReceipt('destination-unverified', 0),
    manualReceipt('destination-unverified', 1, 1),
    manualReceipt('confirmed', 1, 1),
    manualReceipt('reserved', 1, 2),
    manualReceipt('confirmed-empty', 1, 3),
    manualReceipt('eligible', 1, 1),
    manualReceipt('partial', 0),
    manualReceipt('unknown', 0, 1),
  ])
    expect(readManualReceipt(value)).toBeUndefined();
  expect(readManualReceipt(manualReceipt('unknown', 0))).toEqual(manualReceipt('unknown', 0));
});
it('only the exact popup route replies, scope/authority never comes from caller and invalid messages are inert', async () => {
  const t = await setup(true),
    reply = vi.fn(),
    id = 'synthetic',
    origin = 'chrome-extension://' + id;
  const runtime = { id, getURL: (p: string) => origin + '/' + p };
  vi.stubGlobal('chrome', { runtime, ...t.h.browser });
  vi.stubGlobal('indexedDB', t.factory);
  const from = { id, url: runtime.getURL('src/popup/index.html'), origin };
  const action = { value: MANUAL_ACTION },
    request = t.request('inspect');
  expect(routeClaudeManual(request, {}, from, reply, t.deps)).toBeUndefined();
  expect(routeClaudeManual(request, action, { ...from, frameId: 1 }, reply, t.deps)).toBe(false);
  expect(routeClaudeManual({ ...request, scopeKey: 'private' }, action, from, reply, t.deps)).toBe(
    false
  );
  expect(routeClaudeManual(request, action, from, reply, t.deps)).toBe(true);
  await vi.waitFor(() => expect(reply).toHaveBeenCalledTimes(3));
  expect(reply.mock.calls.map(([v]) => v.state)).toEqual(['stopped', 'stopped', 'none']);
});
it('private intent is detached, exact, destination-limited and cannot bind noncanonical IDs', async () => {
  const t = await setup(),
    b = (await readManualSource(t.factory, t.owner.slotId, t.id)).binding!;
  const intent = intentFor(initial(b, '1'.repeat(64)));
  expect(snapshotManualIntent(intent)).toEqual(intent);
  const detached = snapshotManualIntent(intent);
  expect(Object.isFrozen(detached)).toBe(true);
  expect(Object.isFrozen(detached.requiredDestinations)).toBe(true);
  for (const v of [
    undefined,
    { ...intent, captureId: 'capture-claude-unstable' },
    { ...intent, operationId: 'x' },
    { ...intent, attemptId: 'x' },
    { ...intent, provider: 'chatgpt' },
    { ...intent, conversationId: 'x' },
    { ...intent, conversationKey: 'legacy-key' },
    { ...intent, catalogSha256: 'hash' },
    { ...intent, requiredDestinations: ['file'] },
    { ...intent, requiredDestinations: ['obsidian', 'obsidian'] },
    { ...intent, requiredDestinations: Object.assign(['obsidian'], { extra: true }) },
    { ...intent, extra: true },
  ])
    expect(() => snapshotManualIntent(v)).toThrow();
});
