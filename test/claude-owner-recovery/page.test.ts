// @vitest-environment node
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecoveryPage } from '../../src/claude-owner-recovery/app';
import { RECOVERY_PAGE, recoveryRequest } from '../../src/claude-owner-recovery/contract';
import { prepareRecovery } from '../../src/claude-owner-recovery/prepare';
import { deferred } from '../snapshot-catalog/fixtures';
import { setup } from './fixture';

const trusted = { isTrusted: true },
  untrusted = { isTrusted: false };
const filename = new URL('../../' + RECOVERY_PAGE, import.meta.url);
const html = readFileSync(filename, 'utf8');
const testOrigin = 'https://liska-extension.test/';
const pageUrl = () => {
  vi.mocked(chrome.runtime.getURL).mockImplementation(path => testOrigin + path);
  return testOrigin + RECOVERY_PAGE;
};

async function mount() {
  const source = await setup();
  const second = await setup(1, source.factory, 1, true, source.input.label);
  const dom = new JSDOM(html, { url: pageUrl() });
  Object.defineProperty(globalThis, 'indexedDB', { value: source.factory, configurable: true });
  Object.defineProperty(chrome.i18n, 'getUILanguage', { value: () => 'en', configurable: true });
  const prepareCall = vi.mocked(chrome.runtime.sendMessage);
  const view = dom.window.document;
  const app = new RecoveryPage(view);
  const slot = view.querySelector<HTMLSelectElement>('#recovery-slot')!;
  const consent = view.querySelector<HTMLInputElement>('#recovery-consent')!;
  const prepare = view.querySelector<HTMLButtonElement>('#recovery-prepare')!;
  const save = view.querySelector<HTMLButtonElement>('#recovery-save')!;
  const status = view.querySelector('#recovery-download')!;
  const choose = (index = '0') => {
    slot.value = index;
    slot.dispatchEvent(new dom.window.Event('change'));
  };
  const acknowledge = (checked = true) => {
    consent.checked = checked;
    consent.dispatchEvent(new dom.window.Event('change'));
  };
  await vi.waitFor(() => expect(slot.options).toHaveLength(3));
  const reply = await prepareRecovery(source.slotId, 17, new Set(), source.factory);
  const dispose = () => {
    app.dispose();
    dom.window.close();
  };
  return {
    app,
    slot,
    consent,
    prepare,
    save,
    status,
    choose,
    acknowledge,
    reply,
    source,
    second,
    prepareCall,
    dispose,
    dom,
  };
}

afterEach(() => vi.restoreAllMocks());

describe('private capsule page', () => {
  it.each(['?variant=1', '#variant'])(
    'does not open storage for a page URL variant %s',
    async suffix => {
      const source = await setup();
      const open = vi.spyOn(source.factory, 'open');
      Object.defineProperty(globalThis, 'indexedDB', {
        value: source.factory,
        configurable: true,
      });
      Object.defineProperty(chrome.i18n, 'getUILanguage', {
        value: () => 'en',
        configurable: true,
      });
      const dom = new JSDOM(html, { url: pageUrl() + suffix });
      const app = new RecoveryPage(dom.window.document);
      try {
        await Promise.resolve();
        expect(open).not.toHaveBeenCalled();
        expect(
          dom.window.document.querySelector<HTMLSelectElement>('#recovery-slot')!.disabled
        ).toBe(true);
      } finally {
        app.dispose();
        dom.window.close();
      }
    }
  );

  it('starts unselected, does not auto-prepare/save, and requires trusted Save after preparation', async () => {
    const t = await mount();
    t.prepareCall.mockResolvedValue(t.reply);
    const objectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:private-page/opaque');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.mocked(chrome.downloads.download).mockImplementation(() => {});
    try {
      expect(t.slot.value).toBe('');
      expect(t.consent.checked).toBe(false);
      expect(t.prepare.disabled).toBe(true);
      expect(t.save.disabled).toBe(true);
      expect(t.prepareCall).not.toHaveBeenCalled();
      t.choose();
      expect(t.prepare.disabled).toBe(true);
      t.acknowledge();
      expect(t.prepare.disabled).toBe(false);
      await t.app.prepare(untrusted);
      expect(t.prepareCall).not.toHaveBeenCalled();
      t.app.save(trusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      await t.app.prepare(trusted);
      expect(t.prepareCall.mock.calls).toEqual([[recoveryRequest(t.source.slotId)]]);
      expect(t.save.disabled).toBe(false);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      t.save.click();
      t.app.save(untrusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      t.app.save(trusted);
      expect(chrome.downloads.download).toHaveBeenCalledOnce();
      expect(objectUrl).toHaveBeenCalledOnce();
      expect(t.status.textContent).toBe('recovery_downloadRequested');
      expect(t.save.disabled).toBe(true);
      t.app.save(trusted);
      expect(chrome.downloads.download).toHaveBeenCalledOnce();
    } finally {
      t.dispose();
    }
  });

  it('distinguishes duplicate labels and prepares the exact second selected slot', async () => {
    const t = await mount();
    try {
      const secondReply = await prepareRecovery(t.second.slotId, 18, new Set(), t.source.factory);
      t.prepareCall.mockResolvedValue(secondReply);
      expect(t.slot.options[1].textContent).not.toBe(t.slot.options[2].textContent);
      expect(t.slot.options[1].textContent).toContain(t.source.input.label);
      expect(t.slot.options[2].textContent).toContain(t.source.input.label);

      t.choose('1');
      t.acknowledge();
      await t.app.prepare(trusted);

      expect(t.prepareCall.mock.calls).toEqual([[recoveryRequest(t.second.slotId)]]);
      expect(t.save.disabled).toBe(false);
    } finally {
      t.dispose();
    }
  });

  it('discards a stale response and invalidates prepared bytes on selection or acknowledgement changes', async () => {
    const t = await mount();
    try {
      const late = deferred<unknown>();
      t.prepareCall.mockImplementationOnce(() => late.promise);
      t.choose();
      t.acknowledge();
      const request = t.app.prepare(trusted);
      t.choose('1');
      expect(t.consent.checked).toBe(false);
      late.resolve(t.reply);
      await request;
      expect(t.save.disabled).toBe(true);

      t.prepareCall.mockResolvedValue(t.reply);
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

  it('discards a response after pagehide and does not permit a late save', async () => {
    const t = await mount();
    try {
      const late = deferred<unknown>();
      t.prepareCall.mockImplementationOnce(() => late.promise);
      t.choose();
      t.acknowledge();
      const request = t.app.prepare(trusted);
      t.dom.window.dispatchEvent(new t.dom.window.Event('pagehide'));
      late.resolve(t.reply);
      await request;
      expect(t.slot.options).toHaveLength(1);
      expect(t.save.disabled).toBe(true);
      t.app.save(trusted);
      expect(chrome.downloads.download).not.toHaveBeenCalled();
    } finally {
      t.dispose();
    }
  });

  it('invalidates prepared bytes when same-document navigation changes the exact page URL', async () => {
    const t = await mount();
    t.prepareCall.mockResolvedValue(t.reply);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:private-page/opaque');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.mocked(chrome.downloads.download).mockImplementation(() => {});
    try {
      t.choose();
      t.acknowledge();
      await t.app.prepare(trusted);
      expect(t.save.disabled).toBe(false);

      t.dom.window.location.hash = 'variant';
      t.app.save(trusted);

      expect(chrome.downloads.download).not.toHaveBeenCalled();
      expect(t.slot.options).toHaveLength(1);
      expect(t.save.disabled).toBe(true);
    } finally {
      t.dispose();
    }
  });
});
