import {
  SESSION_UNAVAILABLE,
  snapshotInteractiveGrammarView,
  type InteractiveGrammarView,
} from '../lib/chatgpt-interactive-grammar-contract';
import { selectedChatGptRequestGrammarTarget } from '../lib/chatgpt-request-grammar-contract';
import { getMessage } from '../lib/i18n';
import { sendMessage } from '../lib/messaging';
import {
  acceptChatGptRequestGrammarClick,
  summarizeChatGptGrammar,
} from './chatgpt-request-grammar-tool';

const runningKeys = {
  preparing: 'chatGptInteractiveGrammarPreparing',
  ready: 'chatGptInteractiveGrammarReady',
  finishing: 'chatGptInteractiveGrammarFinishing',
} as const;

function summary(view: InteractiveGrammarView): string {
  switch (view.state) {
    case 'idle':
      return '';
    case 'error':
      return getMessage('chatGptInteractiveGrammarError', view.code);
    case 'running':
      return getMessage(runningKeys[view.phase]);
    case 'interrupted':
      return getMessage('chatGptInteractiveGrammarUncertain');
    case 'final': {
      const { outcome } = view.record;
      if (outcome.status === 'interrupted')
        return getMessage('chatGptInteractiveGrammarInterrupted', outcome.cleanup);
      return summarizeChatGptGrammar(outcome, 'chatGptInteractiveGrammarObserved');
    }
  }
}

const wired = new WeakSet<HTMLButtonElement>();

export function setupChatGptInteractiveGrammarTool(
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
    let view: InteractiveGrammarView;
    try {
      view = snapshotInteractiveGrammarView(await load());
    } catch {
      view = SESSION_UNAVAILABLE;
    }
    output.hidden = view.state === 'idle';
    output.textContent = summary(view);
    start.disabled = view.state === 'running' || view.state === 'interrupted';
    refresh.disabled = false;
    busy = false;
  }

  const read = () => display(() => sendMessage({ action: 'readChatGptInteractiveGrammar' }));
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
            ? sendMessage({ action: 'startChatGptInteractiveGrammar', target })
            : { state: 'error', code: 'source-required' };
        })
    );
  });
  refresh.addEventListener('click', event =>
    acceptChatGptRequestGrammarClick(event, () => void read())
  );
  void read();
}
