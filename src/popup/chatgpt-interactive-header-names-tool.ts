import {
  HEADER_NAMES_SESSION_UNAVAILABLE,
  headerNamesView,
  snapshotHeaderNamesView,
  type HeaderNamesView,
} from '../lib/chatgpt-interactive-header-names-contract';
import { selectedChatGptRequestGrammarTarget } from '../lib/chatgpt-request-grammar-contract';
import { getMessage } from '../lib/i18n';
import { sendMessage } from '../lib/messaging';
import { acceptChatGptRequestGrammarClick } from './chatgpt-request-grammar-tool';

const runningKeys = {
  preparing: 'chatGptInteractiveHeaderNamesPreparing',
  ready: 'chatGptInteractiveHeaderNamesReady',
  finishing: 'chatGptInteractiveHeaderNamesFinishing',
} as const;

function summary(view: HeaderNamesView): string {
  switch (view.state) {
    case 'idle':
      return '';
    case 'error':
      return getMessage('chatGptInteractiveHeaderNamesError', view.code);
    case 'running':
      return getMessage(runningKeys[view.phase]);
    case 'interrupted':
      return getMessage('chatGptInteractiveHeaderNamesUncertain');
    case 'final': {
      const { outcome } = view.record;
      if (outcome.status === 'interrupted')
        return getMessage('chatGptInteractiveHeaderNamesInterrupted', outcome.cleanup);
      if (outcome.status === 'stopped')
        return getMessage('chatGptInteractiveHeaderNamesStopped', [outcome.code, outcome.cleanup]);
      const summary = getMessage('chatGptInteractiveHeaderNamesObserved');
      return outcome.headerNames.length ? `${summary}\n${outcome.headerNames.join(', ')}` : summary;
    }
  }
}

const wired = new WeakSet<HTMLButtonElement>();

export function setupChatGptInteractiveHeaderNamesTool(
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
    let view: HeaderNamesView;
    try {
      view = snapshotHeaderNamesView(await load());
    } catch {
      view = HEADER_NAMES_SESSION_UNAVAILABLE;
    }
    output.hidden = view.state === 'idle';
    output.textContent = summary(view);
    start.disabled = view.state === 'running' || view.state === 'interrupted';
    refresh.disabled = false;
    busy = false;
  }

  const read = () => display(() => sendMessage({ action: 'readChatGptInteractiveHeaderNames' }));
  start.addEventListener('click', event => {
    if (start.disabled) return;
    acceptChatGptRequestGrammarClick(
      event,
      () =>
        void display(async () => {
          // Begin the active-tab snapshot directly in the trusted click, before any unrelated wait.
          const target = selectedChatGptRequestGrammarTarget(
            await chrome.tabs.query({ active: true, currentWindow: true })
          );
          return target
            ? sendMessage({ action: 'startChatGptInteractiveHeaderNames', target })
            : headerNamesView({ state: 'error', code: 'source-required' });
        })
    );
  });
  refresh.addEventListener('click', event =>
    acceptChatGptRequestGrammarClick(event, () => void read())
  );
  void read();
}
