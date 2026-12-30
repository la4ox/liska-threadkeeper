import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLAUDE_PROGRESS_ACTION,
  progressObserved,
  progressStopped,
  type ProgressCounts,
} from '../../src/lib/claude-slot-progress-contract';
import { ClaudeSlotProgress } from '../../src/popup/claude-slot-progress';

const slotA = `account-slot/1:${'a'.repeat(32)}`;
const slotB = `account-slot/1:${'b'.repeat(32)}`;
const trusted = { isTrusted: true } as Event;
const totals: ProgressCounts = {
  seedTargets: 25,
  held: 4,
  candidates: 20,
  untouched: 13,
  charged: 28,
  confirmed: 2,
  confirmedEmpty: 3,
  partial: 4,
  reserved: 1,
  uncertain: 5,
  scopeStopped: 6,
  destinationUnverified: 7,
};
const zero: ProgressCounts = {
  seedTargets: 0,
  held: 0,
  candidates: 0,
  untouched: 0,
  charged: 0,
  confirmed: 0,
  confirmedEmpty: 0,
  partial: 0,
  reserved: 0,
  uncertain: 0,
  scopeStopped: 0,
  destinationUnverified: 0,
};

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
    <select id="slot"><option value=""></option><option value="new"></option>
      <option value="${slotA}"></option><option value="${slotB}"></option></select>
    <button id="inspect" disabled></button><div id="status"></div>
    <input id="assertion" type="checkbox"><button id="start" disabled></button>`;
  const slot = document.querySelector<HTMLSelectElement>('#slot')!;
  const elements = {
    inspect: document.querySelector<HTMLButtonElement>('#inspect')!,
    status: document.querySelector<HTMLElement>('#status')!,
  };
  const assertion = document.querySelector<HTMLInputElement>('#assertion')!;
  let busy = false;
  const tool = new ClaudeSlotProgress(elements, {
    selectedSlot: () => (slot.value === slotA || slot.value === slotB ? slot.value : undefined),
    begin: () => {
      if (busy) return false;
      tool.invalidate();
      busy = true;
      tool.setDisabled(true);
      return true;
    },
    end: () => {
      busy = false;
      tool.setDisabled(false);
    },
    invalidateManualStart: () => {
      assertion.checked = false;
    },
  });
  tool.setupListeners(slot);
  tool.setDisabled(false);
  const choose = (value: string) => {
    slot.value = value;
    slot.dispatchEvent(new Event('change'));
  };
  return { tool, elements, assertion, choose };
}

type LocaleEntry = { message: string; placeholders?: Record<string, { content: string }> };

function useLocale(locale: 'en' | 'ja'): Record<string, LocaleEntry> {
  const messages = JSON.parse(
    readFileSync(`src/_locales/${locale}/messages.json`, 'utf8')
  ) as Record<string, LocaleEntry>;
  vi.mocked(chrome.i18n.getMessage).mockImplementation((key, substitutions) => {
    const entry = messages[key];
    if (!entry) return key;
    const values = typeof substitutions === 'string' ? [substitutions] : (substitutions ?? []);
    return entry.message.replace(/\$([A-Z]+)\$/gu, (_match, name: string) => {
      const content = entry.placeholders?.[name.toLowerCase()]?.content ?? '';
      return values[Number(content.slice(1)) - 1] ?? '';
    });
  });
  return messages;
}

const previousQuery = chrome.tabs.query;
beforeEach(() => {
  vi.mocked(chrome.runtime.sendMessage).mockReset();
  vi.mocked(chrome.i18n.getMessage).mockImplementation(key => key);
  chrome.tabs.query = vi.fn() as never;
});
afterEach(() => {
  chrome.tabs.query = previousQuery;
});

describe('Claude slot progress', () => {
  it('does no work on setup, accepts only a trusted click and an existing slot', async () => {
    const { tool, elements, choose } = harness();
    expect(elements.inspect.disabled).toBe(true);
    await tool.handle(trusted);
    choose('new');
    await tool.handle(trusted);
    expect(elements.inspect.disabled).toBe(true);
    choose(slotA);
    expect(elements.inspect.disabled).toBe(false);
    elements.inspect.click();
    await tool.handle(new Event('click'));
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    expect(chrome.tabs.query).not.toHaveBeenCalled();
  });

  it('sends only the selected slot, uses the lock and clears a previous assertion', async () => {
    const { tool, elements, assertion, choose } = harness();
    choose(slotA);
    assertion.checked = true;
    const pending = deferred<unknown>();
    vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(pending.promise as never);
    const action = tool.handle(trusted);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledExactlyOnceWith({
      action: CLAUDE_PROGRESS_ACTION,
      slotId: slotA,
    });
    expect(chrome.tabs.query).not.toHaveBeenCalled();
    expect(elements.inspect.disabled).toBe(true);
    expect(assertion.checked).toBe(false);
    expect(document.querySelector<HTMLButtonElement>('#start')!.disabled).toBe(true);
    await tool.handle(trusted);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledTimes(1);
    pending.resolve(progressObserved(totals, true));
    await action;
    expect(elements.inspect.disabled).toBe(false);
    expect(elements.status.textContent).toContain('claudeProgress_blocked');
    expect(elements.status.textContent).not.toContain(slotA);
    expect(chrome.i18n.getMessage).toHaveBeenCalledWith('claudeProgress_seed', ['25', '4']);
    expect(chrome.i18n.getMessage).toHaveBeenCalledWith('claudeProgress_candidates', ['20', '13']);
    expect(chrome.i18n.getMessage).toHaveBeenCalledWith('claudeProgress_charged', '28');
    expect(chrome.i18n.getMessage).toHaveBeenCalledWith('claudeProgress_outcomes', ['2', '3', '4']);
    expect(chrome.i18n.getMessage).toHaveBeenCalledWith('claudeProgress_pending', ['1', '5']);
    expect(chrome.i18n.getMessage).toHaveBeenCalledWith('claudeProgress_stops', ['6', '7']);
  });

  it.each(['slot', 'action', 'blur', 'pagehide'] as const)(
    'fences a late response after %s and clears old evidence',
    async change => {
      const { tool, elements, choose } = harness();
      choose(slotA);
      const pending = deferred<unknown>();
      vi.mocked(chrome.runtime.sendMessage).mockReturnValueOnce(pending.promise as never);
      const action = tool.handle(trusted);
      if (change === 'slot') {
        choose(slotB);
        choose(slotA);
      } else if (change === 'action') tool.invalidate();
      else window.dispatchEvent(new Event(change));
      expect(elements.status.textContent).toBe('claudeProgress_uninspected');
      pending.resolve(progressObserved(totals, true));
      await action;
      expect(elements.status.textContent).toBe('claudeProgress_uninspected');
      expect(chrome.runtime.sendMessage).toHaveBeenCalledTimes(1);
      if (change === 'pagehide') expect(elements.inspect.disabled).toBe(true);
    }
  );

  it.each([
    ['unavailable', 'claudeProgress_unavailable'],
    ['busy', 'claudeProgress_busy'],
    ['changed', 'claudeProgress_changed'],
    ['conflict', 'claudeProgress_conflict'],
    ['invalid-request', 'claudeProgress_invalidRequest'],
    ['invalid-sender', 'claudeProgress_invalidSender'],
  ] as const)('shows %s without inventing counts', async (status, key) => {
    const { tool, elements, choose } = harness();
    choose(slotA);
    vi.mocked(chrome.runtime.sendMessage).mockResolvedValueOnce(progressStopped(status) as never);
    await tool.handle(trusted);
    expect(elements.status.textContent).toBe(key);
    expect(elements.status.textContent).not.toMatch(/\d/u);
  });

  it('rejects malformed, private, hostile and failed responses without echoing them', async () => {
    const hostile = new Proxy(
      {},
      {
        ownKeys: () => {
          throw new Error('SECRET');
        },
      }
    );
    const results: unknown[] = [
      { ...progressObserved(totals, true), path: 'SECRET-PATH' },
      { ...progressObserved(totals, true), confirmed: 'SECRET-TEXT' },
      { ...progressObserved(totals, true), charged: 6 },
      hostile,
    ];
    for (const raw of results) {
      const { tool, elements, choose } = harness();
      choose(slotA);
      vi.mocked(chrome.runtime.sendMessage).mockResolvedValueOnce(raw as never);
      await tool.handle(trusted);
      expect(elements.status.textContent).toBe('claudeProgress_unavailable');
      expect(document.body.innerHTML).not.toContain('SECRET');
    }
    const { tool, elements, choose } = harness();
    choose(slotA);
    vi.mocked(chrome.runtime.sendMessage).mockRejectedValueOnce(new Error('SECRET-ERROR'));
    await tool.handle(trusted);
    expect(elements.status.textContent).toBe('claudeProgress_unavailable');
    expect(document.body.innerHTML).not.toContain('SECRET');
  });

  it.each(['en', 'ja'] as const)(
    'renders zero and populated snapshots distinctly from unavailable in %s',
    async locale => {
      const messages = useLocale(locale);
      const { tool, elements, choose } = harness();
      choose(slotA);
      vi.mocked(chrome.runtime.sendMessage).mockResolvedValueOnce(
        progressObserved(zero, false) as never
      );
      await tool.handle(trusted);
      expect(elements.status.textContent).toContain(messages.claudeProgress_notBlocked.message);
      expect(elements.status.textContent).toContain('0');
      expect(elements.status.textContent).not.toContain(
        messages.claudeProgress_unavailable.message
      );
      expect(elements.status.textContent).not.toMatch(/\$[A-Z]+\$|%/u);
      vi.mocked(chrome.runtime.sendMessage).mockResolvedValueOnce(
        progressObserved(totals, true) as never
      );
      await tool.handle(trusted);
      expect(elements.status.textContent).toContain(messages.claudeProgress_blocked.message);
      expect(elements.status.textContent).toContain('25');
      expect(elements.status.textContent).toContain('28');
      expect(elements.status.textContent).toContain('13');
      expect(elements.status.children).toHaveLength(8);
      expect(elements.status.textContent).not.toMatch(/\$[A-Z]+\$|%/u);
    }
  );
});

describe('progress markup and localization', () => {
  it('is separate from manual work and has an accessible local-only status', () => {
    const popup = new DOMParser().parseFromString(
      readFileSync('src/popup/index.html', 'utf8'),
      'text/html'
    );
    const button = popup.querySelector<HTMLButtonElement>('#inspectClaudeSlotProgressBtn')!;
    const section = button.closest('section')!;
    expect(section.closest('.catalog-tool')).not.toBeNull();
    expect(section.closest('.manual-baseline')).toBeNull();
    expect(section.querySelector('.manual-baseline')).toBeNull();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-describedby')).toBe(
      'claudeSlotProgressHelp claudeSlotProgressStatus'
    );
    expect(
      section.querySelector('#claudeSlotProgressStatus[role="status"][aria-live="polite"]')
    ).not.toBeNull();
    expect(section.textContent).toContain('No Claude tab is needed');
    expect(section.textContent?.replace(/\s+/gu, ' ')).toContain('no work is started');
  });

  it('ships matching nonempty fixed messages in both locales', () => {
    const en = useLocale('en');
    const ja = useLocale('ja');
    const keys = Object.keys(en)
      .filter(key => key.startsWith('claudeProgress_'))
      .sort();
    expect(
      Object.keys(ja)
        .filter(key => key.startsWith('claudeProgress_'))
        .sort()
    ).toEqual(keys);
    for (const key of keys) {
      expect(en[key].message).toBeTruthy();
      expect(ja[key].message).toBeTruthy();
    }
    expect(en.claudeProgress_candidates.message).toContain('may overlap earlier copies');
    expect(en.claudeProgress_pending.message).toContain('in flight or unknown');
    expect(en.claudeProgress_notBlocked.message).toContain('not permission to start');
    expect(en.claudeProgress_notBlocked.message).toContain('proof that work is pending');
    expect(en.claudeProgress_blocked.message).toContain('destination settings');
  });
});
