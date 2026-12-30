import { prepareScopeRecovery } from '../chatgpt-scope-recovery/prepare';
import {
  LIST_SCOPE_RECOVERY,
  PREPARE_SCOPE_RECOVERY,
  SCOPE_RECOVERY_PAGE,
  readScopeRequest,
  stopped,
} from '../chatgpt-scope-recovery/protocol';
import { readScopeRecoverySlots } from '../chatgpt-scope-recovery/reader';
import { localSlotInventory } from '../lib/chatgpt-local-slot-contract';

function matchesTab(tab: chrome.tabs.Tab | undefined, url: string): boolean {
  return (
    typeof tab?.id === 'number' &&
    Number.isSafeInteger(tab.id) &&
    tab.id >= 0 &&
    !tab.discarded &&
    tab.url === url &&
    (tab.pendingUrl === undefined || tab.pendingUrl === url)
  );
}

function isRecoveryPage(sender: chrome.runtime.MessageSender): boolean {
  const id = chrome.runtime.id;
  const url = chrome.runtime.getURL(SCOPE_RECOVERY_PAGE);
  return (
    !!id &&
    sender.id === id &&
    sender.origin === 'chrome-extension://' + id &&
    sender.url === url &&
    sender.frameId === 0 &&
    sender.documentLifecycle === 'active' &&
    typeof sender.documentId === 'string' &&
    sender.documentId.length > 0 &&
    matchesTab(sender.tab, url)
  );
}

async function dispatch(
  request: NonNullable<ReturnType<typeof readScopeRequest>>,
  factory?: IDBFactory
) {
  if (request.action === LIST_SCOPE_RECOVERY) {
    const slots = await readScopeRecoverySlots({ indexedDB: factory });
    return localSlotInventory('listed', slots);
  }
  const result = await prepareScopeRecovery(request.slotId, request.expectedRevision, factory);
  if (result.status === 'stopped') return result;
  // Only the original requesting document gets this private, ASCII JSON wire.
  return { status: 'prepared', capsule: new TextDecoder().decode(result.bytes) };
}

/** Before generic message processing: reject extra fields, never detach them. */
export function routeChatGptScopeRecovery(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: (response: unknown) => void,
  factory?: IDBFactory
) {
  if (!entry || (entry.value !== LIST_SCOPE_RECOVERY && entry.value !== PREPARE_SCOPE_RECOVERY))
    return;
  const reply = (value: unknown) => {
    try {
      send(value);
    } catch {
      // Disconnected documents do not get a second delivery.
    }
  };
  if (!isRecoveryPage(sender)) {
    reply(stopped('invalid-sender'));
    return false;
  }
  const request = readScopeRequest(message, entry);
  if (!request) {
    reply(stopped('invalid-request'));
    return false;
  }
  void dispatch(request, factory).then(reply, () => reply(stopped('storage-unavailable')));
  return true;
}
