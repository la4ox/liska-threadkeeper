// @vitest-environment node
import { IDBDatabase, IDBFactory } from 'fake-indexeddb';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { openAccountCatalog } from '../../src/account-catalog-owner';
import { ACCOUNT_CATALOG_DATABASE } from '../../src/account-catalog-owner/database';
import { routeSlotPreview } from '../../src/background/slot-preview-route';
import {
  LIST_PREVIEW_SLOTS,
  PREVIEW_SLOT,
  SAME_SLOT,
  SAVE_PAUSED_SLOT,
} from '../../src/lib/slot-preview-contract';
import { readSaveView, saveView } from '../../src/lib/slot-save-contract';
import { SLOT_OWNER_DATABASE } from '../../src/slot-execution-owner/database';
import { makeInput, slotId, snapshot } from '../account-catalog-owner/fixture';
import { asText, evidence, twelveHolds } from './fixture';
const page = chrome.runtime.getURL('src/snapshot-catalog/snapshot-catalog.html');
const sender = {
  id: chrome.runtime.id,
  url: page,
  frameId: 0,
  origin: 'chrome-extension://' + chrome.runtime.id,
  documentLifecycle: 'active',
  tab: { url: page },
} as chrome.runtime.MessageSender;
const list = { action: LIST_PREVIEW_SLOTS };
const request = (catalogText: string) => ({
  action: PREVIEW_SLOT,
  slotId: slotId(0),
  attestation: SAME_SLOT,
  catalogText,
});
const saveRequest = (text: string) => ({ ...request(text), action: SAVE_PAUSED_SLOT });
function route(factory: IDBFactory, message: object, from = sender) {
  return new Promise<Record<string, unknown>>(resolve => {
    routeSlotPreview(
      message,
      Object.getOwnPropertyDescriptor(message, 'action'),
      from,
      raw => resolve(raw as Record<string, unknown>),
      factory
    );
  });
}
afterEach(() => vi.restoreAllMocks());
describe('extension snapshot page preview and explicit save routes', () => {
  it('creates only on explicit save, reconciles exact bytes, stops on changed evidence, closes both connections', async () => {
    const factory = new IDBFactory(),
      db = await openAccountCatalog({ indexedDB: factory });
    await db.createPausedClaude(makeInput(0, 0, 12));
    await db.close();
    const before = await snapshot(factory),
      text = asText(await twelveHolds()),
      close = vi.spyOn(IDBDatabase.prototype, 'close'),
      net = vi.spyOn(globalThis, 'fetch');
    await route(factory, list);
    await route(factory, request(text));
    expect(await route(factory, saveRequest('{}'))).toEqual(saveView('catalog-invalid'));
    expect(await factory.databases()).toEqual([{ name: ACCOUNT_CATALOG_DATABASE, version: 1 }]);
    for (const kind of ['created', 'already-created'] as const) {
      const reply = await route(factory, saveRequest(text));
      expect(reply).toEqual(saveView(kind, { targets: 12, holds: 12, unresolved: 0 }));
      expect(readSaveView(reply)).toEqual(reply);
    }
    expect(await route(factory, saveRequest(asText(await evidence())))).toEqual(
      saveView('conflict')
    );
    expect(close).toHaveBeenCalledTimes(9);
    expect(await factory.databases()).toEqual(
      expect.arrayContaining([{ name: SLOT_OWNER_DATABASE, version: 1 }])
    );
    expect(await snapshot(factory)).toEqual(before);
    expect(net).not.toHaveBeenCalled();
    expect(chrome.downloads.download).not.toHaveBeenCalled();
  });
  it('reads the selected existing owner only; never mutates, dispatches, or keeps its connection', async () => {
    const factory = new IDBFactory();
    const db = await openAccountCatalog({ indexedDB: factory });
    await db.createPausedClaude(makeInput(0, 0, 12));
    await db.createPausedClaude(makeInput(1, 1, 2));
    await db.close();
    const before = await snapshot(factory),
      text = asText(await evidence());
    const close = vi.spyOn(IDBDatabase.prototype, 'close');
    const tx = vi.spyOn(IDBDatabase.prototype, 'transaction');
    const network = vi.spyOn(globalThis, 'fetch');
    expect(await route(factory, list)).toMatchObject({
      code: 'listed',
      slots: [{ slotId: slotId(0) }, { slotId: slotId(1) }],
    });
    expect(await route(factory, request(text))).toMatchObject({
      code: 'previewed',
      targets: 12,
      holds: 9,
      unresolved: 3,
    });
    expect(await route(factory, { ...request(text), slotId: slotId(1) })).toMatchObject({
      targets: 2,
      holds: 2,
    });
    expect(await route(factory, request(text.trimEnd()))).toMatchObject({
      code: 'catalog-invalid',
    });
    expect(await route(factory, { ...request(text), slotId: slotId(4) })).toMatchObject({
      code: 'owner-unavailable',
    });
    expect(close).toHaveBeenCalledTimes(5);
    expect(tx.mock.calls.every(([, mode]) => mode === 'readonly')).toBe(true);
    expect(await snapshot(factory)).toEqual(before);
    expect(network).not.toHaveBeenCalled();
    expect(chrome.tabs.create).not.toHaveBeenCalled();
    expect(chrome.downloads.download).not.toHaveBeenCalled();
  });
  it('refuses multiple owners for a selected slot and closes', async () => {
    const factory = new IDBFactory(),
      db = await openAccountCatalog({ indexedDB: factory });
    await db.createPausedClaude(makeInput(0, 0));
    await db.createPausedClaude(makeInput(0, 1));
    await db.close();
    const close = vi.spyOn(IDBDatabase.prototype, 'close');
    expect(await route(factory, request(asText(await evidence())))).toMatchObject({
      code: 'owner-unavailable',
    });
    expect(close).toHaveBeenCalledOnce();
    expect(await route(factory, saveRequest(asText(await twelveHolds())))).toEqual(
      saveView('owner-unavailable')
    );
    expect(await factory.databases()).toEqual([{ name: ACCOUNT_CATALOG_DATABASE, version: 1 }]);
  });
  it.each(['absent', 'queued-deletion'])(
    'does not initialize or recreate a database: %s',
    async mode => {
      const factory = new IDBFactory();
      if (mode === 'queued-deletion') {
        const db = await openAccountCatalog({ indexedDB: factory });
        await db.close();
        factory.deleteDatabase(ACCOUNT_CATALOG_DATABASE);
      }
      const initialize = vi.spyOn(IDBDatabase.prototype, 'createObjectStore');
      const close = vi.spyOn(IDBDatabase.prototype, 'close');
      expect(await route(factory, list)).toMatchObject({ code: 'unavailable', slots: [] });
      expect(await factory.databases()).toEqual([]);
      expect(await route(factory, request('{}'))).toMatchObject({ code: 'owner-unavailable' });
      expect(await factory.databases()).toEqual([]);
      expect(initialize).not.toHaveBeenCalled();
      expect(close).toHaveBeenCalledTimes(2);
      expect(await route(factory, saveRequest('{}'))).toEqual(saveView('owner-unavailable'));
      expect(await factory.databases()).toEqual([]);
    }
  );
  it('rejects all foreign senders and closed-envelope violations before opening storage', async () => {
    const factory = new IDBFactory(),
      open = vi.spyOn(factory, 'open');
    for (const source of [
      { id: 'other' },
      { url: 'https://claude.ai/' },
      { url: page + '#preview' },
      { origin: 'null' },
      { url: undefined },
      { frameId: 1 },
      { documentLifecycle: 'prerender' },
      { tab: { url: 'https://claude.ai/' } },
    ]) {
      for (const message of [list, request('{}'), saveRequest('{}')])
        expect(
          await route(factory, message, { ...sender, ...source } as chrome.runtime.MessageSender)
        ).toMatchObject({ code: 'invalid-sender' });
    }
    const getter = vi.fn(() => {
      throw new Error('PRIVATE');
    });
    for (const message of [
      { ...list, owner: {} },
      { ...request('{}'), owner: {} },
      { ...request('{}'), scopeKey: 'PRIVATE' },
      { ...request('{}'), collectionId: 'PRIVATE' },
      { ...request('{}'), slotId: 'all' },
      { ...request('{}'), attestation: true },
      request(''),
      request('x'.repeat(1024 * 1024 + 1)),
      Object.defineProperty(request('{}'), 'slotId', { get: getter }),
      ...[
        'owner',
        'scopeKey',
        'collectionId',
        'seed',
        'seedDigest',
        'ownerDigest',
        'executionAuthorized',
        'operations',
      ].map(key => ({ ...saveRequest('{}'), [key]: 'PRIVATE' })),
    ])
      expect(await route(factory, message)).toMatchObject({ code: 'invalid-message' });
    expect(getter).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});
