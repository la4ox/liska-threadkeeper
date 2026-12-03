import type { CollectorSource } from '../lib/claude-account-collector-contract';

/** Purely ephemeral popup selection. No DOM attributes, storage, logs or automatic messages. */
export class CandidateSelection {
  generation = 0;
  offer?: { handle: string; source: CollectorSource; slotId: string };
  private cleanup?: () => void;
  constructor(private readonly button: HTMLButtonElement) {}
  clear = () => {
    this.generation++;
    this.offer = undefined;
    this.button.disabled = true;
    this.cleanup?.();
    this.cleanup = undefined;
  };
  watch(source: CollectorSource) {
    const update = (id: number, info: chrome.tabs.TabChangeInfo) => {
      if (id === source.tabId && (info.url !== undefined || info.status === 'loading'))
        this.clear();
    };
    const activate = (info: chrome.tabs.TabActiveInfo) => {
      if (info.windowId === source.windowId && info.tabId !== source.tabId) this.clear();
    };
    const focus = (id: number) => {
      if (id !== source.windowId) this.clear();
    };
    const timer = setTimeout(this.clear, 120_000);
    this.cleanup = () => {
      clearTimeout(timer);
      chrome.tabs.onUpdated?.removeListener(update);
      chrome.tabs.onActivated?.removeListener(activate);
      chrome.windows?.onFocusChanged?.removeListener(focus);
      window.removeEventListener('pagehide', this.clear);
    };
    try {
      chrome.tabs.onUpdated.addListener(update);
      chrome.tabs.onActivated.addListener(activate);
      chrome.windows.onFocusChanged.addListener(focus);
      window.addEventListener('pagehide', this.clear);
      return true;
    } catch {
      this.cleanup();
      this.cleanup = undefined;
      return false;
    }
  }
}
