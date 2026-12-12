import {
  isScopeInteger,
  type RequestScopeSource,
} from './chatgpt-interactive-request-scope-contract';

export const BACKUP_CENTER_PATH = 'src/backup-center/index.html';

function isTabId(id: unknown): id is number {
  return isScopeInteger(id) && !Object.is(id, -0);
}

export function backupSource(tabId: unknown, windowId: unknown): RequestScopeSource | undefined {
  if (isTabId(tabId) && isTabId(windowId)) return Object.freeze({ tabId, windowId });
}

export function backupLaunchFragment(source: RequestScopeSource): string {
  return `#source=${source.tabId}:${source.windowId}`;
}

export function readBackupLaunch(url: string, canonical: string): RequestScopeSource | undefined {
  if (!url.startsWith(canonical)) return;
  const fragment = url.slice(canonical.length);
  const parts = /^#source=(0|[1-9][0-9]{0,15}):(0|[1-9][0-9]{0,15})$/u.exec(fragment);
  if (parts && parts[0] === fragment) return backupSource(Number(parts[1]), Number(parts[2]));
}
