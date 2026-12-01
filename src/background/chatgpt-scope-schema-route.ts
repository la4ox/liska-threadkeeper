import {
  inspectChatGptScopeSchema,
  snapshotChatGptScopeSchemaAction,
  stopChatGptScopeSchema,
} from '../lib/chatgpt-scope-schema-contract';
import { isChatGptScopeSchemaPopup, probeChatGptScopeSchema } from './chatgpt-scope-schema-probe';

/** Closed route: the original popup envelope is validated before any generic detachment. */
export function routeChatGptScopeSchema(
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void,
  permitted: () => Promise<boolean>
): boolean {
  if (!isChatGptScopeSchemaPopup(sender)) {
    sendResponse(stopChatGptScopeSchema('invalid-sender'));
    return false;
  }
  const target = snapshotChatGptScopeSchemaAction(message);
  if (!target) {
    sendResponse(stopChatGptScopeSchema('invalid-message'));
    return false;
  }
  void probeChatGptScopeSchema(target, { permitted })
    .then(
      result => {
        const snapshot = inspectChatGptScopeSchema('result', result);
        sendResponse(
          snapshot.kind === 'result' ? snapshot.result : stopChatGptScopeSchema('result-invalid')
        );
      },
      () => sendResponse(stopChatGptScopeSchema('result-invalid'))
    )
    .catch(() => {
      /* The popup may close; never redispatch. */
    });
  return true;
}
