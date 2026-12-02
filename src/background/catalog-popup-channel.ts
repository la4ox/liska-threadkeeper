import { isAuthorizedClaudeListProbeSender } from './claude-list-probe';

export type Send = (value: unknown) => void;
export function exactPopup(sender: chrome.runtime.MessageSender): boolean {
  return (
    !!chrome.runtime.id &&
    (sender.origin === undefined || sender.origin === 'chrome-extension://' + chrome.runtime.id) &&
    (sender.frameId === undefined || sender.frameId === 0) &&
    (sender.documentLifecycle === undefined || sender.documentLifecycle === 'active') &&
    isAuthorizedClaudeListProbeSender(
      sender,
      chrome.runtime.id,
      chrome.runtime.getURL('src/popup/index.html')
    )
  );
}
type Failure = 'invalid-sender' | 'invalid-message' | 'result-invalid';
export function replyChannel<T>(
  send: Send,
  snapshot: (value: unknown) => T | undefined,
  failure: (code: Failure) => T
) {
  const reply = (raw: unknown) => {
    const receipt = snapshot(raw) ?? failure('result-invalid');
    try {
      send(receipt);
    } catch {
      /* popup closure is not cancellation */
    }
  };
  return {
    reject(code: Failure) {
      reply(failure(code));
      return false;
    },
    run(work: Promise<T>) {
      void work.then(reply, () => reply(failure('result-invalid')));
      return true;
    },
  };
}
export interface CollectionServices {
  operations: Set<number>;
  permitted: () => Promise<boolean>;
}
