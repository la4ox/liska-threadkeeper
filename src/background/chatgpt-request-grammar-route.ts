import {
  snapshotChatGptRequestGrammarAction,
  snapshotChatGptRequestGrammarResult,
  stopChatGptRequestGrammar,
} from '../lib/chatgpt-request-grammar-contract';
import {
  isChatGptRequestGrammarPopup,
  probeChatGptRequestGrammar,
} from './chatgpt-request-grammar-probe';
import { interactiveGrammarLeaseClear } from './chatgpt-interactive-grammar';

/** Closed route on the original popup envelope, before general transport handling. */
export function routeChatGptRequestGrammar(
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void,
  permitted: () => Promise<boolean>
): boolean {
  if (!isChatGptRequestGrammarPopup(sender)) {
    sendResponse(stopChatGptRequestGrammar('invalid-sender'));
    return false;
  }
  const target = snapshotChatGptRequestGrammarAction(message);
  if (!target) {
    sendResponse(stopChatGptRequestGrammar('invalid-message'));
    return false;
  }
  void probeChatGptRequestGrammar(target, {
    permitted,
    interactiveLeaseClear: interactiveGrammarLeaseClear,
  })
    .then(
      result =>
        sendResponse(
          snapshotChatGptRequestGrammarResult(result) ?? stopChatGptRequestGrammar('result-invalid')
        ),
      () => sendResponse(stopChatGptRequestGrammar('result-invalid'))
    )
    .catch(() => {
      /* Closing the popup does not start another run. */
    });
  return true;
}
