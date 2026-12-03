import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ChatGptLocalSlots,
  type ChatGptLocalSlotElements,
} from '../../src/popup/chatgpt-local-slots';
import {
  localSlot,
  localSlotInventory,
  localSlotMutation,
  type LocalSlotInventory,
  type LocalSlotRequest,
} from '../../src/lib/chatgpt-local-slot-contract';

const html = readFileSync('src/popup/index.html', 'utf8');
const id = (initial: string) => `chatgpt-local-slot/1:${initial.repeat(26)}abcdef`;
const a = localSlot(id('a'), 'Desk', 0);
const b = localSlot(id('b'), 'Desk', 3);
const trusted = { isTrusted: true } as Event;
let elements: ChatGptLocalSlotElements;
type InventorySender = (request: LocalSlotRequest) => Promise<LocalSlotInventory>;

function mount(send?: (request: LocalSlotRequest) => Promise<unknown>) {
  document.body.replaceChildren(
    new DOMParser().parseFromString(html, 'text/html').querySelector('#chatgptLocalSlots')!
  );
  const get = <T extends HTMLElement>(suffix: string) =>
    document.getElementById(`chatgptLocalSlot${suffix}`) as T;
  elements = {
    slot: get(''),
    editor: get('Editor'),
    label: get('Label'),
    create: get('Create'),
    rename: get('Rename'),
    refresh: get('Refresh'),
    status: get('Status'),
  };
  const slots = new ChatGptLocalSlots(elements, send);
  slots.setup();
  return slots;
}

function select(slotId: string) {
  elements.slot.value = slotId;
  elements.slot.dispatchEvent(new Event('change'));
}

