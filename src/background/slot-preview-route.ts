import { openAccountCatalog } from '../account-catalog-owner';
import { slotInventory, snapshotSlotInventory } from '../lib/account-slot-read-contract';
import {
  LIST_PREVIEW_SLOTS,
  PREVIEW_SLOT,
  SAVE_PAUSED_SLOT,
  previewView,
  readPreviewRequest,
  type PreviewRequest,
} from '../lib/slot-preview-contract';
import { deriveSlotPreview, SlotPreviewError } from '../slot-preview/seed';
import { saveView } from '../lib/slot-save-contract';
import { savePausedBaseline } from '../slot-execution-owner';
import { SlotOwnerError } from '../slot-execution-owner/errors';

// The storage owner normally initializes a missing DB. A preview is not a
// creator: intercept the actual open request, including deletion/open races.
function existingOnly(factory: IDBFactory): IDBFactory {
  return {
    open(name: string, version?: number) {
      const request = factory.open(name, version);
      request.addEventListener(
        'upgradeneeded',
        event => {
          event.stopImmediatePropagation();
          try {
            request.transaction!.abort();
          } finally {
            request.result.close();
          }
        },
        { once: true }
      );
      return request;
    },
  } as IDBFactory;
}

async function inspect(request: PreviewRequest, factory = globalThis.indexedDB) {
  const db = await openAccountCatalog({ indexedDB: existingOnly(factory) });
  try {
    if (request.action === LIST_PREVIEW_SLOTS) {
      const rows = (await db.listSlots()).map(({ provider, slotId, label }) => ({
        provider,
        slotId,
        label,
      }));
      return (
        snapshotSlotInventory(slotInventory('listed', rows)) ?? slotInventory('result-invalid')
      );
    }
    const owners = await db.listOwners(request.slotId);
    if (owners.length !== 1) throw new SlotPreviewError('owner-unavailable');
    if (request.action === SAVE_PAUSED_SLOT) {
      const { kind, view } = await savePausedBaseline(
        { indexedDB: factory },
        owners[0],
        request.slotId,
        request.attestation,
        request.catalogText
      );
      return saveView(kind, view);
    }
    const { view } = await deriveSlotPreview(
      owners[0],
      request.slotId,
      request.attestation,
      request.catalogText
    );
    return view;
  } finally {
    await db.close();
  }
}

function exactPage(sender: chrome.runtime.MessageSender) {
  const page = chrome.runtime.getURL('src/snapshot-catalog/snapshot-catalog.html');
  return (
    !!chrome.runtime.id &&
    sender.id === chrome.runtime.id &&
    sender.url === page &&
    (sender.origin === undefined || sender.origin === 'chrome-extension://' + chrome.runtime.id) &&
    (sender.tab?.url === undefined || sender.tab.url === page) &&
    (sender.frameId === undefined || sender.frameId === 0) &&
    (sender.documentLifecycle === undefined || sender.documentLifecycle === 'active')
  );
}

function stopped(action: PreviewRequest['action'], error: unknown) {
  if (action === LIST_PREVIEW_SLOTS) return slotInventory('unavailable');
  const sourceCode = error instanceof SlotPreviewError ? error.code : 'owner-unavailable';
  if (action === PREVIEW_SLOT) return previewView(sourceCode);
  if (!(error instanceof SlotOwnerError)) return saveView(sourceCode);
  if (error.code === 'transaction-outcome-unknown') return saveView('outcome-unknown');
  return saveView(error.code === 'conflict' ? 'conflict' : 'storage-unavailable');
}

/** Neither the general message dispatcher nor export generation stripping admits these actions. */
export function routeSlotPreview(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: (response: unknown) => void,
  factory?: IDBFactory
) {
  const action = entry?.value;
  if (
    !entry ||
    (action !== LIST_PREVIEW_SLOTS && action !== PREVIEW_SLOT && action !== SAVE_PAUSED_SLOT)
  )
    return;
  const failure = (code: 'invalid-message' | 'invalid-sender') =>
    action === LIST_PREVIEW_SLOTS
      ? slotInventory(code)
      : action === SAVE_PAUSED_SLOT
        ? saveView(code)
        : previewView(code);
  const reply = (value: unknown) => {
    try {
      send(value);
    } catch {
      /* page closed */
    }
  };
  if (!exactPage(sender)) {
    reply(failure('invalid-sender'));
    return false;
  }
  const request = readPreviewRequest(message, entry);
  if (!request) {
    reply(failure('invalid-message'));
    return false;
  }
  void inspect(request, factory).then(reply, error => reply(stopped(request.action, error)));
  return true;
}
