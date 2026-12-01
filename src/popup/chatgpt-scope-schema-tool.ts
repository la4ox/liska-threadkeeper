import {
  inspectChatGptScopeSchema,
  selectedChatGptScopeSchemaTarget,
  stopChatGptScopeSchema,
} from '../lib/chatgpt-scope-schema-contract';
import { getMessage } from '../lib/i18n';
import { sendMessage } from '../lib/messaging';

/** Neither popup initialization nor synthetic clicks are dispatch paths. */
export function acceptChatGptScopeSchemaClick(event: Event, run: () => void): void {
  if (event.isTrusted) run();
}

const wiredButtons = new WeakSet<HTMLButtonElement>();

export function setupChatGptScopeSchemaTool(button: HTMLButtonElement, output: HTMLElement): void {
  if (wiredButtons.has(button)) return;
  wiredButtons.add(button);
  let running = false;
  const run = async (): Promise<void> => {
    if (running) return;
    running = true;
    button.disabled = true;
    output.hidden = false;
    output.textContent = getMessage('chatGptScopeSchemaRunning');
    try {
      // The first await of the trusted click freezes the active top-frame source.
      const target = selectedChatGptScopeSchemaTarget(
        await chrome.tabs.query({ active: true, currentWindow: true })
      );
      const raw: unknown = target
        ? await sendMessage({ action: 'probeChatGptScopeSchema', target })
        : stopChatGptScopeSchema('source-required');
      const checked = inspectChatGptScopeSchema('result', raw);
      const evidence =
        checked.kind === 'result' ? checked.result : stopChatGptScopeSchema('result-invalid');
      if (evidence.status === 'observed') {
        output.textContent = [
          getMessage('chatGptScopeSchemaObserved', [String(evidence.headerNames.length)]),
          ...evidence.headerNames,
        ].join('\n');
      } else {
        const status = evidence.httpStatus === null ? '' : ` (HTTP ${evidence.httpStatus})`;
        output.textContent = getMessage('chatGptScopeSchemaStopped', `${evidence.code}${status}`);
      }
    } catch {
      output.textContent = getMessage('chatGptScopeSchemaStopped', 'result-invalid');
    } finally {
      running = false;
      button.disabled = false;
    }
  };
  button.addEventListener('click', event => {
    acceptChatGptScopeSchemaClick(event, () => void run());
  });
  button.disabled = false;
}
