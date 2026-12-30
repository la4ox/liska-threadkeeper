import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackupCenter, type BackupView } from '../../src/backup-center/controller';
import { monitorBackupLifetime } from '../../src/backup-center/lifetime';
import { setupBackupCenterLauncher } from '../../src/popup/backup-center-launcher';
import {
  BACKUP_CAPSULE_SCHEMA,
  BACKUP_FORGET,
  BACKUP_INSPECT,
  BACKUP_LIST,
  BACKUP_OBSERVE,
  BACKUP_REOPEN_REQUIRED,
  BACKUP_RETAIN,
  snapshotBackupCapsule,
  type BackupRequest,
} from '../../src/lib/backup-center-contract';
import { BACKUP_CENTER_PATH, readBackupLaunch } from '../../src/lib/backup-center-launch';
import {
  SCOPE_BINDING_ACK,
  SCOPE_BINDING_HANDLE_MS,
  scopeBindingResult,
} from '../../src/lib/chatgpt-local-scope-binding-contract';
import {
  SLOT_PREFIX,
  localSlot,
  localSlotInventory,
} from '../../src/lib/chatgpt-local-slot-contract';

const trusted = { isTrusted: true };
const synthetic = { isTrusted: false };
const source = { tabId: 7, windowId: 2 };
const page = { tabId: 11, documentId: 'private-document' };
const target = { slotId: SLOT_PREFIX + 'a'.repeat(32), expectedRevision: 7 };
const second = localSlot(SLOT_PREFIX + 'b'.repeat(32), 'Other', 2);
const row = localSlot(target.slotId, '<b>Fixture</b>', target.expectedRevision);
const now = 100_000;
const canonical = 'chrome-extension://extension/' + BACKUP_CENTER_PATH;
const capsule = {
  schema: BACKUP_CAPSULE_SCHEMA,
  nonce: '33333333-3333-3333-3333-333333333333',
  runId: '11111111-1111-1111-1111-111111111111',
  finishedAt: now,
  expiresAt: now + SCOPE_BINDING_HANDLE_MS,
  page,
  source,
  target,
  acknowledgement: SCOPE_BINDING_ACK,
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => {
    resolve = done;
  });
  return { promise, resolve };
}

