import type { RequestScopeSource } from '../lib/chatgpt-interactive-request-scope-contract';

export function monitorBackupLifetime(
  source: RequestScopeSource,
  tabId: number,
  invalidateSource: () => void
) {
  const lifetime = new AbortController();
  const invalidate = () => {
    lifetime.abort();
    chrome.tabs.onUpdated.removeListener(updated);
    chrome.tabs.onRemoved.removeListener(removedOrDetached);
    chrome.tabs.onDetached.removeListener(removedOrDetached);
    chrome.tabs.onReplaced.removeListener(replaced);
    invalidateSource();
  };
  const removedOrDetached = (id: number) => {
    if (id === source.tabId || id === tabId) invalidate();
  };
  const replaced = (_added: number, removed: number) => removedOrDetached(removed);
  const updated = (id: number, change: chrome.tabs.TabChangeInfo) => {
    if (
      id === source.tabId &&
      (change.url !== undefined || change.status === 'loading' || change.discarded === true)
    )
      invalidate();
  };
  chrome.tabs.onUpdated.addListener(updated);
  chrome.tabs.onRemoved.addListener(removedOrDetached);
  chrome.tabs.onDetached.addListener(removedOrDetached);
  chrome.tabs.onReplaced.addListener(replaced);
  for (const event of ['pagehide', 'hashchange', 'popstate']) {
    window.addEventListener(event, invalidate, { signal: lifetime.signal });
  }
  document.addEventListener('freeze', invalidate, { signal: lifetime.signal });
}
