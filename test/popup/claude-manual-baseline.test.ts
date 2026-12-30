import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  manualReceipt,
  MANUAL_ACTION,
  MANUAL_ASSERTION,
} from '../../src/lib/claude-manual-contract';
import { sendMessage } from '../../src/lib/messaging';
import { ClaudeManualBaseline } from '../../src/popup/claude-manual-baseline';

vi.mock('../../src/lib/messaging', () => ({ sendMessage: vi.fn() }));

const slotA = `account-slot/1:${'a'.repeat(32)}`;
const slotB = `account-slot/1:${'b'.repeat(32)}`;
const source = {
  tabId: 17,
  windowId: 3,
  url: 'https://claude.ai/chat/11111111-1111-4111-8111-111111111111',
};
const tab = () => ({ id: source.tabId, windowId: source.windowId, url: source.url, active: true });
const trusted = { isTrusted: true } as Event;

function mockEvent<T>() {
  const listeners = new Set<T>();
  return {
    addListener: (listener: T) => listeners.add(listener),
    removeListener: (listener: T) => listeners.delete(listener),
    emit: (invoke: (listener: T) => void) => listeners.forEach(invoke),
  };
}

type Updated = (id: number, info: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) => void;
type Activated = (info: chrome.tabs.TabActiveInfo) => void;
type Removed = (id: number, info: chrome.tabs.TabRemoveInfo) => void;
type Focused = (windowId: number) => void;
let updated: ReturnType<typeof mockEvent<Updated>>;
let activated: ReturnType<typeof mockEvent<Activated>>;
let removed: ReturnType<typeof mockEvent<Removed>>;
let focused: ReturnType<typeof mockEvent<Focused>>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function harness() {
  document.body.innerHTML = `
    <select id="slot"><option value=""></option><option value="${slotA}"></option>
      <option value="${slotB}"></option></select>
    <button id="inspect"></button><input type="checkbox" id="confirmation">
    <button id="start"></button><button id="recover"></button><p id="status"></p>`;
  const slot = document.querySelector<HTMLSelectElement>('#slot')!;
  const elements = {
    inspect: document.querySelector<HTMLButtonElement>('#inspect')!,
    start: document.querySelector<HTMLButtonElement>('#start')!,
    recover: document.querySelector<HTMLButtonElement>('#recover')!,
    confirmation: document.querySelector<HTMLInputElement>('#confirmation')!,
    status: document.querySelector<HTMLElement>('#status')!,
  };
  let busy = false;
  const tool = new ClaudeManualBaseline(elements, {
    selectedSlot: () => (slot.value === slotA || slot.value === slotB ? slot.value : undefined),
    begin: () => {
      if (busy) return false;
      busy = true;
      tool.setDisabled(true);
      return true;
    },
    end: () => {
      busy = false;
      tool.setDisabled(false);
    },
  });
  tool.setupListeners(slot);
  tool.setDisabled(false);
  const choose = (value: string) => {
    slot.value = value;
    slot.dispatchEvent(new Event('change'));
  };
  const confirm = () => {
    elements.confirmation.checked = true;
    elements.confirmation.dispatchEvent(new Event('change'));
  };
  return { tool, slot, elements, choose, confirm };
}

beforeEach(() => {
  vi.mocked(sendMessage).mockReset();
  chrome.tabs.query = vi.fn(async () => [tab()]) as never;
  updated = mockEvent<Updated>();
  activated = mockEvent<Activated>();
  removed = mockEvent<Removed>();
  focused = mockEvent<Focused>();
  Object.assign(chrome.tabs, { onUpdated: updated, onActivated: activated, onRemoved: removed });
  Object.assign(chrome, { windows: { onFocusChanged: focused } });
});