async function harness(override?: (request: BackupRequest) => unknown) {
  const views: BackupView[] = [];
  const send = vi.fn(async (request: BackupRequest) => {
    const result = override?.(request);
    if (result !== undefined) return result;
    switch (request.action) {
      case BACKUP_LIST:
        return localSlotInventory('listed', [row, second]);
      case BACKUP_INSPECT:
        return scopeBindingResult('absent');
      case BACKUP_OBSERVE:
        return { code: 'prepared', capsule: structuredClone(capsule) };
      case BACKUP_RETAIN:
        return scopeBindingResult('retained');
      case BACKUP_FORGET:
        return scopeBindingResult('forgotten');
    }
  });
  const controller = new BackupCenter(source, send, view => views.push(view), page.tabId);
  await controller.start();
  return {
    controller,
    send,
    views,
    view: () => views.at(-1)!,
    async inspect() {
      controller.select(trusted, 0);
      await controller.inspect(trusted);
    },
    async prepare() {
      await this.inspect();
      controller.acknowledge(trusted, true);
      await controller.observe(trusted);
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Backup Center page custody', () => {
  it.each([
    ['invalid-sender', 'launchRejected'],
    ['invalid-message', 'sourceRequired'],
    ['result-invalid', 'workerUnavailable'],
    ['unavailable', 'inventoryUnavailable'],
    ['corrupt', 'inventoryUnavailable'],
  ] as const)('reports %s at startup without exposing or selecting slots', async (code, status) => {
    const h = await harness(() => localSlotInventory(code));
    expect(h.view()).toMatchObject({ status, labels: [], canSelect: false, canObserve: false });
    expect(h.send).toHaveBeenCalledTimes(1);
  });

  it('requires distinct trusted gestures and an inspected absent slot', async () => {
    const h = await harness();
    const c = h.controller;
    c.select(synthetic, 0);
    await c.inspect(trusted);
    c.select(trusted, 0);
    await c.inspect(synthetic);
    c.acknowledge(trusted, true);
    await c.observe(trusted);
    expect(h.send.mock.calls.map(([r]) => r.action)).toEqual([BACKUP_LIST]);
    await c.inspect(trusted);
    expect(h.view()).toMatchObject({
      canAcknowledge: true,
      acknowledged: false,
      canObserve: false,
    });
    c.acknowledge(synthetic, true);
    await c.observe(trusted);
    c.acknowledge(trusted, true);
    await c.observe(synthetic);
    expect(h.send).toHaveBeenCalledTimes(2);
    await c.observe(trusted);
    expect(h.view()).toMatchObject({ status: 'prepared', canRetain: true });
    await c.retain(synthetic);
    await Promise.all([c.retain(trusted), c.retain(trusted)]);
    expect(h.view()).toMatchObject({ status: 'retained', canRetain: false, acknowledged: false });
    expect(h.send.mock.calls.map(([r]) => r.action)).toEqual([
      BACKUP_LIST,
      BACKUP_INSPECT,
      BACKUP_OBSERVE,
      BACKUP_RETAIN,
    ]);
    const request = h.send.mock.lastCall?.[0];
    expect(request).toMatchObject({ capsule, action: BACKUP_RETAIN });
    expect(request?.action === BACKUP_RETAIN && Object.isFrozen(request.capsule.target)).toBe(true);
    expect(JSON.stringify(h.views)).not.toContain(capsule.nonce);
    expect(JSON.stringify(h.views)).not.toContain(page.documentId);
    expect(JSON.stringify(h.views)).not.toContain(target.slotId);
  });

  it.each(['slot', 'ack', 'source', 'expiry'] as const)(
    'clears custody on %s change',
    async reason => {
      const h = await harness();
      await h.prepare();
      expect(h.view().canRetain).toBe(true);
      if (reason === 'slot') h.controller.select(trusted, 1);
      if (reason === 'ack') h.controller.acknowledge(trusted, false);
      if (reason === 'source') h.controller.invalidateSource();
      if (reason === 'expiry') await vi.advanceTimersByTimeAsync(SCOPE_BINDING_HANDLE_MS);
      await h.controller.retain(trusted);
      expect(h.view().canRetain).toBe(false);
      expect(h.send).toHaveBeenCalledTimes(3);
    }
  );

  it('blocks fresh consent after expiry on a detached page, but keeps explicit readback', async () => {
    let inspectReply: unknown;
    const h = await harness(request =>
      request.action === BACKUP_INSPECT ? inspectReply : undefined
    );
    const c = h.controller;
    await h.prepare();
    expect(h.view()).toMatchObject({ status: 'prepared', canRetain: true });
    await vi.advanceTimersByTimeAsync(SCOPE_BINDING_HANDLE_MS);
    expect(h.view()).toMatchObject({ status: 'expired', canInspect: true, canRetain: false });
    expect(h.send).toHaveBeenCalledTimes(3);

    inspectReply = BACKUP_REOPEN_REQUIRED;
    await c.inspect(trusted);
    expect(h.view()).toMatchObject({
      status: 'absentReopen',
      canInspect: true,
      canAcknowledge: false,
      acknowledged: false,
      canObserve: false,
      canRetain: false,
    });
    c.acknowledge(trusted, true);
    await c.observe(trusted);
    await c.retain(trusted);
    expect(h.send.mock.calls.map(([r]) => r.action)).toEqual([
      BACKUP_LIST,
      BACKUP_INSPECT,
      BACKUP_OBSERVE,
      BACKUP_INSPECT,
    ]);

    inspectReply = scopeBindingResult('present');
    await c.inspect(trusted);
    expect(h.view()).toMatchObject({ status: 'present', canForget: true, canObserve: false });
  });

  it('clears consent and calls for reopening when Observe loses the opener after Inspect', async () => {
    const h = await harness(request =>
      request.action === BACKUP_OBSERVE ? BACKUP_REOPEN_REQUIRED : undefined
    );
    await h.prepare();
    const c = h.controller;
    expect(h.view()).toMatchObject({
      status: 'reopenRequired',
      canInspect: true,
      canAcknowledge: false,
      acknowledged: false,
      canObserve: false,
      canRetain: false,
    });
    c.acknowledge(trusted, true);
    await c.observe(trusted);
    await c.retain(trusted);
    expect(h.send).toHaveBeenCalledTimes(3);
    await c.inspect(trusted);
    expect(h.send).toHaveBeenLastCalledWith({ action: BACKUP_INSPECT, source, target });
  });

  it.each([{ code: BACKUP_REOPEN_REQUIRED }, BACKUP_REOPEN_REQUIRED + ' '])(
    'treats a malformed reopen reply (%#) as an ordinary failure',
    async reply => {
      let failedInspect = false;
      const h = await harness(request =>
        request.action === BACKUP_OBSERVE || (request.action === BACKUP_INSPECT && failedInspect)
          ? reply
          : undefined
      );
      await h.prepare();
      expect(h.view()).toMatchObject({ status: 'observationFailed', canRetain: false });
      failedInspect = true;
      await h.controller.inspect(trusted);
      expect(h.view()).toMatchObject({ status: 'readUnavailable', canAcknowledge: false });
    }
  );

  it('invalidates an in-flight reply on selection change and never recovers a delivery timeout', async () => {
    const delivery = deferred<unknown>();
    const h = await harness(request =>
      request.action === BACKUP_OBSERVE ? delivery.promise : undefined
    );
    await h.inspect();
    h.controller.acknowledge(trusted, true);
    const request = h.controller.observe(trusted);
    h.controller.select(trusted, 1);
    await vi.advanceTimersByTimeAsync(29_000);
    await request;
    delivery.resolve({ code: 'prepared', capsule });
    await h.controller.retain(trusted);
    expect(h.view()).toMatchObject({ selected: 1, status: 'inspect', canRetain: false });
    expect(h.send).toHaveBeenCalledTimes(3);
  });

  it('uses explicit Inspect readback when the Retain outcome is unknown', async () => {
    let present = false;
    const h = await harness(request => {
      if (request.action === BACKUP_RETAIN) {
        present = true;
        throw new Error('reply was lost');
      }
      if (request.action === BACKUP_INSPECT && present) return scopeBindingResult('present');
    });
    await h.prepare();
    await h.controller.retain(trusted);
    expect(h.view()).toMatchObject({
      status: 'writeUnknown',
      canRetain: false,
      canInspect: true,
      canObserve: false,
    });
    await h.controller.observe(trusted);
    await h.controller.retain(trusted);
    expect(h.send).toHaveBeenCalledTimes(4);
    await h.controller.inspect(trusted);
    expect(h.view()).toMatchObject({ status: 'present', canForget: true, canAcknowledge: false });
    await h.controller.forget(synthetic);
    await h.controller.forget(trusted);
    expect(h.view().status).toBe('forgotten');
    expect(h.send.mock.calls.map(([r]) => r.action)).toEqual([
      BACKUP_LIST,
      BACKUP_INSPECT,
      BACKUP_OBSERVE,
      BACKUP_RETAIN,
      BACKUP_INSPECT,
      BACKUP_FORGET,
    ]);
  });

  it('refuses malformed, expired or cross-tab deliveries and starts an unlaunched document inert', async () => {
    const send = vi.fn();
    const inert = new BackupCenter(undefined, send, () => undefined);
    await inert.start();
    await inert.inspect(trusted);
    expect(send).not.toHaveBeenCalled();
    for (const invalid of [
      { ...capsule, extra: true },
      { ...capsule, target: { ...target, expectedRevision: 2 } },
      { ...capsule, page: { ...page, tabId: 12 } },
      { ...capsule, finishedAt: 0, expiresAt: SCOPE_BINDING_HANDLE_MS },
    ]) {
      const h = await harness(request =>
        request.action === BACKUP_OBSERVE ? { code: 'prepared', capsule: invalid } : undefined
      );
      await h.prepare();
      expect(h.view()).toMatchObject({ status: 'observationFailed', canRetain: false });
    }
    const proof = snapshotBackupCapsule(capsule);
    expect(proof).toEqual(capsule);
    expect(Object.isFrozen(proof?.page)).toBe(true);
    expect(Object.isFrozen(proof?.source)).toBe(true);
  });
});

describe('Backup Center launch and lifecycle', () => {
  it('accepts one exact sanitized launch fragment and rejects URL data, absent/reload, or malformed IDs', () => {
    expect(readBackupLaunch(canonical + '#source=7:2', canonical)).toEqual(source);
    for (const suffix of [
      '',
      '#source=-7:2',
      '?source=7:2',
      '#source=07:2',
      '#source=7:2\n',
      '#source=7:2&extra=1',
      '#source=9007199254740992:2',
      '#source=7:https://example.test/',
    ]) {
      expect(readBackupLaunch(canonical + suffix, canonical)).toBeUndefined();
    }
  });

  it('validates the active ChatGPT source on a trusted click and opens with only two IDs', async () => {
    const button = document.createElement('button');
    const status = document.createElement('p');
    const query = vi.fn(async () => [
      { id: 7, windowId: 2, active: true, url: 'https://chatgpt.com/c/keep-source-private' },
    ]);
    const create = vi.fn(async () => ({}));
    vi.stubGlobal('chrome', { tabs: { query, create }, runtime: { getURL: () => canonical } });
    const add = vi.spyOn(button, 'addEventListener');
    setupBackupCenterLauncher(button, status);
    button.click();
    expect(query).not.toHaveBeenCalled();
    const click = add.mock.calls[0][1] as unknown as (event: typeof trusted) => void;
    click(trusted);
    click(trusted);
    await vi.advanceTimersByTimeAsync(0);
    expect(query).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledExactlyOnceWith({
      url: canonical + '#source=7:2',
      openerTabId: 7,
      windowId: 2,
      active: true,
    });
    expect(status.textContent).toBe('');
  });

  it.each([
    'pagehide',
    'hashchange',
    'popstate',
    'freeze',
    'source-navigation',
    'source-removed',
    'tab-replaced',
    'tab-moved',
  ])('invalidates prepared memory on %s', async event => {
    const signals = {
      onUpdated: signal<[number, chrome.tabs.TabChangeInfo]>(),
      onRemoved: signal<[number]>(),
      onDetached: signal<[number]>(),
      onReplaced: signal<[number, number]>(),
    };
    vi.stubGlobal('chrome', { tabs: signals });
    const h = await harness();
    await h.prepare();
    monitorBackupLifetime(source, page.tabId, () => h.controller.invalidateSource());
    signals.onUpdated.dispatch(100, { status: 'loading' });
    expect(h.view().canRetain).toBe(true);
    if (event === 'freeze') document.dispatchEvent(new Event('freeze'));
    else if (event === 'source-navigation')
      signals.onUpdated.dispatch(source.tabId, { status: 'loading' });
    else if (event === 'source-removed') signals.onRemoved.dispatch(source.tabId);
    else if (event === 'tab-replaced') signals.onReplaced.dispatch(30, page.tabId);
    else if (event === 'tab-moved') signals.onDetached.dispatch(page.tabId);
    else window.dispatchEvent(new Event(event));
    await h.controller.retain(trusted);
    expect(h.view()).toMatchObject({
      status: 'sourceRequired',
      canRetain: false,
      canSelect: false,
    });
    expect(h.send).toHaveBeenCalledTimes(3);
  });
});

function signal<T extends unknown[]>() {
  const listeners = new Set<(...args: T) => void>();
  return {
    addListener: (listener: (...args: T) => void) => listeners.add(listener),
    removeListener: (listener: (...args: T) => void) => listeners.delete(listener),
    dispatch: (...args: T) => {
      for (const listener of listeners) listener(...args);
    },
  };
}
