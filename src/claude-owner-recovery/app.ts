import { listRecoverySlots } from '../account-catalog-owner/recovery-reader';
import { slotDisplayLabel } from '../lib/account-slot-read-contract';
import { verifyCapsule } from './capsule';
import { RECOVERY_PAGE, readRecoveryReply, recoveryRequest, type StopCode } from './contract';
import { RecoveryDownloader, type DownloadState } from './download';

const PAGE_WAIT_MS = 18_000;
const COPY = {
  recovery_noSlots: 'No existing Claude slots.',
  recovery_inventoryUnavailable: 'Local slot inventory is unavailable.',
  recovery_preparing: 'Checking the selected owner’s local records…',
  recovery_ready: 'Three recovery records prepared in memory. Nothing has been saved.',
  recovery_stopped: 'Preparation stopped. No capsule was saved.',
  recovery_busy: 'Another Claude operation is active. No capsule was prepared.',
  recovery_ownerUnavailable:
    'This slot does not have one matching paused owner. No capsule was prepared.',
  recovery_retained:
    'This owner has retained candidate or attempt records. This version cannot export it.',
  recovery_changed:
    'The observed local records changed during preparation. No capsule was prepared.',
  recovery_timeout: 'Preparation timed out. No capsule was saved.',
  recovery_downloadRequested: 'Save As requested. The file is not yet confirmed saved.',
  recovery_downloadComplete:
    'The browser reports completion. Disk bytes were not independently verified.',
  recovery_downloadInterrupted: 'The browser interrupted the download. No retry was made.',
  recovery_downloadFailed: 'The browser could not start the download. No retry was made.',
  recovery_downloadUnknown:
    'Download outcome is unknown. Check browser Downloads. No retry was made.',
};
const DOWNLOAD_STATUS: Record<DownloadState, keyof typeof COPY> = {
  requested: 'recovery_downloadRequested',
  'browser-complete': 'recovery_downloadComplete',
  interrupted: 'recovery_downloadInterrupted',
  failed: 'recovery_downloadFailed',
  unknown: 'recovery_downloadUnknown',
};
const PREPARE_STOP: Partial<Record<StopCode, keyof typeof COPY>> = {
  busy: 'recovery_busy',
  'owner-unavailable': 'recovery_ownerUnavailable',
  'retained-state': 'recovery_retained',
  'source-changed': 'recovery_changed',
  timeout: 'recovery_timeout',
};

const translated = (key: string) => chrome.i18n.getMessage(key);
const text = (key: keyof typeof COPY) => translated(key) || COPY[key];

export function exactRecoveryPage(view: Window | null | undefined): view is Window {
  try {
    return (
      !!view && view.top === view && view.location.href === chrome.runtime.getURL(RECOVERY_PAGE)
    );
  } catch {
    return false;
  }
}

function nodes(document: Document) {
  return {
    slot: document.querySelector<HTMLSelectElement>('#recovery-slot')!,
    consent: document.querySelector<HTMLInputElement>('#recovery-consent')!,
    prepare: document.querySelector<HTMLButtonElement>('#recovery-prepare')!,
    save: document.querySelector<HTMLButtonElement>('#recovery-save')!,
    inventory: document.querySelector<HTMLElement>('#recovery-inventory')!,
    preparation: document.querySelector<HTMLElement>('#recovery-preparation')!,
    download: document.querySelector<HTMLElement>('#recovery-download')!,
  };
}

async function prepareBytes(slotId: string): Promise<{ bytes: Uint8Array } | { code: StopCode }> {
  const raw: unknown = await chrome.runtime.sendMessage(recoveryRequest(slotId));
  const response = readRecoveryReply(raw);
  if (response.receipt.status === 'stopped') return { code: response.receipt.code };
  if (response.capsule === undefined) throw new Error('invalid-capsule');
  const bytes = new TextEncoder().encode(response.capsule);
  if (bytes.length !== response.receipt.bytes) throw new Error('invalid-capsule');
  await verifyCapsule(bytes, slotId);
  return { bytes };
}

/** Private, memory-only selection; dispatch is separated from prepare and needs a trusted Save. */
export class RecoveryPage {
  private readonly dom: ReturnType<typeof nodes>;
  private readonly downloader = new RecoveryDownloader();
  private readonly lifetime = new AbortController();
  private slots: readonly { label: string; slotId: string }[] = [];
  private prepared?: { slot: string; bytes: Uint8Array };
  private generation = 0;
  private preparing = false;
  private closed = false;

