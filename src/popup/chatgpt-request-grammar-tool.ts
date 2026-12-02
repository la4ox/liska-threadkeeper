import {
  selectedChatGptRequestGrammarTarget,
  snapshotChatGptRequestGrammarResult,
  stopChatGptRequestGrammar,
  type ChatGptRequestGrammarResult,
} from '../lib/chatgpt-request-grammar-contract';
import { getMessage } from '../lib/i18n';
import { sendMessage } from '../lib/messaging';

/** Exposed for testing the sole dispatch trigger without a real keyboard or mouse. */
export function acceptChatGptRequestGrammarClick(event: Event, run: () => void): void {
  if (event.isTrusted) run();
}

export function summarizeChatGptGrammar(
  evidence: ChatGptRequestGrammarResult,
  observedMessage = 'chatGptRequestGrammarObserved'
): string {
  const details = [
    `birthVerified=${evidence.birthVerified}`,
    `mainReaderReached=${evidence.mainReaderReached}`,
    `observerReady=${evidence.observerReady}`,
    `cleanup=${evidence.cleanup}`,
  ].join(' · ');
  if (evidence.status === 'stopped') {
    const message =
      evidence.code === 'page-timeout'
        ? getMessage('chatGptRequestGrammarPageTimeout')
        : getMessage('chatGptRequestGrammarStopped', evidence.code);
    return `${message}\n${details}`;
  }
  const { candidate } = evidence;
  return [
    getMessage(observedMessage),
    `${evidence.transport} · ${candidate.route} · ${candidate.method}`,
    ...candidate.knownQuery.map(
      row => `${row.name}: ${row.occurrences} (${row.valueClasses.join(', ')})`
    ),
    `unknownNamePresent=${candidate.unknownNamePresent} · duplicateKnownName=${candidate.duplicateKnownName} · ambiguousRawEncoding=${candidate.ambiguousRawEncoding}`,
    details,
  ].join('\n');
}

const wiredButtons = new WeakSet<HTMLButtonElement>();

export function setupChatGptRequestGrammarTool(
  button: HTMLButtonElement,
  output: HTMLElement
): void {
  if (wiredButtons.has(button)) return;
  wiredButtons.add(button);
  let running = false;
  const run = async (): Promise<void> => {
    if (running) return;
    running = true;
    button.disabled = true;
    output.hidden = false;
    output.textContent = getMessage('chatGptRequestGrammarRunning');
    try {
      // The click initiates the active-tab snapshot before any unrelated await.
      const target = selectedChatGptRequestGrammarTarget(
        await chrome.tabs.query({ active: true, currentWindow: true })
      );
      const raw: unknown = target
        ? await sendMessage({ action: 'probeChatGptRequestGrammar', target })
        : stopChatGptRequestGrammar('source-required');
      output.textContent = summarizeChatGptGrammar(
        snapshotChatGptRequestGrammarResult(raw) ?? stopChatGptRequestGrammar('result-invalid')
      );
    } catch {
      output.textContent = summarizeChatGptGrammar(stopChatGptRequestGrammar('result-invalid'));
    } finally {
      running = false;
      button.disabled = false;
    }
  };
  button.addEventListener('click', event => {
    acceptChatGptRequestGrammarClick(event, () => void run());
  });
  button.disabled = false;
}
