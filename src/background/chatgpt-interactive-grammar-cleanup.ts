import {
  CHATGPT_GRAMMAR_MARKER,
  CHATGPT_GRAMMAR_ROOT,
} from '../lib/chatgpt-request-grammar-contract';
import {
  bounded,
  CLEANUP_MS,
  disposableNavigation,
  readChatGptRequestGrammarBirth,
  removeOwnedTab,
  topFrameEntry,
  type BrowserApi,
} from './chatgpt-request-grammar-probe';
import type { OwnedGrammarTab } from './chatgpt-interactive-grammar-session';

export function grammarMarker(nonce: string): string {
  return `${CHATGPT_GRAMMAR_ROOT}${CHATGPT_GRAMMAR_MARKER}${nonce}`;
}

export async function confirmedGrammarTabAbsent(tabId: number): Promise<boolean> {
  try {
    // A failed get/remove is not proof of closure; the tab may have moved to another window.
    const tabs = await bounded(chrome.tabs.query({}), CLEANUP_MS);
    return !tabs.some(tab => tab.id === tabId);
  } catch {
    return false;
  }
}

async function currentNavigation(api: BrowserApi, owner: OwnedGrammarTab) {
  const tab = await bounded(api.tabs.get(owner.tabId), CLEANUP_MS);
  if (tab.id !== owner.tabId) return 'changed';
  return disposableNavigation(
    tab,
    grammarMarker(owner.nonce),
    owner.windowId,
    owner.allowActive,
    true
  );
}

async function stillProvesBirth(api: BrowserApi, owner: OwnedGrammarTab): Promise<boolean> {
  const witness = topFrameEntry(
    await bounded(
      api.scripting.executeScript({
        target: { tabId: owner.tabId, frameIds: [0] },
        world: 'ISOLATED',
        injectImmediately: true,
        func: readChatGptRequestGrammarBirth,
        args: [],
      }),
      CLEANUP_MS
    )
  );
  // For a recovered bound-only lease, validate the nonce but never pin the returned ID.
  return (
    witness?.result === `liska-chatgpt-request-grammar-birth/1:marker:${owner.nonce}` &&
    (owner.documentId === null || witness.documentId === owner.documentId)
  );
}

export async function closeInteractiveGrammarTab(
  api: BrowserApi,
  owner: OwnedGrammarTab,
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
      (await removeOwnedTab(api, owner.tabId)) || (await confirmedGrammarTabAbsent(owner.tabId))
    );
  } catch {
    return confirmedGrammarTabAbsent(owner.tabId);
  }
}
