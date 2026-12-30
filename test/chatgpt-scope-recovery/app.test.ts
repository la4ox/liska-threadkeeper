// @vitest-environment node
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { localSlot, SLOT_PREFIX } from '../../src/lib/chatgpt-local-slot-contract';
import { exactScopeRecoveryPage, ScopeRecoveryPage } from '../../src/chatgpt-scope-recovery/app';
import {
  listScopeRecoverySlots,
  prepareScopeRecoveryBytes,
  SCOPE_RECOVERY_PAGE,
  type ScopeRecoveryStop,
} from '../../src/chatgpt-scope-recovery/contract';

vi.mock('../../src/chatgpt-scope-recovery/contract', () => ({
  SCOPE_RECOVERY_PAGE: 'src/chatgpt-scope-recovery/index.html',
  listScopeRecoverySlots: vi.fn(),
  prepareScopeRecoveryBytes: vi.fn(),
}));

const html = readFileSync(
  new URL('../../src/chatgpt-scope-recovery/index.html', import.meta.url),
  'utf8'
);
const css = readFileSync(
  new URL('../../src/chatgpt-scope-recovery/styles.css', import.meta.url),
  'utf8'
);
const origin = 'https://liska-extension.test/';
const trusted = { isTrusted: true };
const untrusted = { isTrusted: false };
const slots = [
  localSlot(SLOT_PREFIX + '0'.repeat(26) + 'abc111', 'Same label', 2),
  localSlot(SLOT_PREFIX + '1'.repeat(26) + 'abc222', 'Same label', 17),
];
const bytes = new TextEncoder().encode('{"synthetic":true}');

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function page(suffix = '') {
  const dom = new JSDOM(html, { url: origin + SCOPE_RECOVERY_PAGE + suffix });
  const document = dom.window.document;
  const app = new ScopeRecoveryPage(document);
  const slot = document.querySelector<HTMLSelectElement>('#scope-recovery-slot')!;
  const consent = document.querySelector<HTMLInputElement>('#scope-recovery-consent')!;
  const prepare = document.querySelector<HTMLButtonElement>('#scope-recovery-prepare')!;
  const save = document.querySelector<HTMLButtonElement>('#scope-recovery-save')!;
  const inventory = document.querySelector<HTMLElement>('#scope-recovery-inventory')!;
  const preparation = document.querySelector<HTMLElement>('#scope-recovery-preparation')!;
  const download = document.querySelector<HTMLElement>('#scope-recovery-download')!;
  const choose = (index = '0') => {
    slot.value = index;
    slot.dispatchEvent(new dom.window.Event('change'));
  };
  const acknowledge = (checked = true) => {
    consent.checked = checked;
    consent.dispatchEvent(new dom.window.Event('change'));
  };
  const dispose = () => {
    app.dispose();
    dom.window.close();
  };
  return {
    dom,
    document,
    app,
    slot,
    consent,
    prepare,
    save,
    inventory,
    preparation,
    download,
    choose,
    acknowledge,
    dispose,
  };
}

async function mounted() {
  const t = page();
  await vi.waitFor(() => expect(t.slot.options).toHaveLength(3));
  return t;
}

