import {
  isReadInteractiveGrammarMessage,
  SESSION_UNAVAILABLE,
  snapshotInteractiveGrammarView,
} from '../lib/chatgpt-interactive-grammar-contract';
import { snapshotChatGptRequestGrammarAction } from '../lib/chatgpt-request-grammar-contract';
import { readInteractiveGrammar, startInteractiveGrammar } from './chatgpt-interactive-grammar';
import { isChatGptRequestGrammarPopup } from './chatgpt-request-grammar-probe';

/** Unlike the passive route, start acknowledges reservation, not terminal evidence. */
export function routeChatGptInteractiveGrammar(
  action: 'startChatGptInteractiveGrammar' | 'readChatGptInteractiveGrammar',
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void,
  permitted: () => Promise<boolean>
): boolean {
  if (!isChatGptRequestGrammarPopup(sender)) {
    sendResponse({ state: 'error', code: 'invalid-sender' });
    return false;
  }
  const target =
    action === 'startChatGptInteractiveGrammar'
      ? snapshotChatGptRequestGrammarAction(message, action)
      : undefined;
  const read =
    action === 'readChatGptInteractiveGrammar' && isReadInteractiveGrammarMessage(message);
  if (!target && !read) {
    sendResponse({ state: 'error', code: 'invalid-message' });
    return false;
  }
  void (target ? startInteractiveGrammar(target, permitted) : readInteractiveGrammar())
    .then(
      response => sendResponse(snapshotInteractiveGrammarView(response)),
      () => sendResponse(SESSION_UNAVAILABLE)
    )
    .catch(() => {
      // The popup may disappear on activation. It does not own the session record or tab.
    });
  return true;
}