describe('manual baseline popup', () => {
  it('opens and reopens without dispatch, requires an explicit existing slot, and rejects synthetic clicks', async () => {
    const first = harness();
    expect(first.elements.inspect.disabled).toBe(true);
    await first.tool.handle(trusted, 'inspect');
    first.choose(slotA);
    first.elements.inspect.click();
    first.elements.start.click();
    first.elements.recover.click();
    await first.tool.handle(new Event('click'), 'inspect');
    expect(sendMessage).not.toHaveBeenCalled();
    const reopened = harness();
    expect(reopened.elements.inspect.disabled).toBe(true);
    expect(reopened.elements.start.disabled).toBe(true);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('requires eligible inspection and a fresh confirmation; one trusted click sends exactly one start', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await tool.handle(trusted, 'inspect');
    expect(sendMessage).toHaveBeenNthCalledWith(1, {
      action: MANUAL_ACTION,
      command: 'inspect',
      slotId: slotA,
      source,
    });
    expect(elements.start.disabled).toBe(true);
    await tool.handle(trusted, 'start');
    expect(sendMessage).toHaveBeenCalledTimes(1);
    confirm();
    expect(elements.start.disabled).toBe(false);
    elements.start.click(); // a synthetic DOM click cannot start work
    expect(sendMessage).toHaveBeenCalledTimes(1);
    const pending = deferred<unknown>();
    vi.mocked(sendMessage).mockReturnValueOnce(pending.promise as never);
    const running = tool.handle(trusted, 'start');
    expect(chrome.tabs.query).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(2));
    expect(sendMessage).toHaveBeenNthCalledWith(2, {
      action: MANUAL_ACTION,
      command: 'start',
      slotId: slotA,
      source,
      assertion: MANUAL_ASSERTION,
    });
    expect(elements.start.disabled).toBe(true);
    expect(elements.inspect.disabled).toBe(true);
    expect(elements.recover.disabled).toBe(true);
    await tool.handle(trusted, 'start');
    pending.resolve(manualReceipt('confirmed', 1, 3));
    await running;
    expect(sendMessage).toHaveBeenCalledTimes(2);
    expect(elements.confirmation.checked).toBe(false);
    expect(elements.start.disabled).toBe(true);
  });

  it.each(['eligible', 'reserved'] as const)(
    'invalidates prior %s start authority while retaining any recovery access',
    async state => {
      const { tool, elements, choose, confirm } = harness();
      choose(slotA);
      vi.mocked(sendMessage).mockResolvedValueOnce(
        (state === 'reserved' ? manualReceipt('reserved', 1) : manualReceipt('eligible')) as never
      );
      await tool.handle(trusted, 'inspect');
      confirm();
      expect(elements.start.disabled).toBe(false);
      tool.invalidateStartAuthorization();
      expect(elements.confirmation.checked).toBe(false);
      expect(elements.confirmation.disabled).toBe(true);
      expect(elements.start.disabled).toBe(true);
      expect(elements.recover.disabled).toBe(state !== 'reserved');
      confirm(); // A programmatic confirmation cannot resurrect the old inspection.
      await tool.handle(trusted, 'start');
      expect(sendMessage).toHaveBeenCalledTimes(1);
      expect(elements.start.disabled).toBe(true);
      if (state === 'reserved') {
        vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('unknown', 1) as never);
        await tool.handle(trusted, 'recover');
        expect(sendMessage).toHaveBeenLastCalledWith({
          action: MANUAL_ACTION,
          command: 'recover',
          slotId: slotA,
          source,
        });
        expect(elements.recover.disabled).toBe(false);
      }
    }
  );

  it('initiates the active source query in the click task and freezes the selected slot', async () => {
    const { tool, choose } = harness();
    choose(slotA);
    const query = deferred<chrome.tabs.Tab[]>();
    chrome.tabs.query = vi.fn(() => query.promise) as never;
    const action = tool.handle(trusted, 'inspect');
    expect(chrome.tabs.query).toHaveBeenCalledWith({ active: true, currentWindow: true });
    choose(slotB);
    query.resolve([tab() as chrome.tabs.Tab]);
    await action;
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('sends nothing for a missing or changed Claude source and requires a new inspection', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    chrome.tabs.query = vi.fn(async () => [{ ...tab(), url: 'https://example.com/' }]) as never;
    await tool.handle(trusted, 'inspect');
    expect(elements.status.textContent).toBe('manualBaselineSourceRequired');
    expect(sendMessage).not.toHaveBeenCalled();
    chrome.tabs.query = vi.fn(async () => [tab()]) as never;
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    chrome.tabs.query = vi.fn(async () => [{ ...tab(), id: 18 }]) as never;
    await tool.handle(trusted, 'start');
    expect(elements.status.textContent).toBe('manualBaselineSourceChanged');
    expect(elements.start.disabled).toBe(true);
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('treats zero eligible as a no-op even if confirmation is changed programmatically', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('none') as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    await tool.handle(trusted, 'start');
    expect(elements.start.disabled).toBe(true);
    expect(elements.status.textContent).toContain('manualBaselineStateNone');
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('cancels before dispatch on popup loss and never retries a lost dispatched response', async () => {
    const first = harness();
    first.choose(slotA);
    const query = deferred<chrome.tabs.Tab[]>();
    chrome.tabs.query = vi.fn(() => query.promise) as never;
    const inspecting = first.tool.handle(trusted, 'inspect');
    window.dispatchEvent(new Event('pagehide'));
    query.resolve([tab() as chrome.tabs.Tab]);
    await inspecting;
    expect(sendMessage).not.toHaveBeenCalled();

    const second = harness();
    second.choose(slotA);
    chrome.tabs.query = vi.fn(async () => [tab()]) as never;
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await second.tool.handle(trusted, 'inspect');
    second.confirm();
    const lost = deferred<unknown>();
    vi.mocked(sendMessage).mockReturnValueOnce(lost.promise as never);
    const starting = second.tool.handle(trusted, 'start');
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(2));
    window.dispatchEvent(new Event('pagehide'));
    lost.reject(new Error('private provider error'));
    await starting;
    const reopened = harness();
    expect(reopened.elements.start.disabled).toBe(true);
    expect(sendMessage).toHaveBeenCalledTimes(2);
    expect(document.body.textContent).not.toContain('private provider error');
  });

  it('resumes a durable reserved attempt only after reopen, strict inspection and a fresh assertion', async () => {
    const first = harness();
    first.choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await first.tool.handle(trusted, 'inspect');
    first.confirm();
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error('response lost'));
    await first.tool.handle(trusted, 'start');
    expect(sendMessage).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event('pagehide'));

    const reopened = harness();
    reopened.choose(slotA);
    expect(sendMessage).toHaveBeenCalledTimes(2);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
    await reopened.tool.handle(trusted, 'inspect');
    expect(reopened.elements.confirmation.checked).toBe(false);
    expect(reopened.elements.confirmation.disabled).toBe(false);
    expect(reopened.elements.start.disabled).toBe(true);
    await reopened.tool.handle(trusted, 'start');
    expect(sendMessage).toHaveBeenCalledTimes(3);
    reopened.confirm();
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('confirmed', 1, 3) as never);
    await reopened.tool.handle(trusted, 'start');
    expect(sendMessage).toHaveBeenCalledTimes(4);
    expect(sendMessage).toHaveBeenLastCalledWith({
      action: MANUAL_ACTION,
      command: 'start',
      slotId: slotA,
      source,
      assertion: MANUAL_ASSERTION,
    });
    expect(reopened.elements.start.disabled).toBe(true);
    expect(reopened.elements.confirmation.checked).toBe(false);
  });

  it('treats send failure as uncertain and recover as a distinct explicit non-start command', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error('private provider error'));
    await tool.handle(trusted, 'start');
    expect(elements.status.textContent).toBe('manualBaselineLost');
    expect(elements.start.disabled).toBe(true);
    expect(elements.recover.disabled).toBe(false);
    elements.recover.click(); // a synthetic DOM click cannot recover work either
    expect(sendMessage).toHaveBeenCalledTimes(2);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('unknown', 1) as never);
    await tool.handle(trusted, 'recover');
    expect(sendMessage).toHaveBeenLastCalledWith({
      action: MANUAL_ACTION,
      command: 'recover',
      slotId: slotA,
      source,
    });
    expect(elements.start.disabled).toBe(true);
    expect(elements.recover.disabled).toBe(false);
    expect(document.body.textContent).not.toContain('private provider error');
  });

  it.each(['eligible', 'reserved'] as const)(
    'requires a fresh inspection after recover or start even if another reply says %s',
    async state => {
      const { tool, elements, choose, confirm } = harness();
      choose(slotA);
      vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('unknown', 1) as never);
      await tool.handle(trusted, 'inspect');
      const startable =
        state === 'reserved' ? manualReceipt('reserved', 1) : manualReceipt('eligible');
      vi.mocked(sendMessage).mockResolvedValueOnce(startable as never);
      await tool.handle(trusted, 'recover');
      expect(elements.start.disabled).toBe(true);
      expect(elements.confirmation.disabled).toBe(true);
      vi.mocked(sendMessage).mockResolvedValueOnce(startable as never);
      await tool.handle(trusted, 'inspect');
      confirm();
      vi.mocked(sendMessage).mockResolvedValueOnce(startable as never);
      await tool.handle(trusted, 'start');
      expect(elements.start.disabled).toBe(true);
      expect(elements.confirmation.disabled).toBe(true);
      expect(elements.confirmation.checked).toBe(false);
    }
  );

  it.each(['navigation', 'activation', 'removal', 'focus', 'slot'])(
    'clears a reserved inspection and assertion on %s change',
    async change => {
      const { tool, elements, choose, confirm } = harness();
      choose(slotA);
      vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
      await tool.handle(trusted, 'inspect');
      confirm();
      expect(elements.start.disabled).toBe(false);
      if (change === 'navigation')
        updated.emit(listener =>
          listener(source.tabId, { status: 'loading' }, tab() as chrome.tabs.Tab)
        );
      else if (change === 'activation')
        activated.emit(listener => listener({ tabId: 18, windowId: source.windowId }));
      else if (change === 'removal')
        removed.emit(listener =>
          listener(source.tabId, { windowId: source.windowId, isWindowClosing: false })
        );
      else if (change === 'focus') focused.emit(listener => listener(source.windowId + 1));
      else choose(slotB);
      expect(elements.confirmation.checked).toBe(false);
      expect(elements.start.disabled).toBe(true);
      await tool.handle(trusted, 'start');
      expect(sendMessage).toHaveBeenCalledTimes(1);
    }
  );

  it('invalidates a pending resume before dispatch when the source changes, even if it returns', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    const query = deferred<chrome.tabs.Tab[]>();
    chrome.tabs.query = vi.fn(() => query.promise) as never;
    const starting = tool.handle(trusted, 'start');
    activated.emit(listener => listener({ tabId: 18, windowId: source.windowId }));
    query.resolve([tab() as chrome.tabs.Tab]);
    await starting;
    expect(sendMessage).toHaveBeenCalledTimes(1);
    expect(elements.start.disabled).toBe(true);
    expect(elements.confirmation.checked).toBe(false);
  });

  it('ignores a late response after source navigation without redispatching', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    const pending = deferred<unknown>();
    vi.mocked(sendMessage).mockReturnValueOnce(pending.promise as never);
    const starting = tool.handle(trusted, 'start');
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(2));
    updated.emit(listener =>
      listener(source.tabId, { status: 'loading' }, tab() as chrome.tabs.Tab)
    );
    pending.resolve(manualReceipt('eligible'));
    await starting;
    expect(elements.status.textContent).toBe('manualBaselineContextInvalidated');
    expect(elements.confirmation.checked).toBe(false);
    expect(elements.start.disabled).toBe(true);
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it('does not invalidate the selected context for an unrelated tab update', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    updated.emit(listener => listener(999, { status: 'loading' }, tab() as chrome.tabs.Tab));
    expect(elements.confirmation.checked).toBe(true);
    expect(elements.start.disabled).toBe(false);
  });

  it('invalidates a pending resume when the selected slot changes away and back', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    const query = deferred<chrome.tabs.Tab[]>();
    chrome.tabs.query = vi.fn(() => query.promise) as never;
    const starting = tool.handle(trusted, 'start');
    choose(slotB);
    choose(slotA);
    query.resolve([tab() as chrome.tabs.Tab]);
    await starting;
    expect(elements.confirmation.checked).toBe(false);
    expect(elements.start.disabled).toBe(true);
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('fails closed if changes to the active Claude source cannot be watched', async () => {
    Object.assign(chrome.tabs, { onUpdated: undefined });
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('reserved', 1) as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    await tool.handle(trusted, 'start');
    await tool.handle(trusted, 'recover');
    expect(elements.status.textContent).toContain('manualBaselineWatchUnavailable');
    expect(elements.start.disabled).toBe(true);
    expect(elements.recover.disabled).toBe(true);
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('retains the inspected source snapshot even if the returned tab object later changes', async () => {
    const { tool, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    const query = deferred<chrome.tabs.Tab[]>();
    chrome.tabs.query = vi.fn(() => query.promise) as never;
    const pending = deferred<unknown>();
    vi.mocked(sendMessage).mockReturnValueOnce(pending.promise as never);
    const starting = tool.handle(trusted, 'start');
    const selectedTab = tab();
    query.resolve([selectedTab as chrome.tabs.Tab]);
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(2));
    selectedTab.url = 'https://example.com/private';
    expect(vi.mocked(sendMessage).mock.lastCall![0]).toEqual({
      action: MANUAL_ACTION,
      command: 'start',
      slotId: slotA,
      source,
      assertion: MANUAL_ASSERTION,
    });
    pending.resolve(manualReceipt('confirmed', 1, 3));
    await starting;
  });

  it.each([
    ['none', manualReceipt('none'), false, 'manualBaselineStateNone'],
    ['eligible', manualReceipt('eligible'), false, 'manualBaselineStateEligible'],
    ['reserved', manualReceipt('reserved', 1), true, 'manualBaselineStateReserved'],
    ['in-flight', manualReceipt('in-flight', 1), true, 'manualBaselineStateInFlight'],
    ['confirmed', manualReceipt('confirmed', 1, 3), false, 'manualBaselineStateConfirmed'],
    [
      'unmatched reservation',
      manualReceipt('destination-unverified', 1),
      false,
      'manualBaselineStateDestinationUnverified',
    ],
    [
      'unmatched empty capture',
      manualReceipt('destination-unverified', 1, 2),
      false,
      'manualBaselineStateDestinationUnverified',
    ],
    [
      'unmatched capture',
      manualReceipt('destination-unverified', 1, 3),
      false,
      'manualBaselineStateDestinationUnverified',
    ],
    [
      'confirmed-empty',
      manualReceipt('confirmed-empty', 1, 2),
      false,
      'manualBaselineStateConfirmedEmpty',
    ],
    ['partial', manualReceipt('partial', 1, 1), false, 'manualBaselineStatePartial'],
    ['scope-stopped', manualReceipt('scope-stopped', 1), false, 'manualBaselineStateScopeStopped'],
    ['unknown', manualReceipt('unknown', 1), true, 'manualBaselineStateUnknown'],
    ['stopped', manualReceipt('stopped'), false, 'manualBaselineStateStopped'],
    [
      'stopped with charged owner',
      manualReceipt('stopped', 1, 1),
      false,
      'manualBaselineStateStopped',
    ],
  ])(
    'renders only fixed %s receipt fields and safe controls',
    async (_name, receipt, recoverable, key) => {
      const { tool, elements, choose, confirm } = harness();
      choose(slotA);
      vi.mocked(sendMessage).mockResolvedValueOnce(receipt as never);
      await tool.handle(trusted, 'inspect');
      expect(elements.status.textContent).toBe(`${key} manualBaselineReceipt`);
      expect(chrome.i18n.getMessage).toHaveBeenCalledWith('manualBaselineReceipt', [
        String(receipt.charged),
        String(receipt.verifiedArtifacts),
      ]);
      expect(elements.recover.disabled).toBe(!recoverable);
      expect(elements.start.disabled).toBe(true);
      if (receipt.state === 'eligible' || receipt.state === 'reserved') {
        confirm();
        expect(elements.start.disabled).toBe(false);
      } else {
        expect(elements.confirmation.disabled).toBe(true);
      }
    }
  );

  it('rejects private fields and invalid or hostile responses without echoing them', async () => {
    for (const privateField of ['digest', 'id', 'url', 'path', 'error', 'title', 'content']) {
      const { tool, elements, choose } = harness();
      choose(slotA);
      vi.mocked(sendMessage).mockResolvedValueOnce({
        ...manualReceipt('eligible'),
        [privateField]: 'SECRET-PRIVATE-VALUE',
      } as never);
      await tool.handle(trusted, 'inspect');
      expect(elements.status.textContent).toBe('manualBaselineUnavailable');
      expect(elements.start.disabled).toBe(true);
      expect(document.body.textContent).not.toContain('SECRET-PRIVATE-VALUE');
      expect(Object.keys(vi.mocked(sendMessage).mock.lastCall![0]).sort()).toEqual([
        'action',
        'command',
        'slotId',
        'source',
      ]);
    }
    const { tool, elements, choose } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(
      new Proxy(
        {},
        {
          ownKeys: () => {
            throw Error('SECRET');
          },
        }
      ) as never
    );
    await tool.handle(trusted, 'inspect');
    expect(elements.status.textContent).toBe('manualBaselineUnavailable');
    expect(document.body.textContent).not.toContain('SECRET');
  });

  it('rejects a private or malformed start receipt as uncertain without exposing it or retrying', async () => {
    const { tool, elements, choose, confirm } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('eligible') as never);
    await tool.handle(trusted, 'inspect');
    confirm();
    vi.mocked(sendMessage).mockResolvedValueOnce({
      ...manualReceipt('confirmed', 1, 3),
      capturePath: 'SECRET-PATH',
    } as never);
    await tool.handle(trusted, 'start');
    expect(elements.status.textContent).toBe('manualBaselineLost');
    expect(elements.start.disabled).toBe(true);
    expect(elements.recover.disabled).toBe(false);
    expect(document.body.innerHTML).not.toContain('SECRET-PATH');
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it('retains recovery access when a subsequent inspection fails, and resets it on slot change', async () => {
    const { tool, elements, choose } = harness();
    choose(slotA);
    vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('unknown', 1) as never);
    await tool.handle(trusted, 'inspect');
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error('not shown'));
    await tool.handle(trusted, 'inspect');
    expect(elements.recover.disabled).toBe(false);
    choose(slotB);
    expect(elements.recover.disabled).toBe(true);
    expect(elements.confirmation.checked).toBe(false);
    expect(elements.status.textContent).toBe('manualBaselineUninspected');
  });
});

