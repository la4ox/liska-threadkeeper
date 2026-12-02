import { openAccountCatalog } from '../account-catalog-owner';
import { slotInventory, snapshotSlotInventory } from '../lib/account-slot-read-contract';
import {
  LIST_PREVIEW_SLOTS,
  PREVIEW_SLOT,
  previewView,
  readPreviewRequest,
  type PreviewRequest,
} from '../lib/slot-preview-contract';
import { deriveSlotPreview, SlotPreviewError } from '../slot-preview/seed';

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
    if (owners.length !== 1) return previewView('owner-unavailable');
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

/** Neither the general message dispatcher nor export generation stripping admits these actions. */
export function routeSlotPreview(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: (response: unknown) => void,
  factory?: IDBFactory
) {
  const action = entry?.value;
  if (!entry || (action !== LIST_PREVIEW_SLOTS && action !== PREVIEW_SLOT)) return;
  const failure = (code: 'invalid-message' | 'invalid-sender') =>
    action === LIST_PREVIEW_SLOTS ? slotInventory(code) : previewView(code);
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
  void inspect(request, factory).then(reply, error =>
    reply(
      action === LIST_PREVIEW_SLOTS
        ? slotInventory('unavailable')
        : previewView(error instanceof SlotPreviewError ? error.code : 'owner-unavailable')
    )
  );
  return true;
}
