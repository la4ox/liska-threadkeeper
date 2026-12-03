import {
  REQUEST_SCOPE_BIRTH,
  REQUEST_SCOPE_MARKER,
  REQUEST_SCOPE_PAGE_MS,
  parseRequestScopeWire,
  type RequestScopeStop,
  type RequestScopeTerminal,
} from '../lib/chatgpt-interactive-request-scope-wire';
import { CHATGPT_GRAMMAR_ROOT } from '../lib/chatgpt-request-grammar-contract';
import type { OwnedScopeTab, ScopeIdentity } from './chatgpt-interactive-request-scope-session';
import {
  bounded,
  CLEANUP_MS,
  DEADLINE,
  disposableNavigation,
  POLL_MS,
  removeOwnedTab,
  safeId,
  topFrameEntry,
  type BrowserApi,
} from './chatgpt-request-grammar-probe';

export const scopePageDeadline = (id: ScopeIdentity) => id.startedAt + REQUEST_SCOPE_PAGE_MS;
const markerToken = (id: ScopeIdentity, nonce: string) => `${nonce}.${scopePageDeadline(id)}`;
export const scopeMarker = (id: ScopeIdentity, nonce: string) =>
  CHATGPT_GRAMMAR_ROOT + REQUEST_SCOPE_MARKER + markerToken(id, nonce);

type Stopped = Extract<RequestScopeTerminal, { status: 'stopped' }>;
export const scopeStopped = (code: RequestScopeStop): Stopped => ({ status: 'stopped', code });

export interface ScopeRun {
  readonly api: BrowserApi;
  readonly id: ScopeIdentity;
  readonly remaining: () => number;
  readonly windowId: number;
  progress?: 'ready' | 'pending';
}

/** Serialized into the top-frame ISOLATED world; no current-location authorization. */
export function readRequestScopeBirth(): string | null {
  const latch = Object.getOwnPropertyDescriptor(
    globalThis,
    '__liskaChatGptInteractiveRequestScopeBirth'
  );
  if (
    !latch ||
    latch.configurable !== false ||
    latch.enumerable !== false ||
    latch.writable !== false
  )
    return null;
  const value: unknown = latch.value;
  return typeof value === 'string' && value.length <= 200 ? value : null;
}

/** Serialized MAIN reader only transports a bounded primitive; worker validates the exact wire. */
export function readRequestScopePageWire(token: string): string {
  try {
    const href = window.location.href;
    if (
      href !== `https://chatgpt.com/#liska-chatgpt-interactive-request-scope-v1=${token}` &&
      href !== 'https://chatgpt.com/'
    )
      return 'liska-chatgpt-interactive-request-scope-wire/1:route-mismatch';
    let nonce = '';
    for (let i = 0; i < token.length && token[i] !== '.'; i += 1) nonce += token[i];
    const slot = Object.getOwnPropertyDescriptor(
      window,
      `__liskaChatGptInteractiveRequestScope_${nonce}`
    );
    if (!slot) return 'liska-chatgpt-interactive-request-scope-wire/1:missing';
    if (!slot.configurable && !slot.writable && !slot.enumerable) {
      const reader: unknown = slot.value;
      if (typeof reader === 'function') {
        const wire: unknown = reader();
        if (typeof wire === 'string' && wire.length <= 320) return wire;
      }
    }
  } catch {
    // No Chrome assimilation of arbitrary objects and no page exception text.
  }
  return 'liska-chatgpt-interactive-request-scope-wire/1:invalid';
}

async function birth(api: BrowserApi, tabId: number, remaining: number) {
  return topFrameEntry(
    await bounded(
      api.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: 'ISOLATED',
        injectImmediately: true,
        func: readRequestScopeBirth,
        args: [],
      }),
      remaining
    )
  );
}

function expectedBirth(id: ScopeIdentity, nonce: string): string {
  return REQUEST_SCOPE_BIRTH + 'marker:' + markerToken(id, nonce);
}

async function proveBirth(run: ScopeRun, tabId: number, nonce: string): Promise<string | Stopped> {
  try {
    const entry = await birth(run.api, tabId, run.remaining());
    if (run.remaining() <= 0) throw DEADLINE;
    if (!entry) return scopeStopped('result-invalid');
    if (entry.result === expectedBirth(run.id, nonce)) return entry.documentId;
    if (entry.result === null) return scopeStopped('birth-unavailable');
    if (
      entry.result === REQUEST_SCOPE_BIRTH + 'other' ||
      (typeof entry.result === 'string' &&
        /^liska-chatgpt-interactive-request-scope-birth\/1:marker:[a-z0-9-]{16,128}\.[1-9][0-9]{0,12}(?![\s\S])/.test(
          entry.result
        ))
    )
      return scopeStopped('navigation-changed');
    return scopeStopped('result-invalid');
  } catch (error) {
    if (error === DEADLINE) throw error;
    return scopeStopped('birth-unavailable');
  }
}

type MainRead = 'ready' | 'pending' | 'waiting' | RequestScopeTerminal;