describe('manual baseline popup markup and locales', () => {
  it('stays in the scrollable archive tool with labels, descriptions, status and keyboard order', () => {
    const popup = new DOMParser().parseFromString(
      readFileSync('src/popup/index.html', 'utf8'),
      'text/html'
    );
    const block = popup.querySelector('.catalog-tool .manual-baseline')!;
    expect(block.closest('#settingsPanel.settings .archive-tools')).not.toBeNull();
    expect(block.querySelector('h4[id="claudeManualBaselineHeading"]')).not.toBeNull();
    expect(block.getAttribute('aria-labelledby')).toBe('claudeManualBaselineHeading');
    expect(block.querySelector('label[for="claudeManualBaselineConfirmation"]')).not.toBeNull();
    expect(
      block.querySelector('#claudeManualBaselineStatus[role="status"][aria-live="polite"]')
    ).not.toBeNull();
    expect([...block.querySelectorAll('button, input')].map(node => node.id)).toEqual([
      'inspectClaudeManualBaselineBtn',
      'claudeManualBaselineConfirmation',
      'startClaudeManualBaselineBtn',
      'recoverClaudeManualBaselineBtn',
    ]);
    for (const node of block.querySelectorAll('button, input')) {
      expect(node.hasAttribute('disabled')).toBe(true);
      for (const id of node.getAttribute('aria-describedby')!.split(' '))
        expect(block.querySelector(`#${id}`)).not.toBeNull();
    }
    expect(block.textContent).toContain('Batch size: one');
    expect(block.textContent).toContain('never retries');
    const disclosure = block.querySelector('#claudeManualBaselineDisclosure')!;
    const confirmation = block.querySelector('#claudeManualBaselineConfirmation')!;
    expect(
      disclosure.compareDocumentPosition(confirmation) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    for (const id of ['claudeManualBaselineConfirmation', 'startClaudeManualBaselineBtn']) {
      expect(block.querySelector(`#${id}`)?.getAttribute('aria-describedby')).toContain(
        'claudeManualBaselineDisclosure'
      );
    }
    for (const fragment of [
      'one structured Claude detail request',
      'charge one read',
      'scope check later stops',
      'After the response headers arrive, the workspace is checked',
      'body is read, staged, or written',
      'raw and manifest',
      'canonical',
      'Obsidian',
      'verified by readback',
      'No attachments are fetched',
      'no Markdown or File output',
    ])
      expect(disclosure.textContent?.replace(/\s+/gu, ' ')).toContain(fragment);
    const css = readFileSync('src/popup/styles.css', 'utf8');
    expect(css).toMatch(/\.settings\s*\{[^}]*overflow-y:\s*auto/su);
    expect(css).toMatch(/\.actions\s*\{[^}]*flex-shrink:\s*0/su);
  });

  it('ships the same nonempty EN and JA messages, including every fixed state', () => {
    const locales = ['en', 'ja'].map(
      locale =>
        JSON.parse(readFileSync(`src/_locales/${locale}/messages.json`, 'utf8')) as Record<
          string,
          { message: string }
        >
    );
    const keys = Object.keys(locales[0])
      .filter(key => key.startsWith('manualBaseline'))
      .sort();
    expect(
      Object.keys(locales[1])
        .filter(key => key.startsWith('manualBaseline'))
        .sort()
    ).toEqual(keys);
    for (const locale of locales) for (const key of keys) expect(locale[key].message).toBeTruthy();
    for (const fragment of [
      '構造化された Claude の詳細リクエスト',
      '1 回分の読み取り枠',
      'レスポンスヘッダーを受け取った後',
      '本文の読み取り・一時保存・書き込みの前',
      'raw と manifest',
      'canonical',
      'Obsidian',
      '読み戻して検証',
      '添付ファイルは取得せず',
      'Markdown や File 出力',
    ])
      expect(locales[1].manualBaselineDisclosure.message).toContain(fragment);
  });

  it.each(['en', 'ja'])('renders an honest zero-work receipt in %s', async locale => {
    const messages = JSON.parse(
      readFileSync(`src/_locales/${locale}/messages.json`, 'utf8')
    ) as Record<string, { message: string; placeholders?: Record<string, { content: string }> }>;
    vi.mocked(chrome.i18n.getMessage).mockImplementation((key, substitutions) => {
      const entry = messages[key];
      if (!entry) return key;
      const values = typeof substitutions === 'string' ? [substitutions] : (substitutions ?? []);
      return entry.message.replace(/\$([A-Z]+)\$/gu, (_whole, name: string) => {
        const content = entry.placeholders?.[name.toLowerCase()]?.content ?? '';
        return values[Number(content.slice(1)) - 1] ?? '';
      });
    });
    try {
      const { tool, elements, choose } = harness();
      choose(slotA);
      vi.mocked(sendMessage).mockResolvedValueOnce(manualReceipt('none') as never);
      await tool.handle(trusted, 'inspect');
      expect(elements.status.textContent).toContain(messages.manualBaselineStateNone.message);
      expect(elements.status.textContent).not.toMatch(/\$[A-Z]+\$/u);
      expect(elements.status.textContent).toContain('0');
      expect(elements.start.disabled).toBe(true);
    } finally {
      vi.mocked(chrome.i18n.getMessage).mockImplementation(key => key);
    }
  });

  it.each(['en', 'ja'])(
    'renders two verified artifacts as a complete empty outcome in %s',
    async locale => {
      const messages = JSON.parse(
        readFileSync(`src/_locales/${locale}/messages.json`, 'utf8')
      ) as Record<string, { message: string; placeholders?: Record<string, { content: string }> }>;
      vi.mocked(chrome.i18n.getMessage).mockImplementation((key, substitutions) => {
        const entry = messages[key];
        if (!entry) return key;
        const values = typeof substitutions === 'string' ? [substitutions] : (substitutions ?? []);
        return entry.message.replace(/\$([A-Z]+)\$/gu, (_whole, name: string) => {
          const content = entry.placeholders?.[name.toLowerCase()]?.content ?? '';
          return values[Number(content.slice(1)) - 1] ?? '';
        });
      });
      try {
        const { tool, elements, choose } = harness();
        choose(slotA);
        vi.mocked(sendMessage).mockResolvedValueOnce(
          manualReceipt('confirmed-empty', 1, 2) as never
        );
        await tool.handle(trusted, 'inspect');
        expect(elements.status.textContent).toContain(
          messages.manualBaselineStateConfirmedEmpty.message
        );
        expect(elements.status.textContent).toContain('2');
        expect(elements.status.textContent).not.toMatch(/2 of 3|3 件中 2|partial|部分的/iu);
        expect(elements.start.disabled).toBe(true);
      } finally {
        vi.mocked(chrome.i18n.getMessage).mockImplementation(key => key);
      }
    }
  );
});
