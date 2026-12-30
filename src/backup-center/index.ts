import { BACKUP_CENTER_PATH, readBackupLaunch } from '../lib/backup-center-launch';
import type { RequestScopeSource } from '../lib/chatgpt-interactive-request-scope-contract';
import { getMessage } from '../lib/i18n';
import { BackupCenter, type BackupView } from './controller';
import { monitorBackupLifetime } from './lifetime';
import './styles.css';

function consumeLaunch(): RequestScopeSource | undefined {
  if (window.top !== window) return;
  const canonical = chrome.runtime.getURL(BACKUP_CENTER_PATH);
  const source = readBackupLaunch(location.href, canonical);
  try {
    if (location.href !== canonical) history.replaceState(null, '', canonical);
    if (
      location.href === canonical &&
      !(document as Document & { wasDiscarded?: boolean }).wasDiscarded
    )
      return source;
  } catch {
    // Unknown/noncanonical navigation is inert; never share the original URL.
  }
}

function control<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

function pageControls() {
  const slot = control<HTMLSelectElement>('slot');
  const ack = control<HTMLInputElement>('ack');
  const inspect = control<HTMLButtonElement>('inspect');
  const observe = control<HTMLButtonElement>('observe');
  const retain = control<HTMLButtonElement>('retain');
  const forget = control<HTMLButtonElement>('forget');
  const status = control('status');
  let labels: readonly string[] | undefined;

  return {
    bind(controller: BackupCenter) {
      slot.addEventListener('change', event => controller.select(event, slot.selectedIndex - 1));
      ack.addEventListener('change', event => controller.acknowledge(event, ack.checked));
      inspect.addEventListener('click', event => {
        void controller.inspect(event);
      });
      observe.addEventListener('click', event => {
        void controller.observe(event);
      });
      retain.addEventListener('click', event => {
        void controller.retain(event);
      });
      forget.addEventListener('click', event => {
        void controller.forget(event);
      });
    },
    render(view: BackupView) {
      if (view.labels !== labels) {
        labels = view.labels;
        slot.length = 1;
        for (const label of labels) {
          const option = document.createElement('option');
          option.textContent = label;
          slot.add(option);
        }
      }
      slot.selectedIndex = view.selected + 1;
      slot.disabled = !view.canSelect;
      inspect.disabled = !view.canInspect;
      ack.disabled = !view.canAcknowledge;
      ack.checked = view.acknowledged;
      observe.disabled = !view.canObserve;
      retain.disabled = !view.canRetain;
      forget.disabled = !view.canForget;
      status.textContent = getMessage('backupCenter_' + view.status);
    },
  };
}

async function getLaunchedTab(source: RequestScopeSource | undefined) {
  if (!source) return;
  try {
    const tab = await chrome.tabs.getCurrent();
    if (
      tab?.id !== undefined &&
      tab.id !== source.tabId &&
      !tab.discarded &&
      tab.windowId === source.windowId &&
      tab.openerTabId === source.tabId
    )
      return tab.id;
  } catch {
    // Direct opens, restored tabs and invalid source handoffs are not action surfaces.
  }
}

async function init(source: RequestScopeSource | undefined) {
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = element.dataset.i18n!;
    const translated = getMessage(key);
    if (translated !== key) element.textContent = translated;
  }
  document.documentElement.lang = chrome.i18n.getUILanguage();
  const controls = pageControls();
  const tabId = await getLaunchedTab(source);
  const controller = new BackupCenter(
    tabId === undefined ? undefined : source,
    request => chrome.runtime.sendMessage(request),
    controls.render,
    tabId
  );
  if (source && tabId !== undefined)
    monitorBackupLifetime(source, tabId, () => controller.invalidateSource());
  controls.bind(controller);
  await controller.start();
}

void init(consumeLaunch());
