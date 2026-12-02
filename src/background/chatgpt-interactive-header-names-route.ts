import {
  HEADER_NAMES_SESSION_UNAVAILABLE,
  READ_HEADER_NAMES,
  START_HEADER_NAMES,
  headerNamesView,
  isReadHeaderNames,
  snapshotHeaderNamesView,
  snapshotStartHeaderNames,
} from '../lib/chatgpt-interactive-header-names-contract';
import {
  readInteractiveHeaderNames,
  startInteractiveHeaderNames,
} from './chatgpt-interactive-header-names';
import { isChatGptRequestGrammarPopup } from './chatgpt-request-grammar-probe';

export function routeChatGptInteractiveHeaderNames(
  action: typeof START_HEADER_NAMES | typeof READ_HEADER_NAMES,
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void,
  permitted: () => Promise<boolean>
): boolean {
  if (!isChatGptRequestGrammarPopup(sender)) {
    sendResponse(headerNamesView({ state: 'error', code: 'invalid-sender' }));
    return false;
  }
  const source = action === START_HEADER_NAMES ? snapshotStartHeaderNames(message) : undefined;
  if (!source && !(action === READ_HEADER_NAMES && isReadHeaderNames(message))) {
    sendResponse(headerNamesView({ state: 'error', code: 'invalid-message' }));
    return false;
  }
  void (source ? startInteractiveHeaderNames(source, permitted) : readInteractiveHeaderNames())
    .then(
      response => sendResponse(snapshotHeaderNamesView(response)),
      () => sendResponse(HEADER_NAMES_SESSION_UNAVAILABLE)
    )
    .catch(() => {
      // Losing the popup response cannot cancel or restart the reserved worker operation.
    });
  return true;
}
