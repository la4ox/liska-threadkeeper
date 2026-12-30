// @vitest-environment node
import { readFileSync } from 'node:fs';
import { IDBDatabase, IDBFactory } from 'fake-indexeddb';
import { JSDOM } from 'jsdom';
import { afterEach, expect, it, vi } from 'vitest';
import { runLocalSlotRequest } from '../../src/chatgpt-local-slots/registry';
import { BACKUP_LIST } from '../../src/lib/backup-center-contract';
import { BACKUP_CENTER_PATH, backupLaunchFragment } from '../../src/lib/backup-center-launch';
import { CREATE_LOCAL_SLOT, SLOT_PREFIX } from '../../src/lib/chatgpt-local-slot-contract';

const id = 'test-extension-id';
const origin = `chrome-extension://${id}`;
const getURL = (path: string) => `${origin}/${path}`;
const canonical = getURL(BACKUP_CENTER_PATH);
const source = { tabId: 10, windowId: 1 };
const pageTabId = 20;
const label = 'Synthetic local slot';
const html = readFileSync(BACKUP_CENTER_PATH, 'utf8');
const pages: JSDOM[] = [];

async function openPage(originalUrl: string, documentId: string) {
  vi.resetModules();
  const { routeBackupCenter } = await import('../../src/background/backup-center-route');
  const dom = new JSDOM(html, { url: originalUrl });
  pages.push(dom);
  const { document, location, history } = dom.window;
  const replaceState = vi.spyOn(history, 'replaceState');
  const tab = () => ({
    id: pageTabId,
    windowId: source.windowId,
    openerTabId: source.tabId,
    url: location.href,
    active: true,
    discarded: false,
    status: 'complete',
  });
  const permitted = vi.fn(async () => true);
  const sendMessage = vi.fn((request: object) => {
    const sender: chrome.runtime.MessageSender = {
      id,
      origin,
      // The script context can keep its original URL after same-document navigation.
      url: originalUrl,
      tab: tab() as chrome.tabs.Tab,
      documentId,
      documentLifecycle: 'active',
      frameId: 0,
    };
    return new Promise<unknown>(resolve => {
      const handled = routeBackupCenter(
        request,
        Object.getOwnPropertyDescriptor(request, 'action'),
        sender,
        resolve,
        permitted
      );
      if (handled === undefined) resolve(undefined);
    });
  });
  const getCurrent = vi.fn(async () => tab());
  const lifetimeEvent = () => ({ addListener: vi.fn(), removeListener: vi.fn() });
  const tabs = {
    getCurrent,
    get: async (tabId: number) => {
      if (tabId === pageTabId) return tab();
      if (tabId === source.tabId)
        return {
          ...tab(),
          id: tabId,
          openerTabId: undefined,
          active: false,
          url: 'https://chatgpt.com/c/synthetic-source',
        };
      throw new Error('No such fixture tab');
    },
    onUpdated: lifetimeEvent(),
    onRemoved: lifetimeEvent(),
    onDetached: lifetimeEvent(),
    onReplaced: lifetimeEvent(),
    create: vi.fn(),
    update: vi.fn(),
  };
  const session = { set: vi.fn(), remove: vi.fn() };
  const scripting = { executeScript: vi.fn() };
  vi.stubGlobal('chrome', {
    runtime: { id, getURL, sendMessage },
    i18n: { getUILanguage: () => 'en', getMessage: (key: string) => key },
    tabs,
    scripting,
    storage: { session },
  });
  for (const key of ['window', 'document', 'location', 'history', 'AbortController'] as const)
    vi.stubGlobal(key, key === 'window' ? dom.window : dom.window[key]);

  await import('../../src/backup-center/index');
  return {
    dom,
    slot: document.querySelector<HTMLSelectElement>('#slot')!,
    status: document.querySelector('#status')!,
    enabledActions: () => document.querySelectorAll('button:enabled, input:enabled'),
    replaceState,
    sendMessage,
    getCurrent,
    sideEffects: [
      permitted,
      tabs.create,
      tabs.update,
      scripting.executeScript,
      session.set,
      session.remove,
    ],
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const page of pages.splice(0)) page.window.close();
});

it('lists one local slot on launch after removing the fragment, but stays inert on reload', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  expect(
    await runLocalSlotRequest({
      action: CREATE_LOCAL_SLOT,
      slotId: SLOT_PREFIX + 'a'.repeat(32),
      label,
    })
  ).toMatchObject({ code: 'created' });
  const databases = await indexedDB.databases();
  const transactions = vi.spyOn(IDBDatabase.prototype, 'transaction');

  const launched = await openPage(canonical + backupLaunchFragment(source), 'launch-document');
  await vi.waitFor(() => {
    expect(launched.sendMessage).toHaveBeenCalled();
    expect(launched.status.textContent).not.toBe('backupCenter_loading');
  });
  expect(launched.sendMessage).toHaveBeenCalledExactlyOnceWith({ action: BACKUP_LIST, source });
  expect(launched.replaceState).toHaveBeenCalledExactlyOnceWith(null, '', canonical);
  expect(launched.replaceState.mock.invocationCallOrder[0]).toBeLessThan(
    launched.sendMessage.mock.invocationCallOrder[0]
  );
  expect(launched.dom.window.location.href).toBe(canonical);
  expect(launched.status.textContent).toBe('backupCenter_pick');
  expect(launched.slot.options).toHaveLength(2);
  expect(launched.slot.options[0].value).toBe('');
  expect(launched.slot.options[1].textContent).toContain(label);
  expect(launched.slot.selectedIndex).toBe(0);
  expect(launched.slot.disabled).toBe(false);
  expect(launched.enabledActions()).toHaveLength(0);

  const cleanUrl = launched.dom.window.location.href;
  launched.dom.window.dispatchEvent(new launched.dom.window.Event('pagehide'));
  const reloaded = await openPage(cleanUrl, 'reload-document');
  await new Promise<void>(resolve => setImmediate(resolve));
  expect(reloaded.status.textContent).toBe('backupCenter_sourceRequired');
  expect(reloaded.slot.options).toHaveLength(1);
  expect(reloaded.slot.disabled).toBe(true);
  expect(reloaded.enabledActions()).toHaveLength(0);
  expect(reloaded.getCurrent).not.toHaveBeenCalled();
  expect(reloaded.sendMessage).not.toHaveBeenCalled();
  for (const spy of [...launched.sideEffects, ...reloaded.sideEffects])
    expect(spy).not.toHaveBeenCalled();
  expect(transactions.mock.calls.map(([, mode]) => mode)).toEqual(['readonly']);
  expect(await indexedDB.databases()).toEqual(databases);
});
