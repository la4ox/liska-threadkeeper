import { snapshotSlotInventory, type PickerSlot } from '../lib/account-slot-read-contract';
import {
  LIST_PREVIEW_SLOTS,
  PREVIEW_SLOT,
  SAVE_PAUSED_SLOT,
  SAME_SLOT,
  readPreviewView,
} from '../lib/slot-preview-contract';
import { readSaveView } from '../lib/slot-save-contract';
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
  save: (slotId: string, catalogText: string): Promise<unknown> =>
    chrome.runtime.sendMessage({
      action: SAVE_PAUSED_SLOT,
      slotId,
      attestation: SAME_SLOT,
      catalogText,
    }),
};
type Gesture = Pick<Event, 'isTrusted'>;

function receiptText(raw: unknown) {
  const result = readSaveView(raw);
  if (!result || result.code === 'outcome-unknown') return t('catalog_baselineUnknown');
  if (result.status === 'stopped')
    return t(result.code === 'conflict' ? 'catalog_baselineConflict' : 'catalog_baselineStopped');
  return [
    t(result.status === 'created' ? 'catalog_baselineCreated' : 'catalog_baselineAlready'),
    t('catalog_preview_holds') + ': ' + result.holds,
    t('catalog_preview_unresolved') + ': ' + result.unresolved,
  ].join(' · ');
}
function previewText(raw: unknown) {
  const view = readPreviewView(raw);
  if (view?.status !== 'ready') return;
  return (
    ['targets', 'holds', 'unresolved', 'outside', 'skipped', 'duplicates', 'captures'] as const
  )
    .map(key => t(`catalog_preview_${key}`) + ': ' + view[key])
    .join(' · ');
}

/** In-memory control state. Opening only refreshes inventory; never restore a choice or attestation. */
// eslint-disable-next-line max-lines-per-function -- Keep report bytes, consent and their invalidation epoch private to one mounted page.
export function initSlotPreview(root: Document, port = previewPort) {
  const slot = root.getElementById('preview-slot') as HTMLSelectElement;
  const consent = root.getElementById('preview-attest') as HTMLInputElement;
  const button = root.getElementById('preview-run') as HTMLButtonElement;
  const status = root.getElementById('preview-status')!;
  const saveButton = root.getElementById('baseline-save') as HTMLButtonElement;
  const receipt = root.getElementById('baseline-receipt')!;
  const inventory = root.getElementById('preview-inventory')!;
  let slots: readonly PickerSlot[] = [],
    choice = '',
    attested = false,
    busy = false,
    saving = false,
    previewed = false,
    disposed = false,
    epoch = 0;
  let bytes: Uint8Array | undefined;
  function refresh() {
    slot.disabled = disposed || !bytes || !slots.length;
    consent.disabled = slot.disabled || !choice;
    button.disabled = consent.disabled || !attested || busy || saving;
    saveButton.disabled = button.disabled || !previewed;
  }
  function reset() {
    epoch++;
    busy = false;
    previewed = false;
    attested = false;
    consent.checked = false;
    status.textContent = '';
    receipt.textContent = '';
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
    return !!choice && stillSelected(choice) && !busy && !saving;
  }
  async function perform(e: Gesture, persist: boolean) {
    if (!e.isTrusted || !bytes || !confirmedChoice() || (persist && !previewed)) return;
    const generation = ++epoch;
    const selectedSlot = choice;
    const current = () => generation === epoch && stillSelected(selectedSlot);
    busy = true;
    saving = persist;
    previewed = false;
    receipt.textContent = persist ? t('catalog_baselineSaving') : '';
    refresh();
    if (!persist) status.textContent = t('catalog_previewBusy');
    try {
      const raw = await (persist ? port.save : port.preview)(
        selectedSlot,
        new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
      );
      if (!current()) return;
      if (persist) receipt.textContent = receiptText(raw);
      else {
        const text = previewText(raw);
        previewed = text !== undefined;
        status.textContent = text ?? t('catalog_previewStopped');
      }
    } catch {
      if (current()) {
        if (persist) receipt.textContent = t('catalog_baselineUnknown');
        else status.textContent = t('catalog_previewStopped');
      }
    } finally {
      settle(generation, selectedSlot, persist);
    }
  }
  function stillSelected(selectedSlot: string) {
    return (
      !disposed &&
      selectedSlot === choice &&
      slot.value === selectedSlot &&
      consent.checked &&
      attested
    );
  }
  function settle(generation: number, selectedSlot: string, persist: boolean) {
    if (persist) saving = false;
    if (generation === epoch) {
      busy = false;
      if (!stillSelected(selectedSlot)) return forgetChoice();
    }
    refresh();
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
  const run = (e: Gesture) => perform(e, false);
  const save = (e: Gesture) => perform(e, true);
  const click = (e: Event) => {
    void run(e);
  };
  const saveClick = (e: Event) => {
    void save(e);
  };
  slot.value = '';
  consent.checked = false;
  slot.addEventListener('change', select);
  consent.addEventListener('change', attest);
  button.addEventListener('click', click);
  saveButton.addEventListener('click', saveClick);
  refresh();
  void list();
  return {
    select,
    attest,
    run,
    save,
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
      saveButton.removeEventListener('click', saveClick);
    },
  };
}
