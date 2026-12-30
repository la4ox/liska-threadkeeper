// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { setup } from './fixture';
import { ATTEMPT_DB } from '../../src/claude-manual-attempt/database';
import { readManualSource } from '../../src/claude-manual-attempt/source';
import { inspectAttempt } from '../../src/claude-manual-attempt/storage';
import { readManualReceipt } from '../../src/lib/claude-manual-contract';
import { openRaw, snapshot, terminal } from '../account-catalog-owner/fixture';
import { DECISION_DATABASE } from '../../src/claude-candidate-decision/storage';
import { SLOT_OWNER_DATABASE, STORE } from '../../src/slot-execution-owner/database';
import { runManualBaseline } from '../../src/background/claude-manual-run';
import { deferred } from '../background/claude-list-fixture';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it.each(['confirmed', 'unknown', 'reserved', 'untouched'] as const)(
  'source DB outage preserves independent existing-only facts: %s',
  async shape => {
    const t = await setup();
    if (shape === 'unknown') t.write.mockResolvedValueOnce('unknown');
    if (shape === 'reserved') {
      t.h.deps.permitted
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
    }
    if (shape !== 'untouched') expect((await t.run('start')).state).toBe(shape);
    const opened = await t.factory.databases(),
      sent = t.send.mock.calls.length,
      writes = t.write.mock.calls.length;
    const orig = t.factory.open.bind(t.factory);
    vi.spyOn(t.factory, 'open').mockImplementation((name, v) => {
      if (name === SLOT_OWNER_DATABASE) throw Error('source offline');
      return orig(name, v);
    });
    for (const cmd of ['inspect', 'recover', 'start'] as const) {
      const r = await t.run(cmd);
      expect(r).toMatchObject({
        state: shape === 'untouched' ? 'stopped' : 'unknown',
        charged: shape === 'untouched' ? 0 : 1,
        verifiedArtifacts: shape === 'confirmed' ? 3 : 0,
      });
    }
    expect(t.send).toHaveBeenCalledTimes(sent);
    expect(t.write).toHaveBeenCalledTimes(writes);
    expect(await t.factory.databases()).toEqual(opened);
  }
);
it.each(['no-sender', 'hidden', 'replaced', 'lost-arm'] as const)(
  'pinned Arm %s never creates a charge or dispatches detail',
  async why => {
    const t = await setup();
    t.arm.mockImplementationOnce(async () => {
      if (why === 'lost-arm') throw Error('port lost');
      if (why === 'replaced') {
        t.h.replaceDoc();
        return { armed: true };
      }
      return (why === 'hidden' ? { armed: false } : undefined) as never;
    });
    expect((await t.run('start')).state).toBe('stopped');
    expect(t.arm).toHaveBeenCalledOnce();
    expect(t.disarm).toHaveBeenCalledOnce();
    expect(t.send).not.toHaveBeenCalled();
    expect(t.write).not.toHaveBeenCalled();
    expect((await t.factory.databases()).map(v => v.name)).not.toContain(ATTEMPT_DB);
  }
);
it.each([
  'documentLifecycle',
  'origin',
  'url',
  'documentId',
  'lost-echo',
  'popup-closed',
  'popup-after-echo',
] as const)(
  'pre-CAS reverse compatibility %s creates no charge, even with a forged affirmative arm',
  async cut => {
    const t = await setup(),
      send = t.deps.send;
    if (cut === 'popup-closed') t.deps.popupActive = async () => false;
    if (cut === 'popup-after-echo')
      t.deps.popupActive = vi.fn().mockResolvedValueOnce(true).mockResolvedValue(false);
    t.deps.send = async (tab, doc, m) => {
      if (m.action !== 'claudeManualArm') return send(tab, doc, m);
      const sender = { ...t.sender };
      if (cut === 'documentLifecycle' || cut === 'origin' || cut === 'url') delete sender[cut];
      if (cut === 'documentId') sender.documentId = 'other-document';
      if (cut !== 'lost-echo')
        await t.transport.echo({ action: 'claudeManualArmEcho', generation: m.generation }, sender);
      return { armed: true };
    };
    expect(await t.run('start')).toMatchObject({ state: 'stopped', charged: 0 });
    expect(t.disarm).toHaveBeenCalledOnce();
    expect(t.send).not.toHaveBeenCalled();
    expect(t.write).not.toHaveBeenCalled();
    expect((await t.factory.databases()).map(d => d.name)).not.toContain(ATTEMPT_DB);
  }
);
it('delayed delivery/import after tab switch cannot redeem the JIT grant or call provider', async () => {
  const t = await setup(),
    entered = deferred<void>(),
    resume = deferred<void>();
  const send = t.deps.send;
  t.deps.send = async (tab, doc, msg) => {
    if (msg.action === 'claudeManualPrepare') {
      entered.resolve();
      await resume.promise;
    }
    return send(tab, doc, msg);
  };
  const job = t.run('start');
  await entered.promise;
  t.h.browser.tabs.onActivated.emit({ tabId: 88, windowId: t.h.tab.windowId });
  resume.resolve();
  expect((await job).state).toBe('unknown');
  await vi.waitFor(() => expect(t.deps.operations.size).toBe(0));
  expect(t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualPrepare')).toHaveLength(0);
  expect(t.write).not.toHaveBeenCalled();
});
it('two compatible arms racing CAS are separately retired; exactly one charged capture runs', async () => {
  const t = await setup(),
    arrived = deferred<void>();
  let n = 0;
  t.arm.mockImplementation(async () => {
    if (++n === 2) arrived.resolve();
    await arrived.promise;
    return { armed: true };
  });
  const r = await Promise.all([
    t.run('start'),
    runManualBaseline(t.request('start'), { ...t.deps, operations: new Set() }),
  ]);
  expect(r.filter(v => v.state === 'confirmed')).toHaveLength(1);
  expect(t.arm).toHaveBeenCalledTimes(2);
  expect(t.disarm).toHaveBeenCalledTimes(2);
  expect(t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualPrepare')).toHaveLength(1);
  expect(t.write).toHaveBeenCalledTimes(3);
});
it.each(['slot', 'scope', 'collection'] as const)(
  'physically promoting one recorded observation into another %s fails closed',
  async field => {
    const t = await setup(true),
      decision = await t.candidate();
    const other = await setup(
      true,
      10,
      undefined,
      field === 'slot' ? 2 : 0,
      field === 'scope' ? 7 : 0,
      field === 'collection' ? 'claude-account-collection/1:' + 'd'.repeat(32) : undefined
    );
    const src = await readManualSource(other.factory, other.owner.slotId, other.id);
    const { slotId, scopeKey, collectionId, seedDigest } = src.identity;
    const db = await openRaw(
      other.factory,
      1,
      d => d.createObjectStore('decisions'),
      DECISION_DATABASE
    );
    const store = 'decisions';
    const copy = [...decision.key];
    copy[1] = slotId;
    copy[2] = scopeKey;
    copy[3] = collectionId;
    copy[4] = seedDigest;
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).add(new TextEncoder().encode(decision.canonical), copy);
    await terminal(tx);
    db.close();
    expect((await other.run('start')).state).toBe('stopped');
    expect(other.send).not.toHaveBeenCalled();
    expect(other.write).not.toHaveBeenCalled();
    const healthy = await readManualSource(t.factory, t.owner.slotId, t.id);
    expect(healthy.binding?.candidateDigest).toBe(decision.digest);
  }
);

it('twelve manual holds and no candidate leave every source byte unchanged and create no database', async () => {
  const t = await setup(true);
  const before = await snapshot(t.factory, [STORE], SLOT_OWNER_DATABASE);
  for (const command of ['inspect', 'start', 'recover'] as const)
    expect((await t.run(command)).state).toBe('none');
  expect(await snapshot(t.factory, [STORE], SLOT_OWNER_DATABASE)).toEqual(before);
  expect(await t.factory.databases()).toHaveLength(2);
  expect(t.send).not.toHaveBeenCalled();
  expect(t.write).not.toHaveBeenCalled();
  expect(t.h.fetch).not.toHaveBeenCalled();
});
it.each(['unresolved', 'held-candidate', 'new-candidate'] as const)(
  'one explicit %s, exact intent and raw-first verified bytes survive reopen',
  async basis => {
    const t = await setup(basis !== 'unresolved', basis === 'new-candidate' ? 90 : 10);
    if (basis !== 'unresolved') await t.candidate();
    const inputs = await snapshot(t.factory, [STORE], SLOT_OWNER_DATABASE);
    const before = await t.factory.databases();
    expect((await t.run('inspect')).state).toBe('eligible');
    expect(await t.factory.databases()).toEqual(before);
    const outcome = await t.run('start');
    expect(outcome).toEqual({
      schema: 'liska-claude-manual-progress/1',
      state: 'confirmed',
      paused: true,
      charged: 1,
      verifiedArtifacts: 3,
      accountComplete: false,
    });
    expect(readManualReceipt(outcome)).toEqual(outcome);
    expect(t.send.mock.calls.map(([, doc, m]) => [doc, m.action])).toEqual(
      ['Prepare', 'Take', 'Take', 'Take', 'Release'].map(x => [
        'synthetic_doc_1',
        'claudeManual' + x,
      ])
    );
    expect(t.write.mock.calls.map(([, i, , d]) => [i.requiredDestinations, d.kind])).toEqual(
      ['raw', 'manifest', 'canonical'].map(k => [['obsidian'], k])
    );
    const initial = t.send.mock.calls[0][2];
    if (initial.action !== 'claudeManualPrepare') throw Error();
    expect(
      t.write.mock.calls.every(([, i]) => JSON.stringify(i) === JSON.stringify(initial.intent))
    ).toBe(true);
    for (const command of ['inspect', 'recover', 'start'] as const)
      expect(await t.run(command)).toEqual(outcome);
    expect(t.send).toHaveBeenCalledTimes(5);
    expect(await snapshot(t.factory, [STORE], SLOT_OWNER_DATABASE)).toEqual(inputs);
  }
);
it('permission lost after reservation leaves paused same-ID work, and only another explicit click can claim it', async () => {
  const t = await setup();
  t.h.deps.permitted
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(false);
  const r = await t.run('start');
  expect(r.state).toBe('reserved');
  expect(t.send).not.toHaveBeenCalled();
  const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
  const a = await inspectAttempt(t.factory, identity);
  expect(await t.run('inspect')).toEqual(r);
  expect((await t.run('start')).state).toBe('confirmed');
  expect(t.send.mock.calls[0][2]).toMatchObject({
    intent: { operationId: a!.operationId, attemptId: a!.attemptId, captureId: a!.captureId },
  });
});
it.each(['arm', 'destination', 'permission', 'source', 'missing-at-cas'] as const)(
  'resume rejected by %s preserves the observed charge without ownership or a second reservation',
  async cut => {
    const t = await setup();
    for (let i = 0; i < 4; i++) t.h.deps.permitted.mockResolvedValueOnce(true);
    t.h.deps.permitted.mockResolvedValueOnce(false);
    const receipt = await t.run('start');
    expect(receipt).toMatchObject({ state: 'reserved', charged: 1, verifiedArtifacts: 0 });
    const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
    const before = await inspectAttempt(t.factory, identity);
    expect(before).toMatchObject({ phase: 'reserved', revision: 0, charge: 1 });
    expect(await t.run('inspect')).toEqual(receipt);
    const add = vi.spyOn(IDBObjectStore.prototype, 'add');
    const put = vi.spyOn(IDBObjectStore.prototype, 'put');
    const separate = new IDBFactory(),
      open = t.factory.open.bind(t.factory);
    const healthySettings = t.deps.settings;
    if (cut === 'arm') t.arm.mockResolvedValueOnce({ armed: false });
    if (cut === 'permission') t.h.deps.permitted.mockResolvedValueOnce(false);
    if (cut === 'destination') t.settings.outputOptions.obsidian = false;
    if (cut === 'source' || cut === 'missing-at-cas') {
      t.deps.settings = async () => {
        vi.spyOn(t.factory, 'open').mockImplementation((name, v) => {
          if (cut === 'source' && name === SLOT_OWNER_DATABASE) throw Error('unavailable');
          if (cut === 'missing-at-cas' && name === ATTEMPT_DB) return separate.open(name, v);
          return open(name, v);
        });
        return t.settings as never;
      };
    }
    const stopped = await t.run('start');
    expect(stopped).toMatchObject({
      state: cut === 'missing-at-cas' ? 'unknown' : 'stopped',
      charged: 1,
      verifiedArtifacts: 0,
    });
    expect(readManualReceipt(stopped)).toEqual(stopped);
    expect(add).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(t.send).not.toHaveBeenCalled();
    expect(t.write).not.toHaveBeenCalled();
    expect(await separate.databases()).toEqual([]);
    vi.restoreAllMocks();
    t.deps.settings = healthySettings;
    if (cut === 'destination') {
      expect((await t.run('inspect')).state).toBe('destination-unverified');
      t.settings.outputOptions.obsidian = true;
    }
    expect(await t.run('inspect')).toEqual(receipt);
    expect(await inspectAttempt(t.factory, identity)).toEqual(before);
  }
);
it.each(['folder', 'origin', 'disabled', 'unreadable'] as const)(
  'does not present a confirmed snapshot as current after a destination change: %s',
  async drift => {
    const t = await setup();
    const confirmed = await t.run('start');
    expect(confirmed.state).toBe('confirmed');
    const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
    const original = await inspectAttempt(t.factory, identity);
    const priorSettings = t.deps.settings;
    const changed = {
      ...t.settings,
      vaultPath: drift === 'folder' ? 'Other' : t.settings.vaultPath,
      obsidianUrl: drift === 'origin' ? 'http://127.0.0.1:27124' : t.settings.obsidianUrl,
      outputOptions: { obsidian: drift !== 'disabled' },
    };
    t.deps.settings = async () => {
      if (drift === 'unreadable') throw new Error('private settings unavailable');
      return changed as never;
    };
    t.arm.mockClear();
    t.send.mockClear();
    t.write.mockClear();
    for (const command of ['inspect', 'recover', 'start'] as const) {
      const current = await t.run(command);
      expect(current).toMatchObject({
        state: 'destination-unverified',
        charged: 1,
        verifiedArtifacts: 3,
      });
      expect(readManualReceipt(current)).toEqual(current);
    }
    t.deps.settings = priorSettings;
    expect(await t.run('inspect')).toEqual(confirmed);
    expect(await inspectAttempt(t.factory, identity)).toEqual(original);
    expect(t.arm).not.toHaveBeenCalled();
    expect(t.send).not.toHaveBeenCalled();
    expect(t.write).not.toHaveBeenCalled();
  }
);

it('a changed destination cannot offer or arm a reserved attempt, even before CAS', async () => {
  const t = await setup();
  for (let i = 0; i < 4; i++) t.h.deps.permitted.mockResolvedValueOnce(true);
  t.h.deps.permitted.mockResolvedValueOnce(false);
  const reserved = await t.run('start');
  expect(reserved.state).toBe('reserved');
  const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
  const before = await inspectAttempt(t.factory, identity);
  const original = t.settings.vaultPath;
  t.settings.vaultPath = 'Changed folder';
  t.arm.mockClear();
  for (const command of ['inspect', 'recover', 'start'] as const)
    expect(await t.run(command)).toMatchObject({
      state: 'destination-unverified',
      charged: 1,
      verifiedArtifacts: 0,
    });
  expect(t.arm).not.toHaveBeenCalled();
  expect(t.send).not.toHaveBeenCalled();
  expect(t.write).not.toHaveBeenCalled();
  expect(await inspectAttempt(t.factory, identity)).toEqual(before);
  t.settings.vaultPath = original;
  expect(await t.run('inspect')).toEqual(reserved);
  expect((await t.run('start')).state).toBe('confirmed');
  expect(t.send.mock.calls[0][2]).toMatchObject({
    intent: {
      operationId: before!.operationId,
      attemptId: before!.attemptId,
      captureId: before!.captureId,
    },
  });
});

it('source drift after a capture cannot be used to publish a fresh confirmed or dispatchable result', async () => {
  const t = await setup();
  expect((await t.run('start')).state).toBe('confirmed');
  await t.candidate();
  expect((await t.run('inspect')).state).toBe('unknown');
  expect((await t.run('start')).state).toBe('unknown');
  expect(t.write).toHaveBeenCalledTimes(3);
});
it('two contexts race a single explicit target; only one detail handoff is issued', async () => {
  const t = await setup(),
    { runManualBaseline } = await import('../../src/background/claude-manual-run');
  const outcomes = await Promise.all([
    t.run('start'),
    runManualBaseline(t.request('start'), { ...t.deps, operations: new Set() }),
  ]);
  expect(outcomes.some(v => v.state === 'confirmed')).toBe(true);
  expect(t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualPrepare')).toHaveLength(1);
  expect(t.write).toHaveBeenCalledTimes(3);
});
it.each(['ambiguous', 'corrupt'] as const)(
  '%s candidate never dispatches, creates or repairs an attempt',
  async shape => {
    const t = await setup(shape === 'corrupt');
    const seal = await t.candidate();
    if (shape === 'corrupt') {
      const db = await openRaw(t.factory, 1, undefined, DECISION_DATABASE);
      const tx = db.transaction('decisions', 'readwrite');
      tx.objectStore('decisions').put(new Uint8Array([123, 125]), [...seal.key]);
      await terminal(tx);
      db.close();
    }
    expect((await t.run('start')).state).toBe('stopped');
    expect(t.send).not.toHaveBeenCalled();
    expect((await t.factory.databases()).map(x => x.name)).not.toContain(ATTEMPT_DB);
  }
);
it.each([
  'inactive',
  'navigate',
  'replace',
  'permission',
  'sink-disabled',
  'missing-key',
  'wrong-target',
  'host-revoked',
] as const)('%s before dispatch has zero provider/sink effects', async why => {
  const t = await setup();
  if (why === 'inactive') Object.assign(t.h.tab, { active: false });
  if (why === 'navigate') t.h.tab.url += '/';
  if (why === 'replace')
    t.deps.settings = async () => {
      t.h.replaceDoc();
      return t.settings as never;
    };
  if (why === 'permission') t.h.deps.permitted.mockResolvedValue(false);
  if (why === 'sink-disabled') t.settings.outputOptions.obsidian = false;
  if (why === 'missing-key') t.settings.obsidianApiKey = '';
  if (why === 'wrong-target') t.source.url = 'https://claude.ai/chat/' + t.id.replace(/a$/u, '0');
  if (why === 'host-revoked') t.deps.hosts = async destination => !destination;
  const r = await t.run('start');
  expect(['none', 'stopped']).toContain(r.state);
  expect(t.write).not.toHaveBeenCalled();
  expect(t.send).not.toHaveBeenCalled();
});
it.each([
  'scope-stopped',
  'unavailable',
  'lost',
  'bad-hash',
  'bad-shape',
  'source-after-detail',
] as const)('%s after request fences permanently with one charge and zero sink', async why => {
  const t = await setup();
  t.send.mockImplementationOnce(async (_t, _d, m) => {
    if (m.action !== 'claudeManualPrepare' || why === 'lost') throw Error('private');
    if (why === 'bad-hash')
      return { ...t.prep(m.intent.captureId), legacyRoutingDigest: '0'.repeat(64) };
    if (why === 'bad-shape') return { ...t.prep(m.intent.captureId), artifacts: [] };
    if (why === 'source-after-detail') {
      await t.candidate();
      return t.prep(m.intent.captureId);
    }
    return { status: why };
  });
  const r = await t.run('start');
  expect(r.state).toBe(why === 'scope-stopped' ? 'scope-stopped' : 'unknown');
  expect(await t.run('start')).toEqual(r);
  expect(t.write).not.toHaveBeenCalled();
  expect(t.send).toHaveBeenCalledTimes(why === 'source-after-detail' ? 3 : 2);
});
it.each([
  'empty',
  'canonical-failure',
  'assets',
  'writer-before-effect',
  'receipt-loss',
  'destination-unknown',
  'take-loss',
] as const)('%s preserves prefix of independently verified receipts', async why => {
  const t = await setup();
  t.send.mockImplementationOnce(async (_t, _d, m) => {
    if (m.action !== 'claudeManualPrepare') throw Error();
    const p = t.prep(
      m.intent.captureId,
      why === 'empty'
        ? 'empty'
        : ['canonical-failure', 'assets'].includes(why)
          ? 'partial'
          : 'nonempty'
    );
    if (why === 'canonical-failure') p.artifacts.pop();
    return p;
  });
  if (why === 'writer-before-effect') t.write.mockResolvedValueOnce('not-dispatched');
  if (why === 'destination-unknown')
    t.write.mockResolvedValueOnce('verified').mockResolvedValueOnce('unknown');
  if (why === 'receipt-loss')
    t.write.mockResolvedValueOnce('verified').mockRejectedValueOnce(Error('private'));
  if (why === 'take-loss') t.send.mockResolvedValueOnce({ artifact: null });
  const r = await t.run('start');
  const state = {
    empty: 'confirmed-empty',
    'canonical-failure': 'partial',
    assets: 'partial',
    'writer-before-effect': 'partial',
    'receipt-loss': 'unknown',
    'destination-unknown': 'unknown',
    'take-loss': 'unknown',
  }[why];
  const count = {
    empty: 2,
    'canonical-failure': 2,
    assets: 3,
    'writer-before-effect': 0,
    'receipt-loss': 1,
    'destination-unknown': 1,
    'take-loss': 0,
  }[why];
  expect(r).toMatchObject({ state, charged: 1, verifiedArtifacts: count });
  expect(await t.run('start')).toEqual(r);
  expect(t.send.mock.calls.filter(([, , v]) => v.action === 'claudeManualPrepare')).toHaveLength(1);
});
it('focus change after an external write was sent latches unknown; a late reply is not consumed or replayed', async () => {
  const t = await setup(),
    pending = deferred<'verified'>(),
    started = deferred<void>();
  t.write.mockImplementationOnce(async () => {
    started.resolve();
    return pending.promise;
  });
  const outcome = t.run('start');
  await started.promise;
  expect((await t.run('inspect')).state).toBe('in-flight');
  expect((await t.run('recover')).state).toBe('in-flight');
  t.h.browser.windows.onFocusChanged.emit(-1);
  expect(await outcome).toMatchObject({ state: 'unknown', charged: 1, verifiedArtifacts: 0 });
  expect(t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualRelease')).toHaveLength(0);
  pending.resolve('verified');
  await vi.waitFor(() => expect(t.deps.operations.size).toBe(0));
  expect(t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualRelease')).toHaveLength(1);
  const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
  expect(await inspectAttempt(t.factory, identity)).toMatchObject({
    phase: 'unknown',
    readbacks: [],
  });
  expect((await t.run('start')).state).toBe('unknown');
  expect(t.write).toHaveBeenCalledTimes(1);
});
