import {
  PREPARE_RECOVERY,
  RECOVERY_PAGE,
  readRecoveryRequest,
  stopped,
} from '../claude-owner-recovery/contract';
import { prepareRecovery } from '../claude-owner-recovery/prepare';

function exactPage(sender: chrome.runtime.MessageSender): number | undefined {
  const id = chrome.runtime.id;
  const page = chrome.runtime.getURL(RECOVERY_PAGE);
  const tabId = sender.tab?.id;
  if (
    id &&
    sender.id === id &&
    sender.url === page &&
    sender.origin === 'chrome-extension://' + id &&
    sender.tab?.url === page &&
    (sender.tab.pendingUrl === undefined || sender.tab.pendingUrl === page) &&
    typeof tabId === 'number' &&
    Number.isSafeInteger(tabId) &&
    tabId >= 0 &&
    sender.frameId === 0 &&
    sender.documentLifecycle === 'active'
  )
    return tabId;
}

/** This route must see the original message before generic transport-field handling. */
export function routeClaudeOwnerRecovery(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: (response: unknown) => void,
  operations: Set<number>,
  factory?: IDBFactory
) {
  if (!entry || entry.value !== PREPARE_RECOVERY) return;
  const reply = (value: unknown) => {
    try {
      send(value);
    } catch {
      /* No private errors or retries if the page disconnected. */
    }
  };
  const tabId = exactPage(sender);
  if (tabId === undefined) {
    reply(stopped('invalid-sender'));
    return false;
  }
  const request = readRecoveryRequest(message, entry);
  if (!request) {
    reply(stopped('invalid-request'));
    return false;
  }
  void prepareRecovery(request.slotId, tabId, operations, factory).then(reply, () =>
    reply(stopped('prepare-failed'))
  );
  return true;
}
