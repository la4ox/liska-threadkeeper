// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runLocalSlotRequest } from '../../src/chatgpt-local-slots/registry';
import { BINDING_DATABASE } from '../../src/chatgpt-local-scope-bindings/database';
import {
  BACKUP_FORGET,
  BACKUP_INSPECT,
  BACKUP_LIST,
  BACKUP_OBSERVE,
  BACKUP_REOPEN_REQUIRED,
  BACKUP_RETAIN,
  snapshotBackupPrepared,
  type BackupCapsule,
} from '../../src/lib/backup-center-contract';
import { BACKUP_CENTER_PATH, backupLaunchFragment } from '../../src/lib/backup-center-launch';
import {
  REQUEST_SCOPE_BIRTH,
  REQUEST_SCOPE_MARKER,
  REQUEST_SCOPE_WIRE,
} from '../../src/lib/chatgpt-interactive-request-scope-wire';
import {
  PREPARE_SCOPE_BINDING,
  SCOPE_BINDING_ACK,
} from '../../src/lib/chatgpt-local-scope-binding-contract';
import {
  CREATE_LOCAL_SLOT,
  LIST_LOCAL_SLOTS,
  RENAME_LOCAL_SLOT,
  SLOT_PREFIX,
} from '../../src/lib/chatgpt-local-slot-contract';
import { REQUEST_SCOPE_SESSION_KEY } from '../../src/background/chatgpt-interactive-request-scope-session';

const origin = 'chrome-extension://extension';
const url = origin + '/' + BACKUP_CENTER_PATH;
const page = { tabId: 20, documentId: 'page-document' };
const source = { tabId: 10, windowId: 1 };
const target = { slotId: SLOT_PREFIX + 'a'.repeat(32), expectedRevision: 0 };
const otherSlot = SLOT_PREFIX + 'b'.repeat(32);
const digest = 'bc'.repeat(32);
const tab = { id: page.tabId, windowId: source.windowId, openerTabId: source.tabId, url };
const sender = {
  id: 'extension',
  origin,
  url,
  documentId: page.documentId,
  documentLifecycle: 'active',
  frameId: 0,
  tab,
} as chrome.runtime.MessageSender;
// Chromium may report the script's initial URL even after the tab history is clean.
const launched = { ...sender, url: url + backupLaunchFragment(source) };
const observe = { action: BACKUP_OBSERVE, target, source, acknowledgement: SCOPE_BINDING_ACK };
const inspect = { action: BACKUP_INSPECT, target, source };
const forget = { action: BACKUP_FORGET, target, source };
const permit = async () => true;
const descriptor = (raw: object) => Object.getOwnPropertyDescriptor(raw, 'action');

