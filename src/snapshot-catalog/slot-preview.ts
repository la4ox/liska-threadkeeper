import { snapshotSlotInventory, type PickerSlot } from '../lib/account-slot-read-contract';
import {
  LIST_PREVIEW_SLOTS,
  PREVIEW_SLOT,
  SAME_SLOT,
  readPreviewView,
} from '../lib/slot-preview-contract';
import { t } from './text';

export const previewPort = {
  list: (): Promise<unknown> => chrome.runtime.sendMessage({ action: LIST_PREVIEW_SLOTS }),
  preview: (slotId: string, catalogText: string): Promise<unknown> =>
    chrome.runtime.sendMessage({
      action: PREVIEW_SLOT,
      slotId,
      attestation: SAME_SLOT,
      catalogText,
    }),
};
type Gesture = Pick<Event, 'isTrusted'>;

/** In-memory control state. Opening only refreshes inventory; never restore a choice or attestation. */
// eslint-disable-next-line max-lines-per-function -- Keep report bytes, consent and their invalidation epoch private to one mounted page.
export function initSlotPreview(root: Document, port = previewPort) {
  const slot = root.getElementById('preview-slot') as HTMLSelectElement;
  const consent = root.getElementById('preview-attest') as HTMLInputElement;
  const button = root.getElementById('preview-run') as HTMLButtonElement;
  const status = root.getElementById('preview-status')!;
  const inventory = root.getElementById('preview-inventory')!;
  let slots: readonly PickerSlot[] = [],
    choice = '',
    attested = false,
    busy = false,
    disposed = false,
    epoch = 0;
  let bytes: Uint8Array | undefined;
  function refresh() {
    slot.disabled = disposed || !bytes || !slots.length;
    consent.disabled = slot.disabled || !choice;
    button.disabled = consent.disabled || !attested || busy;
  }
  function reset() {
    epoch++;
    busy = false;
    attested = false;
    consent.checked = false;
    status.textContent = '';
    refresh();
  }
  function forgetChoice() {
    choice = slot.value = '';
    reset();
  }
  function select(e: Gesture) {
    if (!e.isTrusted || slot.disabled) return;
    choice = slots.some(row => row.slotId === slot.value) ? slot.value : '';
    reset();
  }
  function attest(e: Gesture) {
    if (!e.isTrusted || consent.disabled || choice !== slot.value) return;
    const checked = consent.checked;
    reset();
    consent.checked = attested = checked;
    refresh();
  }
  function confirmedChoice() {
    return !!choice && choice === slot.value && attested && consent.checked && !busy && !disposed;
  }
  async function run(e: Gesture) {
    if (!e.isTrusted || !bytes || !confirmedChoice()) return;
    const generation = ++epoch;
    const selectedSlot = choice;
    const current = () =>
      generation === epoch &&
      !disposed &&
      selectedSlot === choice &&
      slot.value === selectedSlot &&
      consent.checked &&
      attested;
    busy = true;
    refresh();
    status.textContent = t('catalog_previewBusy');
    try {
      const raw = await port.preview(
        selectedSlot,
        new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
      );
      if (!current()) return;
      const view = readPreviewView(raw);
      if (view?.status !== 'ready') {
        status.textContent = t('catalog_previewStopped');
        return;
      }
      status.textContent = (
        ['targets', 'holds', 'unresolved', 'outside', 'skipped', 'duplicates', 'captures'] as const
      )
        .map(key => t(`catalog_preview_${key}`) + ': ' + view[key])
        .join(' · ');
    } catch {
      if (current()) status.textContent = t('catalog_previewStopped');
    } finally {
      if (generation === epoch) {
        busy = false;
        if (!current()) forgetChoice();
        else refresh();
      }
    }
  }
  async function list() {
    try {
      const response = snapshotSlotInventory(await port.list());
      if (disposed) return;
      if (response?.code !== 'listed') throw new Error();
      slots = response.slots;
      for (const row of slots) {
        let suffix = 6;
        while (
          slots.some(
            other =>
              other.slotId !== row.slotId &&
              other.slotId.slice(-suffix) === row.slotId.slice(-suffix)
          )
        )
          suffix++;
        const option = root.createElement('option');
        option.value = row.slotId;
        option.textContent = row.label + ' · ' + row.slotId.slice(-suffix);
        slot.append(option);
      }
      inventory.textContent = slots.length ? '' : t('catalog_previewNoSlots');
    } catch {
      if (!disposed) inventory.textContent = t('catalog_previewInventoryUnavailable');
    } finally {
      refresh();
    }
  }
  const click = (e: Event) => {
    void run(e);
  };
  slot.value = '';
  consent.checked = false;
  slot.addEventListener('change', select);
  consent.addEventListener('change', attest);
  button.addEventListener('click', click);
  refresh();
  void list();
  return {
    select,
    attest,
    run,
    forgetChoice,
    catalog(value: Uint8Array | undefined) {
      if (value === bytes) return;
      bytes = value;
      forgetChoice();
    },
    dispose() {
      disposed = true;
      bytes = undefined;
      choice = slot.value = '';
      slots = [];
      reset();
      slot.removeEventListener('change', select);
      consent.removeEventListener('change', attest);
      button.removeEventListener('click', click);
    },
  };
}
