import { HEADER_NAMES_MARKER } from '../lib/chatgpt-interactive-header-names-evidence';
import { CHATGPT_GRAMMAR_ROOT } from '../lib/chatgpt-request-grammar-contract';
import {
  HEADER_NAMES_BIRTH_PREFIX,
  readHeaderNamesBirth,
} from './chatgpt-interactive-header-names-probe';
import {
  bounded,
  CLEANUP_MS,
  disposableNavigation,
  removeOwnedTab,
  topFrameEntry,
  type BrowserApi,
} from './chatgpt-request-grammar-probe';
import type { OwnedHeaderNamesTab } from './chatgpt-interactive-header-names-session';

export function headerNamesMarker(nonce: string): string {
  return `${CHATGPT_GRAMMAR_ROOT}${HEADER_NAMES_MARKER}${nonce}`;
}

export async function confirmedHeaderNamesTabAbsent(tabId: number): Promise<boolean> {
  try {
    // A failed get/remove is not proof of closure; the tab may have moved to another window.
    const tabs = await bounded(chrome.tabs.query({}), CLEANUP_MS);
    return !tabs.some(tab => tab.id === tabId);
  } catch {
    return false;
  }
}

async function currentNavigation(api: BrowserApi, owner: OwnedHeaderNamesTab) {
  const tab = await bounded(api.tabs.get(owner.tabId), CLEANUP_MS);
  if (tab.id !== owner.tabId) return 'changed';
  const marker = headerNamesMarker(owner.nonce);
  const navigation = disposableNavigation(tab, marker, owner.windowId, owner.allowActive, true);
  return navigation === 'waiting' && tab.pendingUrl && tab.pendingUrl !== marker
    ? 'changed'
    : navigation;
}

async function stillProvesBirth(api: BrowserApi, owner: OwnedHeaderNamesTab): Promise<boolean> {
  const witness = topFrameEntry(
    await bounded(
      api.scripting.executeScript({
        target: { tabId: owner.tabId, frameIds: [0] },
        world: 'ISOLATED',
        injectImmediately: true,
        func: readHeaderNamesBirth,
        args: [],
      }),
      CLEANUP_MS
    )
  );
  // For a recovered bound-only lease, validate the nonce but never pin the returned ID.
  return (
    witness?.result === `${HEADER_NAMES_BIRTH_PREFIX}marker:${owner.nonce}` &&
    (owner.documentId === null || witness.documentId === owner.documentId)
  );
}

export async function closeInteractiveHeaderNamesTab(
  api: BrowserApi,
  owner: OwnedHeaderNamesTab,
  recovered: boolean
): Promise<boolean> {
  try {
    const nav = await currentNavigation(api, owner);
    if (nav === 'changed') return false;
    if (nav === 'target') {
      if (!(await stillProvesBirth(api, owner))) return false;
      if ((await currentNavigation(api, owner)) !== 'target') return false;
    } else if (recovered || owner.documentId !== null) return false;
    return (
      (await removeOwnedTab(api, owner.tabId)) || (await confirmedHeaderNamesTabAbsent(owner.tabId))
    );
  } catch {
    return confirmedHeaderNamesTabAbsent(owner.tabId);
  }
}
