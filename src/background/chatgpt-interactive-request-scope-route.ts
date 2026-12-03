import {
  REQUEST_SCOPE_SESSION_UNAVAILABLE,
  START_REQUEST_SCOPE,
  READ_REQUEST_SCOPE,
  isReadRequestScope,
  requestScopeView,
  snapshotRequestScopeView,
  snapshotStartRequestScope,
} from '../lib/chatgpt-interactive-request-scope-contract';
import { isChatGptRequestGrammarPopup } from './chatgpt-request-grammar-probe';
import {
  readInteractiveRequestScope,
  startInteractiveRequestScope,
} from './chatgpt-interactive-request-scope';

/** Original envelope only. The only response type is the strict public view. */
export function routeChatGptInteractiveRequestScope(
  action: typeof START_REQUEST_SCOPE | typeof READ_REQUEST_SCOPE,
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void,
  permitted: () => Promise<boolean>
): boolean {
  if (!isChatGptRequestGrammarPopup(sender)) {
    sendResponse(requestScopeView({ state: 'error', code: 'invalid-sender' }));
    return false;
  }
  const source = action === START_REQUEST_SCOPE ? snapshotStartRequestScope(message) : undefined;
  if (!source && !(action === READ_REQUEST_SCOPE && isReadRequestScope(message))) {
    sendResponse(requestScopeView({ state: 'error', code: 'invalid-message' }));
    return false;
  }
  void (source ? startInteractiveRequestScope(source, permitted) : readInteractiveRequestScope())
    .then(
      response => sendResponse(snapshotRequestScopeView(response)),
      () => sendResponse(REQUEST_SCOPE_SESSION_UNAVAILABLE)
    )
    .catch(() => {
      // Popup lifetime cannot cancel, restart or disclose the worker operation.
    });
  return true;
}
