// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routeChatGptLocalSlots } from '../../src/background/chatgpt-local-slots-route';
import { DATABASE } from '../../src/chatgpt-local-slots/database';
import {
  CREATE_LOCAL_SLOT,
  LIST_LOCAL_SLOTS,
  RENAME_LOCAL_SLOT,
  localSlot,
  localSlotInventory,
  localSlotMutation,
  snapshotLocalSlotInventory,
  snapshotLocalSlotMutation,
  snapshotLocalSlotRequest,
} from '../../src/lib/chatgpt-local-slot-contract';

const extension = 'test-extension';
const popup = {
  id: extension,
  url: `chrome-extension://${extension}/src/popup/index.html`,
  origin: `chrome-extension://${extension}`,
  frameId: 0,
  documentLifecycle: 'active',
};
const slotId = 'chatgpt-local-slot/1:' + 'b'.repeat(32);
const list = { action: LIST_LOCAL_SLOTS } as const;
const create = { action: CREATE_LOCAL_SLOT, slotId, label: 'Desk' } as const;
const rename = {
  action: RENAME_LOCAL_SLOT,
  slotId,
  label: 'Other desk',
  expectedRevision: 0,
} as const;
const entry = (value: object) => Object.getOwnPropertyDescriptor(value, 'action');
let factory: IDBFactory;