export async function readPinnedRequestScope(
  run: ScopeRun,
  owner: OwnedScopeTab & { documentId: string }
): Promise<MainRead> {
  const { tabId, documentId, nonce } = owner;
  try {
    const raw = await bounded(
      run.api.scripting.executeScript({
        target: { tabId, documentIds: [documentId] },
        world: 'MAIN',
        injectImmediately: true,
        func: readRequestScopePageWire,
        args: [markerToken(run.id, nonce)],
      }),
      run.remaining()
    );
    if (run.remaining() <= 0) throw DEADLINE;
    const entry = topFrameEntry(raw);
    if (!entry) return scopeStopped('result-invalid');
    if (entry.documentId !== documentId) return scopeStopped('document-replaced');
    return interpret(run, parseRequestScopeWire(entry.result, nonce));
  } catch (error) {
    if (error === DEADLINE) throw error;
    return scopeStopped('document-replaced');
  }
}

function interpret(run: ScopeRun, wire: ReturnType<typeof parseRequestScopeWire>): MainRead {
  switch (wire.kind) {
    case 'terminal':
      return wire.terminal;
    case 'pending':
      return (run.progress = 'pending');
    case 'ready':
      return run.progress === 'pending' ? scopeStopped('result-invalid') : (run.progress = 'ready');
    case 'missing':
      return run.progress ? scopeStopped('result-invalid') : 'waiting';
    case 'not-armed':
      return scopeStopped(run.progress ? 'result-invalid' : 'hook-unavailable');
    case 'route-mismatch':
      return scopeStopped('navigation-changed');
    case 'invalid':
      return scopeStopped('result-invalid');
  }
}

interface Lifecycle {
  pin(documentId: string): Promise<void>;
  activate(
    owner: OwnedScopeTab & { documentId: string }
  ): Promise<RequestScopeTerminal | undefined>;
  allowsActive(): boolean;
}

export async function pollRequestScope(
  run: ScopeRun,
  owner: OwnedScopeTab,
  hooks: Lifecycle
): Promise<RequestScopeTerminal> {
  const { tabId, nonce } = owner;
  const marker = scopeMarker(run.id, nonce);
  let documentId: string | undefined;
  while (run.remaining() > 0) {
    const tab = await bounded(run.api.tabs.get(tabId), run.remaining());
    if (run.remaining() <= 0) break;
    const nav = disposableNavigation(tab, marker, run.windowId, hooks.allowsActive(), true);
    if (tab.id !== tabId || nav === 'changed') return scopeStopped('navigation-changed');
    if (nav === 'target') {
      if (!documentId) {
        const evidence = await proveBirth(run, tabId, nonce);
        if (typeof evidence !== 'string') return evidence;
        documentId = evidence;
        await hooks.pin(documentId);
      }
      if (run.remaining() <= 0) break;
      const pinned = { ...owner, documentId };
      const read = await readPinnedRequestScope(run, pinned);
      if (typeof read !== 'string') return read;
      if (read === 'ready' && !hooks.allowsActive()) {
        const terminal = await hooks.activate(pinned);
        if (terminal) return terminal;
      }
    }
    if (run.remaining() > 0)
      await new Promise<void>(resolve => setTimeout(resolve, Math.min(run.remaining(), POLL_MS)));
  }
  return scopeStopped('worker-timeout');
}

export async function confirmedScopeTabAbsent(tabId: number): Promise<boolean> {
  try {
    const tabs = await bounded(chrome.tabs.query({}), CLEANUP_MS);
    return Array.isArray(tabs) && tabs.every(tab => safeId(tab?.id) && tab.id !== tabId);
  } catch {
    return false;
  }
}

export async function closeRequestScopeTab(
  api: BrowserApi,
  id: ScopeIdentity,
  owner: OwnedScopeTab,
  recovered: boolean,
  assertCurrent: () => Promise<void>
): Promise<boolean> {
  const marker = scopeMarker(id, owner.nonce);
  const navigation = async () => {
    const tab = await bounded(api.tabs.get(owner.tabId), CLEANUP_MS);
    if (tab.id !== owner.tabId) return 'changed';
    const nav = disposableNavigation(tab, marker, owner.windowId, owner.allowActive, true);
    return nav === 'waiting' && tab.pendingUrl && tab.pendingUrl !== marker ? 'changed' : nav;
  };
  try {
    await bounded(assertCurrent(), CLEANUP_MS);
    const nav = await navigation();
    if (nav === 'changed') return false;
    if (nav === 'target') {
      if ((await navigation()) !== 'target') return false;
      // A same-URL replacement can pass both tab snapshots. Keep the exact document
      // proof last; Chrome's subsequent remove by tab ID is not atomic with it.
      const entry = await birth(api, owner.tabId, CLEANUP_MS);
      if (
        entry?.result !== expectedBirth(id, owner.nonce) ||
        (owner.documentId !== null && entry.documentId !== owner.documentId)
      )
        return false;
    } else if (recovered || owner.documentId !== null) return false;
    await removeOwnedTab(api, owner.tabId);
  } catch {
    // Lost tab/get/remove is not proof of closure; verify across all windows.
  }
  return confirmedScopeTabAbsent(owner.tabId);
}