function harness() {
  const records = new Map<string, unknown>();
  const events: string[] = [];
  let active = page.tabId;
  let owned: chrome.tabs.Tab | undefined;
  const initialSource = {
    windowId: source.windowId,
    url: 'https://chatgpt.com/c/frozen-source',
    status: 'complete' as chrome.tabs.Tab['status'],
    discarded: false,
  };
  let sourceState: typeof initialSource | undefined = initialSource;
  let pageLive = true;
  let pageTab: Pick<chrome.tabs.Tab, 'windowId' | 'openerTabId' | 'url'> & { id: number } = tab;
  const sourceTab = () => ({
    id: source.tabId,
    ...sourceState!,
    active: active === source.tabId,
  });
  const get = vi.fn(async (id: number) => {
    if (id === pageTab.id && pageLive) return { ...pageTab, active: id === active };
    if (id === source.tabId && sourceState) return sourceTab();
    if (id === owned?.id) return { ...owned, active: id === active };
    throw new Error('tab absent');
  });
  const tabs = {
    get,
    query: vi.fn(async (filter: { active?: boolean }) =>
      filter.active ? [await get(active)] : [pageTab, sourceTab(), ...(owned ? [owned] : [])]
    ),
    update: vi.fn(async (id: number) => {
      events.push('active:' + id);
      active = id;
      return get(id);
    }),
    create: vi.fn(async (info: { url: string; windowId: number }) => {
      events.push('create');
      owned = { ...info, id: 30, active: false, status: 'complete' } as chrome.tabs.Tab;
      return owned;
    }),
    remove: vi.fn(async (id: number) => {
      expect(id).toBe(owned?.id);
      events.push('close');
      owned = undefined;
      active = source.tabId;
    }),
  };
  const scripting = {
    executeScript: vi.fn(async (request: { target: { tabId: number }; world: string }) => {
      expect(request.target.tabId).toBe(owned?.id);
      const marker = owned?.url?.split(REQUEST_SCOPE_MARKER)[1] ?? '';
      const result =
        request.world === 'ISOLATED'
          ? REQUEST_SCOPE_BIRTH + 'marker:' + marker
          : REQUEST_SCOPE_WIRE +
            marker.split('.')[0] +
            ':' +
            (active === owned?.id ? 'observed:init-record:' + digest : 'ready');
      return [{ result, frameId: 0, documentId: 'disposable-document' }];
    }),
  };
  const storage = {
    get: vi.fn(async (key: string) =>
      records.has(key) ? { [key]: structuredClone(records.get(key)) } : {}
    ),
    set: vi.fn(async (values: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(values)) {
        records.set(key, structuredClone(value));
        if (key !== REQUEST_SCOPE_SESSION_KEY) events.push('commitment');
      }
    }),
    remove: vi.fn(async (key: string) => {
      records.delete(key);
    }),
  };
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('chrome', {
    runtime: {
      id: sender.id,
      getURL: (path: string) => origin + '/' + path,
      getContexts: vi.fn(async () => (pageLive ? [{}] : [])),
    },
    storage: { session: storage },
    tabs,
    scripting,
  });
  return {
    records,
    events,
    tabs,
    scripting,
    storage,
    changeSource: (next: string) => {
      sourceState = { ...initialSource, url: next };
    },
    replaceSource: (next: Partial<typeof initialSource> | undefined) => {
      sourceState = next ? { ...initialSource, ...next } : undefined;
    },
    restoreSource: () => {
      sourceState = initialSource;
    },
    showPage: (next: typeof pageTab) => {
      pageTab = next;
      active = next.id;
    },
    closePage: () => {
      pageLive = false;
    },
  };
}

async function send(raw: object, from = sender, entry = descriptor(raw)): Promise<unknown> {
  const { routeBackupCenter } = await import('../../src/background/backup-center-route');
  return new Promise(resolve => {
    if (routeBackupCenter(raw, entry, from, resolve, permit) === undefined) resolve(undefined);
  });
}

function retain(capsule: BackupCapsule) {
  return { action: BACKUP_RETAIN, capsule };
}

async function prepared(from = sender) {
  const raw = await send(observe, from);
  const capsule = snapshotBackupPrepared(raw)?.capsule;
  expect(capsule).toBeDefined();
  return capsule!;
}

async function hasBindings() {
  return (await indexedDB.databases()).some(row => row.name === BINDING_DATABASE);
}