beforeEach(() => {
  factory = new IDBFactory();
  vi.stubGlobal('indexedDB', factory);
  vi.stubGlobal('chrome', {
    runtime: { id: extension, getURL: (path: string) => `chrome-extension://${extension}/${path}` },
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function invoke(message: object, sender: chrome.runtime.MessageSender = popup) {
  const received = Promise.withResolvers<unknown>();
  const handled = routeChatGptLocalSlots(message, entry(message), sender, received.resolve);
  return { handled, receipt: received.promise };
}

describe('closed ChatGPT local slots popup route', () => {
  it.each([
    ['wrong extension', { ...popup, id: 'other' }],
    ['content script', { ...popup, tab: {} }],
    ['wrong path', { ...popup, url: popup.url + '?again' }],
    ['wrong origin', { ...popup, origin: 'https://example.test' }],
    ['subframe', { ...popup, frameId: 1 }],
    ['prerendered', { ...popup, documentLifecycle: 'prerender' }],
  ] as const)('rejects %s for every action before storage', async (_name, sender) => {
    const open = vi.spyOn(factory, 'open');
    const enumerate = vi.spyOn(factory, 'databases');
    for (const message of [list, create, rename]) {
      const { handled, receipt } = invoke(message, sender as chrome.runtime.MessageSender);
      expect(handled).toBe(false);
      expect(await receipt).toEqual(
        message === list
          ? localSlotInventory('invalid-sender')
          : localSlotMutation('invalid-sender')
      );
    }
    expect(open).not.toHaveBeenCalled();
    expect(enumerate).not.toHaveBeenCalled();
  });

  it.each([
    { ...list, selected: 'new' },
    { ...list, exportOperationId: 'not stripped' },
    { ...create, revision: 0 },
    { ...create, source: 'not admitted' },
    { ...create, slotId: 'account-slot/1:' + 'b'.repeat(32) },
    { ...create, label: 'Cafe\u0301' },
    { ...rename, revision: 0 },
    { ...rename, expectedRevision: '0' },
    { ...rename, expectedRevision: -0 },
    { ...rename, expectedRevision: undefined },
    { ...rename, textPreviewCaptureId: 'not stripped' },
  ])('rejects extra or wrong fields: %j', async message => {
    const open = vi.spyOn(factory, 'open');
    const { handled, receipt } = invoke(message);
    expect(handled).toBe(false);
    expect(await receipt).toEqual(
      message.action === LIST_LOCAL_SLOTS
        ? localSlotInventory('invalid-message')
        : localSlotMutation('invalid-message')
    );
    expect(open).not.toHaveBeenCalled();
  });

  it('rejects symbols, inherited fields and getters without evaluating a getter', async () => {
    const getter = vi.fn(() => 'Desk');
    for (const message of [
      { ...create, [Symbol()]: '' },
      Object.assign(Object.create({ unused: 1 }), create),
      Object.defineProperty({ ...create }, 'label', { get: getter }),
      Object.defineProperty({ ...create }, 'action', { enumerable: false }),
    ])
      expect(await invoke(message).receipt).toEqual(localSlotMutation('invalid-message'));
    expect(getter).not.toHaveBeenCalled();
    expect(
      routeChatGptLocalSlots(
        { action: 'deleteChatGptLocalSlot' },
        { value: 'deleteChatGptLocalSlot' },
        popup,
        vi.fn()
      )
    ).toBeUndefined();
  });

  it('hands only the detached validated request to the real registry and opens no Claude sibling DB', async () => {
    const siblings = [
      'liska-account-catalog-owner-v1',
      'liska-claude-account-baseline-owner-v1',
      'liska-claude-slot-execution-owner-v1',
      'liska-baseline-owner-v1',
      'liska-baseline-owner-v2',
    ];
    for (const name of siblings) {
      const open = factory.open(name, 3);
      open.onupgradeneeded = () =>
        open.result.createObjectStore('untouched').add('kept', 'sentinel');
      await new Promise<void>((resolve, reject) => {
        open.onsuccess = () => {
          open.result.close();
          resolve();
        };
        open.onerror = () => reject(open.error);
      });
    }
    const open = vi.spyOn(factory, 'open');
    const remove = vi.spyOn(factory, 'deleteDatabase');
    expect(await invoke(list).receipt).toEqual(localSlotInventory('listed'));
    expect(open).not.toHaveBeenCalled();
    const mutable = { ...create };
    const first = invoke(mutable);
    mutable.label = 'Mutation after admission';
    expect(first.handled).toBe(true);
    expect(await first.receipt).toEqual(localSlotMutation('created', localSlot(slotId, 'Desk', 0)));
    expect(await invoke(rename).receipt).toEqual(
      localSlotMutation('renamed', localSlot(slotId, 'Other desk', 1))
    );
    expect(await invoke(list).receipt).toEqual(
      localSlotInventory('listed', [localSlot(slotId, 'Other desk', 1)])
    );
    expect(open.mock.calls).toEqual([[DATABASE], [DATABASE], [DATABASE]]);
    expect(remove).not.toHaveBeenCalled();
    expect((await factory.databases()).filter(row => row.name !== DATABASE)).toEqual(
      siblings.map(name => ({ name, version: 3 }))
    );
  });
});

describe('closed ChatGPT local slot contracts', () => {
  it('snapshots exact values without retaining the request object', () => {
    const details = { ...create };
    expect(snapshotLocalSlotRequest(details, entry(details)!)).toStrictEqual(create);
    expect(snapshotLocalSlotRequest(details, entry(details)!)).not.toBe(details);
  });

  it('contains exceptions from non-cloneable envelopes without invoking accessors', () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    expect(snapshotLocalSlotRequest(proxy, entry(create)!)).toBeUndefined();
    expect(snapshotLocalSlotInventory(proxy)).toBeUndefined();
    expect(snapshotLocalSlotMutation(proxy, create)).toBeUndefined();
    expect(
      snapshotLocalSlotInventory({ ...localSlotInventory('listed'), slots: null })
    ).toBeUndefined();
    expect(
      snapshotLocalSlotInventory(localSlotInventory('listed', [proxy as never]))
    ).toBeUndefined();
    expect(
      snapshotLocalSlotMutation(localSlotMutation('created', localSlot(slotId, 'Desk', 0)))
    ).toBeUndefined();
  });

  it('rejects malformed, inconsistent and noncanonical inventory receipts', () => {
    const slot = localSlot(slotId, 'Desk', 0);
    const getter = vi.fn(() => slot);
    const accessorRows: unknown[] = [];
    const sparseRows = new Array(2);
    sparseRows[1] = slot;
    Object.defineProperty(accessorRows, '0', { enumerable: true, get: getter });
    for (const receipt of [
      { ...localSlotInventory('listed'), extra: '' },
      localSlotInventory('unavailable', [slot]),
      localSlotInventory('listed', [slot, slot]),
      { ...localSlotInventory('listed'), slots: sparseRows },
      { ...localSlotInventory('listed'), slots: accessorRows },
      { ...localSlotInventory('listed', [slot]), code: 'unknown-code' },
      { ...localSlotInventory('listed'), slots: [{ ...slot, owner: 'private' }] },
    ])
      expect(snapshotLocalSlotInventory(receipt)).toBeUndefined();
    expect(getter).not.toHaveBeenCalled();
  });

  it('accepts only a success code and resulting revision bound to the supplied action, label and ID', () => {
    const slot = localSlot(slotId, 'Desk', 0);
    const renamed = localSlot(slotId, 'Other desk', 1);
    for (const receipt of [
      localSlotMutation('renamed', slot),
      localSlotMutation('created', { ...slot, label: 'Other' }),
      localSlotMutation('created', { ...slot, revision: 2 }),
      localSlotMutation('created', { ...slot, slotId: slotId.replace(/b$/u, 'c') }),
      { ...localSlotMutation('unavailable'), error: 'unaccepted text' },
      { ...localSlotMutation('conflict'), slot },
      localSlotMutation('revision-limit'),
    ])
      expect(snapshotLocalSlotMutation(receipt, create)).toBeUndefined();
    for (const receipt of [
      localSlotMutation('created', renamed),
      localSlotMutation('renamed', { ...renamed, revision: 0 }),
      localSlotMutation('unchanged', renamed),
      localSlotMutation('full'),
    ]) {
      expect(snapshotLocalSlotMutation(receipt, rename)).toBeUndefined();
    }
    expect(snapshotLocalSlotMutation(localSlotMutation('renamed', renamed), rename)).toEqual(
      localSlotMutation('renamed', renamed)
    );
    expect(snapshotLocalSlotMutation(localSlotMutation('already-created', slot), create)).toEqual(
      localSlotMutation('already-created', slot)
    );
  });
});