  constructor(private readonly document: Document) {
    this.dom = nodes(document);
    for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
      const label = translated(element.dataset.i18n!);
      if (label) element.textContent = label;
    }
    document.documentElement.lang = chrome.i18n.getUILanguage();
    if (!exactRecoveryPage(document.defaultView)) {
      this.closed = true;
      this.render();
      return;
    }
    const { slot, consent, prepare, save } = this.dom;
    slot.value = '';
    consent.checked = false;
    slot.addEventListener('change', this.selectionChanged);
    consent.addEventListener('change', this.invalidate);
    prepare.addEventListener('click', this.prepare);
    save.addEventListener('click', this.save);
    document.defaultView?.addEventListener('pagehide', this.dispose, { once: true });
    document.defaultView?.addEventListener('hashchange', this.navigationChanged);
    document.defaultView?.addEventListener('popstate', this.navigationChanged);
    this.render();
    void this.inventory();
  }

  private async inventory() {
    if (!exactRecoveryPage(this.document.defaultView)) return this.dispose();
    try {
      const slots = await listRecoverySlots({ signal: this.lifetime.signal });
      if (this.closed || !exactRecoveryPage(this.document.defaultView)) return this.dispose();
      this.slots = slots.map(({ label, slotId }) => ({ label, slotId }));
      this.dom.slot.append(
        ...slots.map((slot, i) => {
          const option = this.document.createElement('option');
          option.value = String(i);
          option.textContent = slotDisplayLabel(slot, slots);
          return option;
        })
      );
      if (!slots.length) this.dom.inventory.textContent = text('recovery_noSlots');
    } catch {
      if (!this.closed) this.dom.inventory.textContent = text('recovery_inventoryUnavailable');
    }
    this.render();
  }

  private selectedSlot(): string | undefined {
    const index = this.dom.slot.value;
    return index === '' ? undefined : this.slots[Number(index)]?.slotId;
  }

  private render() {
    const { slot, consent, prepare, save } = this.dom;
    slot.disabled = this.closed || !this.slots.length;
    consent.disabled = this.closed || !this.selectedSlot();
    const ready = !consent.disabled && consent.checked;
    prepare.disabled =
      !ready || this.preparing || this.prepared !== undefined || this.downloader.pending;
    save.disabled = !ready || !this.prepared || this.downloader.pending;
  }

  private readonly selectionChanged = () => {
    this.dom.consent.checked = false;
    this.invalidate();
  };

  private readonly invalidate = () => {
    this.generation++;
    this.prepared = undefined;
    this.preparing = false;
    this.dom.preparation.textContent = '';
    this.render();
  };

  private readonly navigationChanged = () => {
    if (!exactRecoveryPage(this.document.defaultView)) this.dispose();
  };

  readonly prepare = async (event: Pick<Event, 'isTrusted'>) => {
    if (!exactRecoveryPage(this.document.defaultView)) return this.dispose();
    if (!event.isTrusted || this.dom.prepare.disabled || this.closed) return;
    const slot = this.selectedSlot();
    if (!slot || !this.dom.consent.checked || this.preparing || this.prepared) return;
    const generation = ++this.generation;
    this.preparing = true;
    this.dom.preparation.textContent = text('recovery_preparing');
    this.render();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const outcome = await Promise.race([
        prepareBytes(slot),
        new Promise<{ code: StopCode }>(resolve => {
          timer = setTimeout(() => resolve({ code: 'timeout' }), PAGE_WAIT_MS);
        }),
      ]);
      if (!this.current(generation, slot)) return;
      if ('bytes' in outcome) {
        this.prepared = { slot, bytes: outcome.bytes };
        this.dom.preparation.textContent = text('recovery_ready');
      } else {
        this.dom.preparation.textContent = text(PREPARE_STOP[outcome.code] ?? 'recovery_stopped');
      }
    } catch {
      if (this.current(generation, slot))
        this.dom.preparation.textContent = text('recovery_stopped');
    } finally {
      clearTimeout(timer);
      if (this.generation === generation) {
        this.preparing = false;
        this.render();
      }
    }
  };

  private current(generation: number, slot: string) {
    return (
      !this.closed &&
      this.generation === generation &&
      this.selectedSlot() === slot &&
      this.dom.consent.checked
    );
  }

  readonly save = (event: Pick<Event, 'isTrusted'>) => {
    if (!exactRecoveryPage(this.document.defaultView)) return this.dispose();
    if (!event.isTrusted || this.closed || this.dom.save.disabled || !this.prepared) return;
    if (
      this.selectedSlot() !== this.prepared.slot ||
      !this.dom.consent.checked ||
      this.downloader.pending
    )
      return;
    const { bytes } = this.prepared;
    this.invalidate();
    this.downloader.save(bytes, state => {
      if (this.closed) return;
      this.dom.download.textContent = text(DOWNLOAD_STATUS[state]);
      this.render();
    });
  };

  readonly dispose = () => {
    if (this.closed) return;
    this.closed = true;
    this.lifetime.abort();
    const { slot, consent, prepare, save } = this.dom;
    slot.removeEventListener('change', this.selectionChanged);
    consent.removeEventListener('change', this.invalidate);
    prepare.removeEventListener('click', this.prepare);
    save.removeEventListener('click', this.save);
    this.document.defaultView?.removeEventListener('pagehide', this.dispose);
    this.document.defaultView?.removeEventListener('hashchange', this.navigationChanged);
    this.document.defaultView?.removeEventListener('popstate', this.navigationChanged);
    slot.options.length = 1;
    consent.checked = false;
    this.slots = [];
    this.invalidate();
    this.downloader.dispose();
  };
}
