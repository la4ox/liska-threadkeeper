import {
  REQUEST_SCOPE_SESSION_UNAVAILABLE,
  requestScopeView,
  snapshotRequestScopeView,
  type RequestScopeView,
} from '../lib/chatgpt-interactive-request-scope-contract';
import { selectedChatGptRequestGrammarTarget } from '../lib/chatgpt-request-grammar-contract';
import { getMessage } from '../lib/i18n';
import { sendMessage } from '../lib/messaging';
import { acceptChatGptRequestGrammarClick } from './chatgpt-request-grammar-tool';

const runningKeys = {
  preparing: 'chatGptInteractiveRequestScopePreparing',
  ready: 'chatGptInteractiveRequestScopeReady',
  finishing: 'chatGptInteractiveRequestScopeFinishing',
} as const;

function summary(view: RequestScopeView): string {
  switch (view.state) {
    case 'idle':
      return '';
    case 'error':
      return getMessage('chatGptInteractiveRequestScopeError', view.code);
    case 'running':
      return getMessage(runningKeys[view.phase]);
    case 'blocked':
      return getMessage('chatGptInteractiveRequestScopeUncertain');
    case 'final':
      if (view.status === 'interrupted')
        return getMessage('chatGptInteractiveRequestScopeInterrupted', view.cleanup);
      if (view.status === 'stopped')
        return getMessage('chatGptInteractiveRequestScopeStopped', [view.code, view.cleanup]);
      return getMessage('chatGptInteractiveRequestScopeObserved');
  }
}

const wired = new WeakSet<HTMLButtonElement>();

export function setupChatGptInteractiveRequestScopeTool(
  start: HTMLButtonElement,
  refresh: HTMLButtonElement,
  output: HTMLElement
): void {
  if (wired.has(start)) return;
  wired.add(start);
  let busy = false;
  async function display(load: () => Promise<unknown>): Promise<void> {
    if (busy) return;
    busy = true;
    start.disabled = true;
    refresh.disabled = true;
    let view: RequestScopeView;
    try {
      view = snapshotRequestScopeView(await load());
    } catch {
      view = REQUEST_SCOPE_SESSION_UNAVAILABLE;
    }
    output.hidden = view.state === 'idle';
    output.textContent = summary(view);
    start.disabled = view.state === 'running' || view.state === 'blocked';
    refresh.disabled = false;
    busy = false;
  }

  const read = () => display(() => sendMessage({ action: 'readChatGptInteractiveRequestScope' }));
  start.addEventListener('click', event => {
    if (start.disabled) return;
    acceptChatGptRequestGrammarClick(
      event,
      () =>
        void display(async () => {
          const tab = selectedChatGptRequestGrammarTarget(
            await chrome.tabs.query({ active: true, currentWindow: true })
          );
          return tab
            ? sendMessage({
                action: 'startChatGptInteractiveRequestScope',
                source: { tabId: tab.tabId, windowId: tab.windowId },
              })
            : requestScopeView({ state: 'error', code: 'source-required' });
        })
    );
  });
  refresh.addEventListener('click', event =>
    acceptChatGptRequestGrammarClick(event, () => void read())
  );
  void read();
}
