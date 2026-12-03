import type { CollectorSource } from '../lib/claude-account-collector-contract';
import type { CandidateRequest } from '../lib/claude-candidate-contract';
import type { ClaudeListObservedRecord } from '../update-discovery/claude/contracts';
import type { CollectorBrowser } from './claude-account-collector-lifecycle';

/** Private, bounded, detached snapshots. Neither source bytes nor observation cross the popup channel. */
export interface CandidateWitness {
  selectedBytes: string;
  pausedBytes: string;
  observed: ClaudeListObservedRecord;
  documentId: string;
}
export function sameSource(a: CollectorSource, b: CollectorSource) {
  return a.tabId === b.tabId && a.windowId === b.windowId && a.url === b.url;
}
function watch(api: CollectorBrowser, source: CollectorSource, invalidate: () => void) {
  const update = (id: number, info: chrome.tabs.TabChangeInfo) => {
    if (id === source.tabId && (info.url !== undefined || info.status === 'loading')) invalidate();
  };
  const activated = (info: chrome.tabs.TabActiveInfo) => {
    if (info.windowId === source.windowId && info.tabId !== source.tabId) invalidate();
  };
  const focus = (id: number) => {
    if (id !== source.windowId) invalidate();
  };
  const close = () => {
    for (const remove of [
      () => api.tabs.onUpdated.removeListener(update),
      () => api.tabs.onActivated.removeListener(activated),
      () => api.windows.onFocusChanged.removeListener(focus),
    ]) {
      try {
        remove();
      } catch {
        /* Invalidated browser context: the aborted lease cannot authorize work. */
      }
    }
  };
  try {
    api.tabs.onUpdated.addListener(update);
    api.tabs.onActivated.addListener(activated);
    api.windows.onFocusChanged.addListener(focus);
    return close;
  } catch (error) {
    close();
    throw error;
  }
}
function lease(
  witness: CandidateWitness,
  source: CollectorSource,
  api: CollectorBrowser,
  expire: () => void
) {
  const controller = new AbortController(),
    expires = Date.now() + 120_000;
  const close = () => {
    if (controller.signal.aborted) return;
    controller.abort();
    clearTimeout(timer);
    try {
      unwatch();
    } finally {
      expire();
    }
  };
  const unwatch = watch(api, source, close);
  const timer = setTimeout(close, 120_000);
  return { witness, source, signal: controller.signal, close, expires };
}
export type CandidateLease = ReturnType<typeof lease>;
/** One offer per worker, replaced even by an empty/failed recheck. A new popup cannot inherit it. */
export class CandidateOffers {
  private epoch = 0;
  private current?: { handle: string; popup: string; slotId: string; lease: CandidateLease };
  begin(popup: string | undefined, slotId: string, source: CollectorSource, api: CollectorBrowser) {
    this.current?.lease.close();
    const epoch = ++this.epoch;
    const stage = (witness: CandidateWitness) => {
      if (!popup || epoch !== this.epoch || this.current) return;
      try {
        const handle = crypto.randomUUID();
        const active = lease(witness, source, api, () => {
          if (this.current?.handle === handle) this.current = undefined;
        });
        this.current = { handle, popup, slotId, lease: active };
      } catch {
        /* An unavailable handle must not invalidate the independent read-only comparison. */
      }
    };
    const finish = (success: boolean) => {
      if (epoch !== this.epoch) return;
      if (success && this.current && Date.now() < this.current.lease.expires)
        return this.current.handle;
      this.current?.lease.close();
    };
    return { stage, finish };
  }
  take(request: CandidateRequest, popup: string | undefined) {
    const item = this.current;
    if (!item || item.handle !== request.handle || item.popup !== popup) return;
    this.current = undefined;
    if (
      item.slotId !== request.slotId ||
      !sameSource(item.lease.source, request.source) ||
      item.lease.signal.aborted ||
      Date.now() >= item.lease.expires
    ) {
      item.lease.close();
      return;
    }
    return item.lease;
  }
}
export const workerOffers = new CandidateOffers();