beforeEach(() => {
  vi.mocked(chrome.runtime.getURL).mockImplementation(path => origin + path);
  Object.defineProperty(chrome.i18n, 'getUILanguage', { value: () => 'en', configurable: true });
  vi.mocked(listScopeRecoverySlots).mockReset().mockResolvedValue(slots);
  vi.mocked(prepareScopeRecoveryBytes).mockReset().mockResolvedValue({ bytes });
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:synthetic-private');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.mocked(chrome.downloads.download).mockImplementation(() => {});
  vi.mocked(chrome.downloads.search).mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ChatGPT private scope recovery page', () => {
  it.each(['?variant=1', '#variant'])('does not read inventory at URL variant %s', async suffix => {
    const t = page(suffix);
    try {
      await Promise.resolve();
      expect(listScopeRecoverySlots).not.toHaveBeenCalled();
      expect(t.slot.disabled).toBe(true);
      expect(t.prepare.disabled).toBe(true);
      expect(t.save.disabled).toBe(true);
    } finally {
      t.dispose();
    }
  });

  it('rejects a page that is not its own top-level window', () => {
    const foreign = {
      top: {},
      location: { href: origin + SCOPE_RECOVERY_PAGE },
    } as unknown as Window;
    expect(exactScopeRecoveryPage(foreign)).toBe(false);
  });

  it('requires an explicit selection, acknowledgement and separate trusted actions', async () => {
    const t = await mounted();
    try {
      expect(t.slot.value).toBe('');
      expect(t.consent.checked).toBe(false);
      expect(t.prepare.disabled).toBe(true);
      expect(t.save.disabled).toBe(true);
      expect(prepareScopeRecoveryBytes).not.toHaveBeenCalled();
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      t.choose('1');
      expect(t.prepare.disabled).toBe(true);
      t.acknowledge();
      expect(t.prepare.disabled).toBe(false);
      t.prepare.click();
      await t.app.prepare(untrusted);
      expect(prepareScopeRecoveryBytes).not.toHaveBeenCalled();
      t.app.save(trusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      await t.app.prepare(trusted);
      expect(prepareScopeRecoveryBytes).toHaveBeenCalledExactlyOnceWith(slots[1].slotId, 17);
      expect(t.preparation.textContent).toContain('Nothing has been saved');
      expect(t.save.disabled).toBe(false);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      t.save.click();
      t.app.save(untrusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      t.app.save(trusted);
      expect(chrome.downloads.download).toHaveBeenCalledOnce();
      expect(chrome.downloads.download).toHaveBeenCalledWith(
        {
          url: 'blob:synthetic-private',
          filename: 'liska-chatgpt-scope-recovery.json',
          saveAs: true,
          conflictAction: 'uniquify',
        },
        expect.any(Function)
      );
      expect(t.download.textContent).toContain('not yet confirmed saved');
      expect(t.save.disabled).toBe(true);
      expect(t.slot.disabled).toBe(true);
      expect(t.consent.disabled).toBe(true);
      expect(t.consent.checked).toBe(false);
      t.app.save(trusted);
      expect(chrome.downloads.download).toHaveBeenCalledOnce();
      expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
      expect(chrome.storage.local.get).not.toHaveBeenCalled();
    } finally {
      t.dispose();
    }
  });

  it('shows only disambiguated labels and opaque option indices, not slot IDs', async () => {
    const t = await mounted();
    try {
      expect(t.slot.options[1].textContent).toBe('Same label · abc111');
      expect(t.slot.options[2].textContent).toBe('Same label · abc222');
      expect(t.slot.options[1].value).toBe('0');
      expect(t.slot.options[2].value).toBe('1');
      for (const slot of slots) expect(t.dom.serialize()).not.toContain(slot.slotId);
    } finally {
      t.dispose();
    }
  });

  it('distinguishes no slots from unavailable inventory', async () => {
    vi.mocked(listScopeRecoverySlots)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('private error'));
    const empty = page();
    const failed = page();
    try {
      await vi.waitFor(() =>
        expect(empty.inventory.textContent).toContain('No existing ChatGPT slots')
      );
      await vi.waitFor(() =>
        expect(failed.inventory.textContent).toContain('inventory is unavailable')
      );
      expect(empty.slot.disabled).toBe(true);
      expect(failed.slot.disabled).toBe(true);
      expect(failed.dom.serialize()).not.toContain('private error');
    } finally {
      empty.dispose();
      failed.dispose();
    }
  });

  it('discards late preparation and ready bytes after selection or consent changes', async () => {
    const t = await mounted();
    try {
      const late = deferred<{ bytes: Uint8Array }>();
      vi.mocked(prepareScopeRecoveryBytes).mockReturnValueOnce(late.promise);
      t.choose();
      t.acknowledge();
      const pending = t.app.prepare(trusted);
      t.choose('1');
      expect(t.consent.checked).toBe(false);
      late.resolve({ bytes });
      await pending;
      expect(t.save.disabled).toBe(true);
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      expect(t.save.disabled).toBe(false);
      t.acknowledge(false);
      t.acknowledge();
      expect(t.save.disabled).toBe(true);
      await t.app.prepare(trusted);
      expect(t.save.disabled).toBe(false);
      t.choose('1');
      t.acknowledge();
      expect(t.save.disabled).toBe(true);
      t.app.save(trusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
    } finally {
      t.dispose();
    }
  });

  it('does not let an older request change the newer in-flight preparation', async () => {
    const t = await mounted();
    try {
      const old = deferred<{ bytes: Uint8Array }>();
      const current = deferred<{ bytes: Uint8Array }>();
      vi.mocked(prepareScopeRecoveryBytes)
        .mockReturnValueOnce(old.promise)
        .mockReturnValueOnce(current.promise);
      t.choose();
      t.acknowledge();
      const first = t.app.prepare(trusted);
      t.choose('1');
      t.acknowledge();
      const second = t.app.prepare(trusted);
      old.resolve({ bytes });
      await first;
      expect(t.prepare.disabled).toBe(true);
      expect(t.save.disabled).toBe(true);
      expect(t.preparation.textContent).toContain('Checking the selected');
      current.resolve({ bytes });
      await second;
      expect(t.save.disabled).toBe(false);
      expect(prepareScopeRecoveryBytes).toHaveBeenLastCalledWith(slots[1].slotId, 17);
    } finally {
      t.dispose();
    }
  });

  it.each(['pagehide', 'hashchange', 'popstate', 'freeze'])(
    'fences pending results on %s',
    async event => {
      const t = await mounted();
      try {
        const late = deferred<{ bytes: Uint8Array }>();
        vi.mocked(prepareScopeRecoveryBytes).mockReturnValueOnce(late.promise);
        t.choose();
        t.acknowledge();
        const pending = t.app.prepare(trusted);
        const target = event === 'freeze' ? t.document : t.dom.window;
        target.dispatchEvent(new t.dom.window.Event(event));
        late.resolve({ bytes });
        await pending;
        expect(t.slot.options).toHaveLength(1);
        expect(t.slot.disabled).toBe(true);
        expect(t.save.disabled).toBe(true);
        t.app.save(trusted);
        expect(chrome.downloads.download).not.toHaveBeenCalled();
      } finally {
        t.dispose();
      }
    }
  );

  it('fences a late inventory and a late download observation after disposal', async () => {
    const inventory = deferred<typeof slots>();
    vi.mocked(listScopeRecoverySlots).mockReturnValueOnce(inventory.promise);
    const first = page();
    try {
      first.dom.window.dispatchEvent(new first.dom.window.Event('pagehide'));
      inventory.resolve(slots);
      await Promise.resolve();
      expect(first.slot.options).toHaveLength(1);
    } finally {
      first.dispose();
    }
    const second = await mounted();
    try {
      second.choose();
      second.acknowledge();
      await second.app.prepare(trusted);
      second.app.save(trusted);
      const requested = second.download.textContent;
      const listener = vi.mocked(chrome.downloads.onChanged.addListener).mock.calls.at(-1)![0];
      const callback = vi.mocked(chrome.downloads.download).mock.calls.at(-1)![1]!;
      second.dom.window.dispatchEvent(new second.dom.window.Event('pagehide'));
      callback(23);
      listener({ id: 23, state: { current: 'complete' } });
      expect(second.download.textContent).toBe(requested);
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:synthetic-private');
    } finally {
      second.dispose();
    }
  });

  it('rechecks the exact URL before saving even before a hashchange event', async () => {
    const t = await mounted();
    try {
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      t.dom.window.history.pushState(null, '', '?other=1');
      t.app.save(trusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      expect(t.slot.options).toHaveLength(1);
    } finally {
      t.dispose();
    }
  });

  it.each<[ScopeRecoveryStop, string]>([
    ['busy', 'Another local operation'],
    ['pair-unavailable', 'matching pair'],
    ['source-changed', 'local records changed'],
    ['storage-unavailable', 'Local records are unavailable'],
    ['timeout', 'timed out'],
    ['invalid-sender', 'Preparation stopped'],
    ['invalid-request', 'Preparation stopped'],
    ['invalid-selection', 'Preparation stopped'],
    ['prepare-failed', 'Preparation stopped'],
  ])('shows a truthful stop for %s', async (code, message) => {
    vi.mocked(prepareScopeRecoveryBytes).mockResolvedValueOnce({ code });
    const t = await mounted();
    try {
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      expect(t.preparation.textContent).toContain(message);
      expect(t.save.disabled).toBe(true);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
    } finally {
      t.dispose();
    }
  });

  it('pins the displayed slot while saving and clears a settled download on a new selection', async () => {
    const t = await mounted();
    try {
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      t.app.save(trusted);
      const callback = vi.mocked(chrome.downloads.download).mock.calls[0][1]!;
      const listener = vi.mocked(chrome.downloads.onChanged.addListener).mock.calls[0][0];
      expect(t.slot.disabled).toBe(true);
      expect(t.consent.disabled).toBe(true);
      expect(t.consent.checked).toBe(false);
      t.choose('1');
      t.acknowledge();
      expect(t.slot.value).toBe('0');
      expect(t.consent.checked).toBe(false);
      expect(t.download.textContent).toContain('not yet confirmed saved');
      expect(t.preparation.textContent).toBe('');
      callback(41);
      listener({ id: 41, state: { current: 'complete' } });
      expect(t.download.textContent).toContain('browser reports completion');
      expect(t.download.textContent).toContain('not independently verified');
      expect(t.slot.disabled).toBe(false);
      expect(t.consent.disabled).toBe(false);
      expect(t.save.disabled).toBe(true);
      t.app.save(trusted);
      expect(chrome.downloads.download).toHaveBeenCalledOnce();
      t.choose('1');
      expect(t.download.textContent).toBe('');
    } finally {
      t.dispose();
    }
  });

  it('clears a settled download when preparing again for the same slot', async () => {
    const t = await mounted();
    try {
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      t.app.save(trusted);
      const callback = vi.mocked(chrome.downloads.download).mock.calls[0][1]!;
      const listener = vi.mocked(chrome.downloads.onChanged.addListener).mock.calls[0][0];
      callback(42);
      listener({ id: 42, state: { current: 'interrupted' } });
      expect(t.download.textContent).toContain('interrupted');
      t.acknowledge();
      await t.app.prepare(trusted);
      expect(t.download.textContent).toBe('');
      expect(t.preparation.textContent).toContain('Nothing has been saved');
    } finally {
      t.dispose();
    }
  });

  it('marks a delayed download unknown and never automatically retries', async () => {
    const t = await mounted();
    try {
      vi.useFakeTimers();
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      t.app.save(trusted);
      await vi.advanceTimersByTimeAsync(30_000);
      expect(t.download.textContent).toContain('outcome is unknown');
      expect(t.download.textContent).toContain('No retry');
      expect(t.prepare.disabled).toBe(true);
      expect(chrome.downloads.download).toHaveBeenCalledOnce();
    } finally {
      t.dispose();
    }
  });

  it('times out a pending preparation and ignores its eventual result', async () => {
    const t = await mounted();
    try {
      const late = deferred<{ bytes: Uint8Array }>();
      vi.mocked(prepareScopeRecoveryBytes).mockReturnValueOnce(late.promise);
      vi.useFakeTimers();
      t.choose();
      t.acknowledge();
      const pending = t.app.prepare(trusted);
      await vi.advanceTimersByTimeAsync(18_000);
      await pending;
      expect(t.preparation.textContent).toContain('timed out');
      late.resolve({ bytes });
      await Promise.resolve();
      expect(t.save.disabled).toBe(true);
    } finally {
      t.dispose();
    }
  });

  it('times out a pending inventory and never populates it from a late response', async () => {
    vi.useFakeTimers();
    const late = deferred<typeof slots>();
    vi.mocked(listScopeRecoverySlots).mockReturnValueOnce(late.promise);
    const t = page();
    try {
      await vi.advanceTimersByTimeAsync(18_000);
      expect(t.inventory.textContent).toContain('inventory is unavailable');
      late.resolve(slots);
      await Promise.resolve();
      expect(t.slot.options).toHaveLength(1);
      expect(t.slot.disabled).toBe(true);
    } finally {
      t.dispose();
    }
  });

  it('does not expose preparation errors or enable saving', async () => {
    vi.mocked(prepareScopeRecoveryBytes).mockRejectedValueOnce(new Error('private error'));
    const t = await mounted();
    try {
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      expect(t.preparation.textContent).toContain('Preparation stopped');
      expect(t.dom.serialize()).not.toContain('private error');
      expect(t.save.disabled).toBe(true);
    } finally {
      t.dispose();
    }
  });

  it('contains the privacy acknowledgement and accessible labels in both locales', () => {
    const document = new JSDOM(html).window.document;
    const consent = document.querySelector('[data-i18n="scopeRecovery_consent"]')!.textContent!;
    expect(consent).toContain('unencrypted');
    expect(consent).toContain('linkable');
    expect(consent).toContain('installations');
    expect(consent).toContain('not proof of an account');
    expect(consent).toContain('no chat');
    expect(consent).toContain('cannot import or restore');
    expect(document.querySelector('label[for="scope-recovery-slot"]')).not.toBeNull();
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(3);
    expect(css).toContain(':focus-visible');
    const english = JSON.parse(
      readFileSync(new URL('../../src/_locales/en/messages.json', import.meta.url), 'utf8')
    );
    const japanese = JSON.parse(
      readFileSync(new URL('../../src/_locales/ja/messages.json', import.meta.url), 'utf8')
    );
    const keys = Object.keys(english).filter(key => key.startsWith('scopeRecovery_'));
    expect(keys.length).toBeGreaterThan(20);
    expect(
      Object.keys(japanese)
        .filter(key => key.startsWith('scopeRecovery_'))
        .sort()
    ).toEqual(keys.sort());
    expect(english.scopeRecovery_title.message).toBe('ChatGPT slot recovery file');
    expect(english.scopeRecovery_linkHelp.message).toBe(
      'Export one local slot and its association, without chat messages.'
    );
    for (const key of keys) expect(japanese[key].message).toBeTruthy();
  });
});