let h: ReturnType<typeof harness>;
beforeEach(async () => {
  vi.resetModules();
  h = harness();
  for (const [slotId, label] of [
    [target.slotId, 'Test'],
    [otherSlot, 'Other'],
  ])
    expect(await runLocalSlotRequest({ action: CREATE_LOCAL_SLOT, slotId, label })).toMatchObject({
      code: 'created',
    });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Backup Center private runtime boundary', () => {
  it('uses the original launch URL only with this source and a clean current tab', async () => {
    const list = { action: BACKUP_LIST, source };
    for (const from of [
      { ...launched, url: url + '#source=11:1' },
      { ...launched, url: url + '#source=10:2' },
      { ...launched, url: launched.url + '&extra=1' },
      { ...launched, tab: { ...tab, url: launched.url } },
      { ...launched, tab: { ...tab, pendingUrl: url + '?other' } },
      { ...sender, tab: { ...tab, url: url + '#other' } },
    ]) {
      expect(await send(list, from)).toMatchObject({ code: 'invalid-sender', slots: [] });
    }
    expect(h.tabs.get).not.toHaveBeenCalled();
    expect(await send(list, launched)).toMatchObject({ code: 'listed' });
    expect(await send(inspect, launched)).toMatchObject({ code: 'absent' });
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(await hasBindings()).toBe(false);
  });

  it('requires a current browser document when the launch sender omits tab.url', async () => {
    const from = { ...launched, tab: { ...tab, url: undefined } };
    const list = { action: BACKUP_LIST, source };
    expect(await send(list, from)).toMatchObject({ code: 'listed' });
    expect(chrome.runtime.getContexts).toHaveBeenCalledWith({
      tabIds: [page.tabId],
      documentIds: [page.documentId],
      documentUrls: [url],
      frameIds: [0],
    });
    vi.mocked(chrome.runtime.getContexts).mockResolvedValueOnce([]);
    expect(await send(list, from)).toMatchObject({ code: 'invalid-sender', slots: [] });
    h.closePage();
    expect(await send(list, from)).toMatchObject({ code: 'invalid-sender', slots: [] });
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(await hasBindings()).toBe(false);
  });

  it('adopts only the canonical active top document from the same extension and linked source', async () => {
    for (const altered of [
      { id: 'different' },
      { origin: 'https://chatgpt.com' },
      { origin: undefined },
      { url: url + '#x' },
      { url: url + '?x' },
      { url: origin + '/src/popup/index.html' },
      { url: url + '/' },
      { frameId: 1 },
      { frameId: undefined },
      { documentId: undefined },
      { documentId: 'x' },
      { documentLifecycle: 'cached' },
      { documentLifecycle: undefined },
      { tab: undefined },
      { tab: { ...tab, id: -1 } },
    ])
      expect(await send({ action: BACKUP_LIST, source }, { ...sender, ...altered })).toMatchObject({
        code: 'invalid-sender',
        slots: [],
      });
    for (const altered of [
      { tabId: 99 },
      { tabId: page.tabId },
      { windowId: 99 },
      { url: 'https://chatgpt.com/' },
    ])
      expect(await send({ action: BACKUP_LIST, source: { ...source, ...altered } })).toMatchObject({
        code: 'invalid-message',
        slots: [],
      });
    const unsafe = vi.fn(() => 'hidden');
    const accessor = Object.defineProperty({ action: BACKUP_LIST }, 'source', {
      get: unsafe,
      enumerable: true,
    });
    expect(await send(accessor)).toMatchObject({ code: 'invalid-message' });
    expect(unsafe).not.toHaveBeenCalled();
    expect(await send({ action: BACKUP_LIST, source, hidden: true })).toMatchObject({
      code: 'invalid-message',
    });
    expect(
      await send(Object.create({ action: BACKUP_LIST }, { source: { value: source } }))
    ).toBeUndefined();
    expect(h.tabs.get).not.toHaveBeenCalled();
    expect(await send({ action: BACKUP_LIST, source })).toMatchObject({
      code: 'listed',
      slots: [{ label: 'Test' }, { label: 'Other' }],
    });
    h.changeSource('https://example.test/');
    expect(await send({ action: BACKUP_LIST, source })).toMatchObject({ code: 'invalid-message' });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('requires a fresh linked launch to observe after expiry and loss of the opener', async () => {
    const expired = await prepared(launched);
    vi.spyOn(Date, 'now').mockReturnValue(expired.expiresAt);
    const detached = { ...launched, tab: { ...tab, openerTabId: undefined } };
    h.showPage(detached.tab);
    h.tabs.create.mockClear();
    h.tabs.update.mockClear();
    h.scripting.executeScript.mockClear();
    h.storage.set.mockClear();
    h.storage.remove.mockClear();

    expect(await send(inspect, detached)).toBe(BACKUP_REOPEN_REQUIRED);
    expect(await send(observe, detached)).toBe(BACKUP_REOPEN_REQUIRED);
    expect(await send({ action: BACKUP_LIST, source }, detached)).toMatchObject({
      code: 'invalid-message',
      slots: [],
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.scripting.executeScript).not.toHaveBeenCalled();
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.storage.remove).not.toHaveBeenCalled();
    expect(await hasBindings()).toBe(false);

    const fresh = { ...launched, documentId: 'fresh-document', tab: { ...tab, id: 21 } };
    h.showPage(fresh.tab);
    expect(await send({ action: BACKUP_LIST, source }, fresh)).toMatchObject({ code: 'listed' });
    expect(await send(inspect, fresh)).toMatchObject({ code: 'absent' });
    expect(await prepared(fresh)).toMatchObject({
      page: { tabId: fresh.tab.id, documentId: fresh.documentId },
      finishedAt: expired.expiresAt,
    });
    expect(h.tabs.create).toHaveBeenCalledTimes(1);
  });

  it('rejects observation when the opener changes after a good Inspect', async () => {
    expect(await send(inspect)).toMatchObject({ code: 'absent' });
    const detached = { ...sender, tab: { ...tab, openerTabId: 99 } };
    h.showPage(detached.tab);
    expect(await send(observe, detached)).toBe(BACKUP_REOPEN_REQUIRED);
    expect(await send(inspect, detached)).toBe(BACKUP_REOPEN_REQUIRED);
    expect(
      await send({ ...inspect, target: { ...target, expectedRevision: 1 } }, detached)
    ).toMatchObject({ code: 'slot-changed' });
    expect(await send({ ...observe, acknowledgement: 'different' }, detached)).toMatchObject({
      code: 'evidence-unavailable',
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.scripting.executeScript).not.toHaveBeenCalled();
    expect(h.storage.set).not.toHaveBeenCalled();
  });

  it.each([sender, launched])('retains only once across a worker restart (%#)', async from => {
    const slots = await runLocalSlotRequest({ action: LIST_LOCAL_SLOTS });
    expect(await send(inspect, from)).toMatchObject({ code: 'absent' });
    expect(await hasBindings()).toBe(false);
    const capsule = await prepared(from);
    expect(h.events).toEqual([
      'active:10',
      'create',
      'active:30',
      'close',
      'commitment',
      'active:20',
    ]);
    expect(h.tabs.create).toHaveBeenCalledTimes(1);
    expect(capsule).toMatchObject({ page, source, target, acknowledgement: SCOPE_BINDING_ACK });
    expect(JSON.stringify(capsule)).not.toMatch(/frozen-source|digest|scopeKey|bc{64}/u);
    expect(JSON.stringify(capsule)).not.toContain(digest);
    expect(await hasBindings()).toBe(false);
    expect([...h.records.keys()]).toHaveLength(2);
    expect(JSON.stringify([...h.records.values()])).not.toContain(capsule.nonce);
    expect(JSON.stringify([...h.records.values()])).not.toContain('frozen-source');
    const { readInteractiveRequestScope } =
      await import('../../src/background/chatgpt-interactive-request-scope');
    expect(await readInteractiveRequestScope()).toEqual({
      schema: 'liska-chatgpt-interactive-request-scope/1',
      state: 'final',
      status: 'observed',
      cleanup: 'closed',
    });
    const { runScopeBindingRequest } =
      await import('../../src/background/chatgpt-local-scope-binding');
    expect(
      await runScopeBindingRequest({ action: PREPARE_SCOPE_BINDING, ...target }, 'popup-document')
    ).toMatchObject({ code: 'evidence-unavailable' });
    vi.resetModules();
    h.tabs.update.mockClear();
    h.scripting.executeScript.mockClear();
    // Manual worker stop may take the operator outside the opener tab group.
    const returnedPage = { ...from, tab: { ...tab, openerTabId: undefined } };
    h.showPage(returnedPage.tab);
    const outcomes = await Promise.all([
      send(retain(capsule), returnedPage),
      send(retain(capsule), returnedPage),
    ]);
    expect(
      outcomes.filter(result => (result as { code: string }).code === 'retained')
    ).toHaveLength(1);
    expect(await hasBindings()).toBe(true);
    expect(await send(inspect, returnedPage)).toMatchObject({ code: 'present' });
    expect(await send(forget, returnedPage)).toMatchObject({ code: 'forgotten' });
    vi.resetModules();
    expect(await send(retain(capsule), returnedPage)).toMatchObject({ code: 'evidence-changed' });
    expect(await send(inspect, returnedPage)).toBe(BACKUP_REOPEN_REQUIRED);
    expect(await runLocalSlotRequest({ action: LIST_LOCAL_SLOTS })).toEqual(slots);
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.scripting.executeScript).not.toHaveBeenCalled();
  });

  it('rejects copied or altered custody, extra fields, and nonexact current generation/evidence', async () => {
    const capsule = await prepared();
    for (const from of [
      { ...sender, documentId: 'replacement-document' },
      { ...sender, tab: { ...tab, id: 21 } },
      { ...sender, url: origin + '/src/popup/index.html', tab: undefined },
    ])
      expect(await send(retain(capsule), from)).toMatchObject({ code: 'invalid-sender' });
    expect(
      await send(retain({ ...capsule, acknowledgement: 'different' } as BackupCapsule))
    ).toMatchObject({ code: 'invalid-message' });
    expect(
      await send(retain({ ...capsule, target: { ...target, slotId: otherSlot } }))
    ).toMatchObject({ code: 'evidence-changed' });
    expect(
      await send(retain({ ...capsule, target: { ...target, expectedRevision: 1 } }))
    ).toMatchObject({ code: 'evidence-changed' });
    expect(await send({ ...retain(capsule), action2: 'other' })).toMatchObject({
      code: 'invalid-message',
    });
    const initial = h.records.get(REQUEST_SCOPE_SESSION_KEY) as {
      runId: string;
      outcome: { digest: string };
    };
    h.records.set(REQUEST_SCOPE_SESSION_KEY, { ...initial, runId: crypto.randomUUID() });
    expect(await send(retain(capsule))).toMatchObject({ code: 'evidence-changed' });
    h.records.set(REQUEST_SCOPE_SESSION_KEY, {
      ...initial,
      outcome: { ...initial.outcome, digest: '5a'.repeat(32) },
    });
    expect(await send(retain(capsule))).toMatchObject({ code: 'evidence-changed' });
    expect(await hasBindings()).toBe(false);
  });

  it('revalidates the slot revision after claiming the exact capsule and declines expired custody', async () => {
    const capsule = await prepared();
    const now = vi.spyOn(Date, 'now').mockReturnValue(capsule.expiresAt);
    expect(await send(retain(capsule))).toMatchObject({ code: 'consent-invalid' });
    now.mockRestore();
    expect(
      await runLocalSlotRequest({ ...target, action: RENAME_LOCAL_SLOT, label: 'Changed' })
    ).toMatchObject({ code: 'renamed' });
    expect(await send(retain(capsule))).toMatchObject({ code: 'slot-changed' });
    expect(await send(retain(capsule))).toMatchObject({ code: 'evidence-changed' });
    expect(await hasBindings()).toBe(false);
  });

  it.each([
    ['closed', undefined],
    ['moved', { windowId: 99 }],
    ['discarded', { discarded: true }],
    ['loading', { status: 'loading' as const }],
    ['changed provider', { url: 'https://example.test/' }],
    ['another eligible ChatGPT conversation', { url: 'https://chatgpt.com/c/another-source' }],
  ] as const)(
    'spends without retaining if the source is %s before the page learns about it',
    async (_label, state) => {
      const capsule = await prepared();
      vi.resetModules();
      // Nothing invalidates the page or changes its sender. Only Chrome's source snapshot changes.
      h.replaceSource(state);
      h.tabs.get.mockClear();
      h.storage.remove.mockClear();
      h.scripting.executeScript.mockClear();
      expect(await send(retain(capsule))).toMatchObject({ code: 'evidence-changed' });
      expect(h.storage.remove).toHaveBeenCalledTimes(1);
      expect(h.tabs.get).toHaveBeenCalledExactlyOnceWith(source.tabId);
      expect(h.storage.remove.mock.invocationCallOrder[0]).toBeLessThan(
        h.tabs.get.mock.invocationCallOrder[0]
      );
      expect(h.scripting.executeScript).not.toHaveBeenCalled();
      expect(await hasBindings()).toBe(false);
      expect([...h.records.keys()]).toEqual([REQUEST_SCOPE_SESSION_KEY]);
      h.restoreSource();
      expect(await send(retain(capsule))).toMatchObject({ code: 'evidence-changed' });
      expect(await send(inspect)).toMatchObject({ code: 'absent' });
      expect(await hasBindings()).toBe(false);
    }
  );

  it('does not refocus a departed page, recover a lost delivery, or repeat a lost Retain reply', async () => {
    const { routeBackupCenter } = await import('../../src/background/backup-center-route');
    await new Promise<void>(resolve => {
      expect(
        routeBackupCenter(
          observe,
          descriptor(observe),
          sender,
          () => {
            resolve();
            throw new Error('no receiving document');
          },
          permit
        )
      ).toBe(true);
    });
    expect(await send(inspect)).toMatchObject({ code: 'absent' });
    expect(h.tabs.create).toHaveBeenCalledTimes(1);
    expect(await hasBindings()).toBe(false);
    const capsule = await prepared();
    await new Promise<void>(resolve => {
      const request = retain(capsule);
      expect(
        routeBackupCenter(
          request,
          descriptor(request),
          sender,
          () => {
            resolve();
            throw new Error('no receiving document');
          },
          permit
        )
      ).toBe(true);
    });
    expect(await send(inspect)).toMatchObject({ code: 'present' });
    expect(h.tabs.create).toHaveBeenCalledTimes(2);
    h.closePage();
    await expect(
      send({ ...observe, target: { slotId: otherSlot, expectedRevision: 0 } })
    ).resolves.toMatchObject({ code: 'evidence-unavailable' });
    expect(h.tabs.create).toHaveBeenCalledTimes(2);
  });
});
