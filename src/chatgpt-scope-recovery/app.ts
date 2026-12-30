import { localSlotDisplayLabel, type ChatGptLocalSlot } from '../lib/chatgpt-local-slot-contract';
import { PrivateRecoveryDownloader, type DownloadState } from '../lib/private-recovery-download';
import {
  listScopeRecoverySlots,
  prepareScopeRecoveryBytes,
  SCOPE_RECOVERY_PAGE,
  type ScopeRecoveryStop,
} from './contract';

const PAGE_WAIT_MS = 18_000;
const COPY = {
  scopeRecovery_loading: 'Checking local slots…',
  scopeRecovery_noSlots: 'No existing ChatGPT slots.',
  scopeRecovery_inventoryUnavailable:
    'Local slot inventory is unavailable. Reopen this page to try again.',
  scopeRecovery_preparing: 'Checking the selected local slot and association…',
  scopeRecovery_ready: 'The recovery file is prepared in memory. Nothing has been saved.',
  scopeRecovery_stopped: 'Preparation stopped. No file was saved.',
  scopeRecovery_busy: 'Another local operation is active. No file was prepared.',
  scopeRecovery_pairUnavailable:
    'This slot and its association are not available as a matching pair. No file was prepared.',
  scopeRecovery_changed:
    'The selected local records changed. Reopen this page and select the slot again.',
  scopeRecovery_storageUnavailable: 'Local records are unavailable. No file was prepared.',
  scopeRecovery_timeout: 'Preparation timed out. No file was saved.',
  scopeRecovery_downloadRequested: 'Save As requested. The file is not yet confirmed saved.',
  scopeRecovery_downloadComplete:
    'The browser reports completion. Disk bytes were not independently verified.',
  scopeRecovery_downloadInterrupted: 'The browser interrupted the download. No retry was made.',
  scopeRecovery_downloadFailed: 'The browser could not start the download. No retry was made.',
  scopeRecovery_downloadUnknown:
    'Download outcome is unknown. Check browser Downloads. No retry was made.',
} as const;

const DOWNLOAD_STATUS: Record<DownloadState, keyof typeof COPY> = {
  requested: 'scopeRecovery_downloadRequested',
  'browser-complete': 'scopeRecovery_downloadComplete',
  interrupted: 'scopeRecovery_downloadInterrupted',
  failed: 'scopeRecovery_downloadFailed',
  unknown: 'scopeRecovery_downloadUnknown',
};

const PREPARE_STOP: Partial<Record<ScopeRecoveryStop, keyof typeof COPY>> = {
  busy: 'scopeRecovery_busy',
  'pair-unavailable': 'scopeRecovery_pairUnavailable',
  'source-changed': 'scopeRecovery_changed',
  'storage-unavailable': 'scopeRecovery_storageUnavailable',
  timeout: 'scopeRecovery_timeout',
};

function translated(key: string): string {
  const value = chrome.i18n.getMessage(key);
  return value === key ? '' : value;
}

const text = (key: keyof typeof COPY) => translated(key) || COPY[key];

export function exactScopeRecoveryPage(view: Window | null | undefined): view is Window {
  try {
    return (
      !!view &&
      view.top === view &&
      view.location.href === chrome.runtime.getURL(SCOPE_RECOVERY_PAGE)
    );
  } catch {
    return false;
  }
}

function nodes(document: Document) {
  return {
    slot: document.querySelector<HTMLSelectElement>('#scope-recovery-slot')!,
    consent: document.querySelector<HTMLInputElement>('#scope-recovery-consent')!,
    prepare: document.querySelector<HTMLButtonElement>('#scope-recovery-prepare')!,
    save: document.querySelector<HTMLButtonElement>('#scope-recovery-save')!,
    inventory: document.querySelector<HTMLElement>('#scope-recovery-inventory')!,
    preparation: document.querySelector<HTMLElement>('#scope-recovery-preparation')!,
    download: document.querySelector<HTMLElement>('#scope-recovery-download')!,
  };
}

