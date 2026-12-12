import {
  BACKUP_CENTER_PATH,
  backupLaunchFragment,
  backupSource,
} from '../lib/backup-center-launch';
import { selectedChatGptRequestGrammarTarget } from '../lib/chatgpt-request-grammar-contract';
import { getMessage } from '../lib/i18n';

export function setupBackupCenterLauncher(button: HTMLButtonElement, status: HTMLElement) {
  let busy = false;
  button.addEventListener('click', event => {
    if (!event.isTrusted || busy) return;
    busy = button.disabled = true;
    status.textContent = '';
    void openBackupCenter()
      .then(
        opened => {
          if (!opened) status.textContent = getMessage('backupCenter_sourceRequired');
        },
        () => {
          status.textContent = getMessage('backupCenter_openFailed');
        }
      )
      .finally(() => {
        busy = button.disabled = false;
      });
  });
  button.disabled = false;
}

async function openBackupCenter(): Promise<boolean> {
  const active = selectedChatGptRequestGrammarTarget(
    await chrome.tabs.query({
      active: true,
      currentWindow: true,
    })
  );
  const source = active && backupSource(active.tabId, active.windowId);
  if (!source) return false;
  await chrome.tabs.create({
    active: true,
    windowId: source.windowId,
    openerTabId: source.tabId,
    url: chrome.runtime.getURL(BACKUP_CENTER_PATH) + backupLaunchFragment(source),
  });
  return true;
}