function typeLabel(label: string) {
  elements.label.value = label;
  elements.label.dispatchEvent(new Event('input'));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(chrome.i18n.getMessage).mockReturnValue('');
});
afterEach(() => {
  window.dispatchEvent(new Event('pagehide'));
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ChatGPT local slots Settings block', () => {
  it.each([
    ['zero', []],
    ['one', [a]],
    ['many', [a, b]],
  ] as const)('starts and refreshes unselected for %s slots', async (_name, slots) => {
    const send = vi.fn<InventorySender>(async () => localSlotInventory('listed', slots));
    const panel = mount(send);
    await panel.refresh();
    expect(elements.slot.value).toBe('');
    expect(elements.slot.options).toHaveLength(slots.length + 2);
    expect(elements.editor.hidden).toBe(true);
    expect(elements.create.disabled).toBe(true);
    expect(elements.rename.disabled).toBe(true);
    select('new');
    typeLabel('Should not persist');
    await panel.refresh();
    expect(elements.slot.value).toBe('');
    expect(elements.label.value).toBe('');
    expect(send.mock.calls).toEqual([
      [{ action: 'listChatGptLocalSlots' }],
      [{ action: 'listChatGptLocalSlots' }],
    ]);
  });

  it('disambiguates duplicate labels even with the same short suffix', async () => {
    const panel = mount(async () => localSlotInventory('listed', [a, b]));
    await panel.refresh();
    expect([...elements.slot.options].map(option => option.text)).toEqual([
      'Choose a local slot…',
      'Desk · aabcdef',
      'Desk · babcdef',
      'New local slot…',
    ]);
  });

  it('uses native labelled controls, keeps its nonclaims visible, and only enables the relevant action', async () => {
    const previousQuery = chrome.tabs.query;
    chrome.tabs.query = vi.fn() as never;
    const send = vi.fn(async () => localSlotInventory('listed', [a]));
    const panel = mount(send);
    await panel.refresh();
    const help = document.getElementById('chatgptLocalSlotsHelp')!;
    expect(help.closest('[hidden]')).toBeNull();
    expect(help.textContent?.replace(/\s+/gu, ' ')).toMatch(
      /local organization only.*not connected to or verified against a ChatGPT account.*No conversations are collected\./u
    );
    expect(elements.slot.labels?.[0].htmlFor).toBe(elements.slot.id);
    expect(elements.label.labels?.[0].htmlFor).toBe(elements.label.id);
    expect(elements.create.type).toBe('button');
    expect(elements.rename.type).toBe('button');
    select('new');
    expect(elements.create.disabled).toBe(true);
    typeLabel(' Invalid');
    expect(elements.create.disabled).toBe(true);
    typeLabel('Valid');
    expect(elements.create.disabled).toBe(false);
    expect(elements.rename.hidden).toBe(true);
    elements.create.focus();
    expect(document.activeElement).toBe(elements.create);
    elements.create.click();
    expect(send).toHaveBeenCalledTimes(1);
    select(a.slotId);
    expect(elements.label.value).toBe('Desk');
    expect(elements.rename.disabled).toBe(false);
    expect(elements.create.hidden).toBe(true);
    elements.rename.focus();
    expect(document.activeElement).toBe(elements.rename);
    expect(chrome.tabs.query).not.toHaveBeenCalled();
    chrome.tabs.query = previousQuery;
  });

  it('freezes a new ID and label before await and dispatches only one write under repeated activation', async () => {
    const reply = Promise.withResolvers<unknown>();
    const send = vi.fn((request: LocalSlotRequest) =>
      request.action === 'listChatGptLocalSlots'
        ? Promise.resolve(localSlotInventory('listed'))
        : reply.promise
    );
    const panel = mount(send);
    await panel.refresh();
    select('new');
    typeLabel('Fresh');
    const pending = panel.handleClick(trusted, 'create');
    const request = send.mock.calls[1][0];
    expect(request).toMatchObject({
      action: 'createChatGptLocalSlot',
      slotId: expect.stringMatching(/^chatgpt-local-slot\/1:[0-9a-f]{32}$/u),
      label: 'Fresh',
    });
    expect(Object.isFrozen(request)).toBe(true);
    expect(elements.create.disabled).toBe(true);
    await panel.handleClick(trusted, 'create');
    typeLabel('Too late');
    if (request.action !== 'createChatGptLocalSlot') throw new Error('wrong request');
    reply.resolve(localSlotMutation('created', localSlot(request.slotId, 'Fresh', 0)));
    await pending;
    expect(send).toHaveBeenCalledTimes(2);
    expect(elements.slot.value).toBe('');
    expect(elements.slot.options[1].text).toContain('Fresh');
    expect(elements.status.textContent).toBe('Local slot saved.');
  });

  it.each([
    'stale',
    'wrong-slot',
    'transport-loss',
    'unknown-code',
    'outcome-unknown',
    'result-invalid',
  ] as const)(
    'stops without retry and checks read-back only after an explicit refresh: %s',
    async fault => {
      const send = vi.fn(async (request: LocalSlotRequest) => {
        if (request.action === 'listChatGptLocalSlots') return localSlotInventory('listed', [b]);
        if (fault === 'transport-loss') throw new Error('private transport details');
        if (fault === 'stale')
          return localSlotMutation('renamed', { ...b, label: 'Updated', revision: 2 });
        if (fault === 'wrong-slot')
          return localSlotMutation('renamed', {
            ...b,
            label: 'Updated',
            slotId: a.slotId,
            revision: 4,
          });
        if (fault === 'unknown-code')
          return {
            ...localSlotMutation('renamed', { ...b, label: 'Updated', revision: 4 }),
            code: 'unexpected',
          };
        return localSlotMutation(fault);
      });
      const panel = mount(send);
      await panel.refresh();
      select(b.slotId);
      typeLabel('Updated');
      await panel.handleClick(trusted, 'rename');
      expect(send.mock.calls[1][0]).toStrictEqual({
        action: 'renameChatGptLocalSlot',
        slotId: b.slotId,
        label: 'Updated',
        expectedRevision: 3,
      });
      expect(elements.status.textContent).toContain('could not be confirmed');
      expect(elements.slot.disabled).toBe(true);
      await panel.handleClick(trusted, 'rename');
      expect(send).toHaveBeenCalledTimes(2);
      send.mockResolvedValueOnce(
        localSlotInventory('listed', [{ ...b, label: 'Updated', revision: 4 }])
      );
      await panel.refresh();
      expect(send.mock.calls[2]).toEqual([{ action: 'listChatGptLocalSlots' }]);
      expect(elements.status.textContent).toContain('matches the requested change');
      expect(elements.slot.value).toBe('');
    }
  );

  it.each([
    ['unsupported', 'format is not supported'],
    ['corrupt', 'data could not be verified'],
    ['unavailable', 'could not be read'],
  ] as const)(
    'shows an unusable inventory as %s, not an empty writable list',
    async (code, message) => {
      const send = vi.fn<InventorySender>(async () => localSlotInventory(code));
      const panel = mount(send);
      await panel.refresh();
      expect(elements.status.textContent).toContain(message);
      expect(elements.slot.disabled).toBe(true);
      expect(elements.slot.options).toHaveLength(1);
      expect(elements.refresh.disabled).toBe(false);
      elements.refresh.click(); // Synthetic clicks cannot dispatch another list.
      expect(send.mock.calls).toEqual([[{ action: 'listChatGptLocalSlots' }]]);
    }
  );

  it.each([
    ['conflict', 'rename', 'changed or the ID is in use'],
    ['full', 'create', 'All 16 local slots are in use'],
    ['revision-limit', 'rename', 'reached its rename limit'],
    ['aborted', 'rename', 'change did not complete'],
  ] as const)(
    'reports the known %s result and requires refresh before another write',
    async (code, mode, message) => {
      const row = code === 'revision-limit' ? { ...a, revision: Number.MAX_SAFE_INTEGER } : a;
      const send = vi.fn(async (request: LocalSlotRequest) =>
        request.action === 'listChatGptLocalSlots'
          ? localSlotInventory('listed', [row])
          : localSlotMutation(code)
      );
      const panel = mount(send);
      await panel.refresh();
      select(mode === 'create' ? 'new' : row.slotId);
      typeLabel('Attempted');
      await panel.handleClick(trusted, mode);
      expect(elements.slot.value).toBe('');
      expect(elements.slot.disabled).toBe(true);
      expect(elements.status.textContent).toContain(message);
      expect(elements.status.textContent).not.toContain('could not be confirmed');
      expect(send).toHaveBeenCalledTimes(2);
      await panel.refresh();
      expect(elements.slot.disabled).toBe(false);
      expect(elements.status.textContent).toContain('Choose a slot');
    }
  );

  it('stays unselected at capacity and still permits unchanged rename reconciliation', async () => {
    const rows = Array.from({ length: 16 }, (_, index) =>
      localSlot(id(index.toString(16)), 'Desk', 3)
    );
    const send = vi.fn(async (request: LocalSlotRequest) =>
      request.action === 'listChatGptLocalSlots'
        ? localSlotInventory('listed', rows)
        : localSlotMutation('unchanged', rows[0])
    );
    const panel = mount(send);
    await panel.refresh();
    expect(elements.slot.value).toBe('');
    expect([...elements.slot.options].map(option => option.value)).toEqual([
      '',
      ...rows.map(row => row.slotId),
    ]);
    expect(elements.status.textContent).toContain('All 16 local slots');
    select(rows[0].slotId);
    elements.rename.click();
    expect(send).toHaveBeenCalledTimes(1);
    await panel.handleClick(trusted, 'rename');
    expect(send).toHaveBeenLastCalledWith({
      action: 'renameChatGptLocalSlot',
      slotId: rows[0].slotId,
      label: 'Desk',
      expectedRevision: 3,
    });
    expect(elements.slot.value).toBe('');
    expect(elements.slot.options).toHaveLength(17);
    expect(elements.status.textContent).toContain('already has this label');
  });

  it.each([0, 1])(
    'checks the exact created revision on read-back, not just its duplicate label (revision %d)',
    async revision => {
      const send = vi.fn(async (request: LocalSlotRequest) =>
        request.action === 'listChatGptLocalSlots'
          ? localSlotInventory('listed', [a])
          : localSlotMutation('result-invalid')
      );
      const panel = mount(send);
      await panel.refresh();
      select('new');
      typeLabel(a.label);
      await panel.handleClick(trusted, 'create');
      const request = send.mock.calls[1][0];
      if (request.action !== 'createChatGptLocalSlot') throw new Error('wrong request');
      expect(elements.status.textContent).toContain('could not be confirmed');
      send.mockResolvedValueOnce(
        localSlotInventory('listed', [a, localSlot(request.slotId, a.label, revision)])
      );
      await panel.refresh();
      expect(elements.status.textContent).toContain(
        revision === 0 ? 'now matches' : 'does not match'
      );
      expect(send.mock.calls.map(([input]) => input.action)).toEqual([
        'listChatGptLocalSlots',
        'createChatGptLocalSlot',
        'listChatGptLocalSlots',
      ]);
    }
  );

  it('stops without dispatch if generating the new ID fails', async () => {
    vi.spyOn(crypto, 'getRandomValues').mockImplementationOnce(() => {
      throw new Error('private random source detail');
    });
    const send = vi.fn<InventorySender>(async () => localSlotInventory('listed', []));
    const panel = mount(send);
    await panel.refresh();
    select('new');
    typeLabel('Attempted');
    await panel.handleClick(trusted, 'create');
    expect(send.mock.calls).toEqual([[{ action: 'listChatGptLocalSlots' }]]);
    expect(elements.status.textContent).toContain('change did not complete');
    expect(elements.status.textContent).not.toContain('private');
  });

  it('ignores a mutation receipt after the popup closes and does not re-read', async () => {
    const receipt = Promise.withResolvers<unknown>();
    const send = vi.fn(async (request: LocalSlotRequest) =>
      request.action === 'listChatGptLocalSlots'
        ? localSlotInventory('listed', [a])
        : receipt.promise
    );
    const panel = mount(send);
    await panel.refresh();
    select(a.slotId);
    typeLabel('Changed');
    const pending = panel.handleClick(trusted, 'rename');
    window.dispatchEvent(new Event('pagehide'));
    receipt.resolve(localSlotMutation('renamed', { ...a, label: 'Changed', revision: 1 }));
    await pending;
    await panel.refresh();
    expect(send).toHaveBeenCalledTimes(2);
    expect(elements.status.textContent).toContain('Saving');
  });

  it.each(['callback error', 'synchronous throw'])(
    'fails the runtime transport closed on %s',
    async mode => {
      vi.mocked(chrome.i18n.getMessage).mockImplementation(key =>
        key === 'chatgptSlotsUnavailable' ? 'Localized read failure' : ''
      );
      vi.mocked(chrome.runtime.sendMessage).mockImplementationOnce((_message, callback) => {
        if (mode === 'synchronous throw') throw new Error('private transport detail');
        chrome.runtime.lastError = { message: 'private transport detail' };
        (callback as (receipt: unknown) => void)(localSlotInventory('listed', [a]));
        chrome.runtime.lastError = undefined;
        return undefined as never;
      });
      const panel = mount();
      await panel.refresh();
      expect(chrome.runtime.sendMessage).toHaveBeenCalledOnce();
      expect(elements.slot.disabled).toBe(true);
      expect(elements.refresh.disabled).toBe(false);
      expect(elements.status.textContent).toBe('Localized read failure');
    }
  );

  it('ignores superseded inventory and popup-close replies', async () => {
    const older = Promise.withResolvers<unknown>();
    const leaving = Promise.withResolvers<unknown>();
    const send = vi
      .fn(async () => localSlotInventory('listed', [b]))
      .mockImplementationOnce(() => older.promise as never);
    const panel = mount(send);
    const pending = panel.refresh();
    await panel.refresh();
    older.resolve(localSlotInventory('listed', [a]));
    await pending;
    expect(elements.slot.options[1].value).toBe(b.slotId);
    send.mockImplementationOnce(() => leaving.promise as never);
    const closing = panel.refresh();
    window.dispatchEvent(new Event('pagehide'));
    leaving.resolve(localSlotInventory('listed', [a]));
    await closing;
    expect(elements.slot.options).toHaveLength(1);
    expect(elements.status.textContent).toContain('Checking');
  });

  it('times out a missing runtime callback without retry and ignores its late response', async () => {
    vi.useFakeTimers();
    let callback: ((value: unknown) => void) | undefined;
    vi.mocked(chrome.runtime.sendMessage).mockImplementation((_message, reply) => {
      callback = reply as typeof callback;
      return undefined as never;
    });
    const panel = mount();
    const pending = panel.refresh();
    await vi.advanceTimersByTimeAsync(9000);
    await pending;
    callback?.(localSlotInventory('listed', [a]));
    expect(chrome.runtime.sendMessage).toHaveBeenCalledOnce();
    expect(elements.slot.disabled).toBe(true);
    expect(elements.refresh.disabled).toBe(false);
    expect(elements.status.textContent).toContain('could not be read');
  });
});