/** The selection and verified bytes stay private to this exact extension page. */
export class ScopeRecoveryPage {
  private readonly dom: ReturnType<typeof nodes>;
  private readonly downloader = new PrivateRecoveryDownloader('chatgpt-scope');
  private slots: readonly ChatGptLocalSlot[] = [];
  private prepared?: { slot: ChatGptLocalSlot; bytes: Uint8Array };
  private savingSlot?: ChatGptLocalSlot;
  private generation = 0;
  private preparing = false;
  private closed = false;

  constructor(private readonly document: Document) {
    this.dom = nodes(document);
    if (!exactScopeRecoveryPage(document.defaultView)) {
      this.closed = true;
      this.render();
      return;
    }
    for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
      const label = translated(element.dataset.i18n!);
      if (label) element.textContent = label;
    }
    document.documentElement.lang = chrome.i18n.getUILanguage();
    const { slot, consent, prepare, save } = this.dom;
    slot.value = '';
    consent.checked = false;
    slot.addEventListener('change', this.selectionChanged);
    consent.addEventListener('change', this.consentChanged);
    prepare.addEventListener('click', this.prepare);
    save.addEventListener('click', this.save);
    document.defaultView?.addEventListener('pagehide', this.dispose);
    document.defaultView?.addEventListener('hashchange', this.dispose);
    document.defaultView?.addEventListener('popstate', this.dispose);
    document.addEventListener('freeze', this.dispose);
    this.render();
    void this.inventory();
  }

  private async inventory() {
    if (!this.isCurrentPage()) return;
    this.dom.inventory.textContent = text('scopeRecovery_loading');
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const slots = await Promise.race([
        listScopeRecoverySlots(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('inventory-timeout')), PAGE_WAIT_MS);
        }),
      ]);
      if (!this.isCurrentPage()) return;
      this.slots = slots.map(slot => ({ ...slot }));
      this.dom.slot.append(
        ...this.slots.map((slot, index) => {
          const option = this.document.createElement('option');
          option.value = String(index);
          option.textContent = localSlotDisplayLabel(slot, this.slots);
          return option;
        })
      );
      this.dom.inventory.textContent = this.slots.length ? '' : text('scopeRecovery_noSlots');
    } catch {
      if (this.isCurrentPage())
        this.dom.inventory.textContent = text('scopeRecovery_inventoryUnavailable');
    } finally {
      clearTimeout(timer);
      if (!this.closed) this.render();
    }
  }

  private selectedSlot(): ChatGptLocalSlot | undefined {
    return this.slots.find((_, index) => String(index) === this.dom.slot.value);
  }

  private render() {
    const { slot, consent, prepare, save } = this.dom;
    slot.disabled = this.closed || !this.slots.length || this.downloader.pending;
    consent.disabled = this.closed || !this.selectedSlot() || this.downloader.pending;
    const ready = !consent.disabled && consent.checked;
    prepare.disabled =
      !ready || this.preparing || this.prepared !== undefined || this.downloader.pending;
    save.disabled = !ready || !this.prepared || this.downloader.pending;
  }

  private readonly selectionChanged = () => {
    if (!this.isCurrentPage()) return;
    if (this.downloader.pending && this.savingSlot) {
      this.dom.slot.value = String(this.slots.indexOf(this.savingSlot));
      this.dom.consent.checked = false;
      this.render();
      return;
    }
    this.dom.consent.checked = false;
    this.dom.download.textContent = '';
    this.invalidate();
  };

  private readonly consentChanged = () => {
    if (!this.isCurrentPage()) return;
    if (this.downloader.pending) {
      this.dom.consent.checked = false;
      this.render();
      return;
    }
    this.invalidate();
  };

  private readonly invalidate = () => {
    this.generation++;
    this.prepared = undefined;
    this.preparing = false;
    this.dom.preparation.textContent = '';
    this.render();
  };

  private isCurrentPage(): boolean {
    if (this.closed) return false;
    if (exactScopeRecoveryPage(this.document.defaultView)) return true;
    this.dispose();
    return false;
  }

  private current(generation: number, slot: ChatGptLocalSlot): boolean {
    return (
      this.isCurrentPage() &&
      this.generation === generation &&
      this.selectedSlot() === slot &&
      this.dom.consent.checked
    );
  }

  private canPrepare(slot: ChatGptLocalSlot | undefined): slot is ChatGptLocalSlot {
    return (
      !!slot &&
      this.dom.consent.checked &&
      !this.preparing &&
      !this.prepared &&
      !this.downloader.pending
    );
  }

  readonly prepare = async (event: Pick<Event, 'isTrusted'>) => {
    if (!this.isCurrentPage()) return;
    if (!event.isTrusted || this.dom.prepare.disabled) return;
    const slot = this.selectedSlot();
    if (!this.canPrepare(slot)) return;
    const generation = ++this.generation;
    this.preparing = true;
    this.dom.download.textContent = '';
    this.dom.preparation.textContent = text('scopeRecovery_preparing');
    this.render();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const outcome = await Promise.race([
        prepareScopeRecoveryBytes(slot.slotId, slot.revision),
        new Promise<{ code: ScopeRecoveryStop }>(resolve => {
          timer = setTimeout(() => resolve({ code: 'timeout' }), PAGE_WAIT_MS);
        }),
      ]);
      if (!this.current(generation, slot)) return;
      if ('bytes' in outcome) {
        this.prepared = { slot, bytes: outcome.bytes };
        this.dom.preparation.textContent = text('scopeRecovery_ready');
      } else {
        this.dom.preparation.textContent = text(
          PREPARE_STOP[outcome.code] ?? 'scopeRecovery_stopped'
        );
      }
    } catch {
      if (this.current(generation, slot))
        this.dom.preparation.textContent = text('scopeRecovery_stopped');
    } finally {
      clearTimeout(timer);
      if (this.generation === generation && this.isCurrentPage()) {
        this.preparing = false;
        this.render();
      }
    }
  };

  readonly save = (event: Pick<Event, 'isTrusted'>) => {
    if (!this.isCurrentPage()) return;
    if (!event.isTrusted || this.dom.save.disabled || !this.prepared) return;
    if (
      this.selectedSlot() !== this.prepared.slot ||
      !this.dom.consent.checked ||
      this.downloader.pending
    )
      return;
    const { slot, bytes } = this.prepared;
    this.savingSlot = slot;
    this.dom.consent.checked = false;
    this.invalidate();
    try {
      this.downloader.save(bytes, state => {
        if (!this.isCurrentPage()) return;
        if (!this.downloader.pending) this.savingSlot = undefined;
        this.dom.download.textContent = text(DOWNLOAD_STATUS[state]);
        this.render();
      });
    } catch {
      // A dispatch may already have occurred; do not retry an uncertain outcome.
      if (this.isCurrentPage())
        this.dom.download.textContent = text('scopeRecovery_downloadUnknown');
    }
    if (!this.downloader.pending) this.savingSlot = undefined;
    if (this.isCurrentPage()) this.render();
  };

  readonly dispose = () => {
    if (this.closed) return;
    this.closed = true;
    const { slot, consent, prepare, save } = this.dom;
    slot.removeEventListener('change', this.selectionChanged);
    consent.removeEventListener('change', this.consentChanged);
    prepare.removeEventListener('click', this.prepare);
    save.removeEventListener('click', this.save);
    this.document.defaultView?.removeEventListener('pagehide', this.dispose);
    this.document.defaultView?.removeEventListener('hashchange', this.dispose);
    this.document.defaultView?.removeEventListener('popstate', this.dispose);
    this.document.removeEventListener('freeze', this.dispose);
    slot.options.length = 1;
    slot.value = '';
    consent.checked = false;
    this.slots = [];
    this.savingSlot = undefined;
    this.invalidate();
    this.downloader.dispose();
  };
}
