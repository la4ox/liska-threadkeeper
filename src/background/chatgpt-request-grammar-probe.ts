import {
  CHATGPT_GRAMMAR_MARKER as MARKER,
  CHATGPT_GRAMMAR_ROOT as ROOT,
  CHATGPT_GRAMMAR_WORKER_MS as TIMEOUT_MS,
  GRAMMAR_DOCUMENT as DOCUMENT,
  GRAMMAR_NONCE as NONCE,
  chatGptRequestGrammarReceipt,
  parseChatGptRequestGrammarWire,
  selectedChatGptRequestGrammarTarget,
  stopChatGptRequestGrammar,
  type ChatGptRequestGrammarResult,
  type ChatGptRequestGrammarStop,
  type ChatGptRequestGrammarTarget,
  type GrammarCleanup,
} from '../lib/chatgpt-request-grammar-contract';

export const POLL_MS = 100;
export const CLEANUP_MS = 500;
export const DEADLINE = Symbol('deadline');
const BIRTH_PREFIX = 'liska-chatgpt-request-grammar-birth/1:';

type Tab = Pick<chrome.tabs.Tab, 'id' | 'windowId' | 'active' | 'url' | 'pendingUrl' | 'status'>;
type Injection =
  | {
      target: { tabId: number; frameIds: [0] };
      world: 'ISOLATED';
      injectImmediately: true;
      func: typeof readChatGptRequestGrammarBirth;
      args: [];
    }
  | {
      target: { tabId: number; documentIds: [string] };
      world: 'MAIN';
      injectImmediately: true;
      func: typeof readChatGptRequestGrammarPageWire;
      args: [string];
    };
type InjectionEntry = { result?: unknown; documentId?: string; frameId: number };

export interface BrowserApi {
  tabs: {
    query(info: { currentWindow: true; active: true }): Promise<Tab[]>;
    get(tabId: number): Promise<Tab>;
    create(info: {
      windowId: number;
      url: string;
      active: false;
    }): Promise<{ id?: number; windowId?: number }>;
    remove(tabId: number): Promise<void>;
  };
  scripting: {
    executeScript(injection: Injection): Promise<InjectionEntry[]>;
  };
}

interface Dependencies {
  permitted: () => Promise<boolean>;
  chromeApi?: BrowserApi;
  now?: () => number;
  createNonce?: () => string;
  timeoutMs?: number;
  pollMs?: number;
  interactiveLeaseClear?: () => Promise<boolean>;
}

export type Terminal =
  | Pick<Extract<ChatGptRequestGrammarResult, { status: 'observed' }>, 'status' | 'candidate'>
  | { status: 'stopped'; code: ChatGptRequestGrammarStop };

function stopped(code: ChatGptRequestGrammarStop): Terminal {
  return { status: 'stopped', code };
}

export function safeId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function bounded<T>(operation: Promise<T>, milliseconds: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(DEADLINE), Math.max(0, milliseconds));
    operation.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export async function removeOwnedTab(api: BrowserApi, tabId: number): Promise<boolean> {
  try {
    await bounded(api.tabs.remove(tabId), CLEANUP_MS);
    return true;
  } catch {
    return false;
  }
}

/** Serialized into ISOLATED; current location cannot grant document authorization. */
export function readChatGptRequestGrammarBirth(): string | null {
  const latch = Object.getOwnPropertyDescriptor(globalThis, '__liskaChatGptRequestGrammarBirth');
  if (
    !latch ||
    latch.configurable !== false ||
    latch.enumerable !== false ||
    latch.writable !== false
  )
    return null;
  const birth: unknown = latch.value;
  return typeof birth === 'string' && birth.length <= 200 ? birth : null;
}

/** Serialized into a pinned MAIN world. No page globals are used for data validation. */
export function readChatGptRequestGrammarPageWire(nonce: string): string {
  try {
    const href = window.location.href;
    if (
      href !== `https://chatgpt.com/#liska-chatgpt-request-grammar=${nonce}` &&
      href !== 'https://chatgpt.com/'
    )
      return 'liska-chatgpt-request-grammar-wire/1:route-mismatch';
    const reader = (window as unknown as Record<string, unknown>)[
      `__liskaChatGptRequestGrammar_${nonce}`
    ];
    if (reader === undefined) return 'liska-chatgpt-request-grammar-wire/1:missing';
    if (typeof reader === 'function') {
      const wire: unknown = reader();
      if (typeof wire === 'string' && wire.length <= 2_048) return wire;
    }
  } catch {
    // Do not transfer page exceptions or give Chrome an object to Promise-assimilate.
  }
  return 'liska-chatgpt-request-grammar-wire/1:invalid';
}

export type Run = {
  api: BrowserApi;
  remaining: () => number;
  pollMs: number;
  activeWindowId: number;
  milestones: {
    birthVerified: boolean;
    mainReaderReached: boolean;
    observerReady: boolean;
  };
};

export function disposableNavigation(
  tab: Tab,
  markerUrl: string,
  windowId: number,
  allowActive = false,
  rejectPendingTarget = false
): 'waiting' | 'target' | 'changed' {
  const matches = (url: string | undefined) => url === markerUrl || url === ROOT;
  if ((!allowActive && tab.active) || tab.windowId !== windowId) return 'changed';
  if (rejectPendingTarget && tab.pendingUrl && matches(tab.url)) return 'changed';
  if (tab.pendingUrl && !matches(tab.pendingUrl)) return 'changed';
  if (matches(tab.url)) return 'target';
  if ((!tab.url || tab.url === 'about:blank') && tab.status !== 'complete') return 'waiting';
  return 'changed';
}

export function topFrameEntry(
  raw: InjectionEntry[]
): (InjectionEntry & { documentId: string }) | undefined {
  if (!Array.isArray(raw) || raw.length !== 1) return undefined;
  const entry = raw[0];
  if (
    entry?.frameId !== 0 ||
    typeof entry.documentId !== 'string' ||
    !DOCUMENT.test(entry.documentId)
  )
    return undefined;
  return { frameId: 0, documentId: entry.documentId, result: entry.result };
}

async function proveBirth(run: Run, tabId: number, nonce: string) {
  const witness = topFrameEntry(
    await bounded(
      run.api.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: 'ISOLATED',
        injectImmediately: true,
        func: readChatGptRequestGrammarBirth,
        args: [],
      }),
      run.remaining()
    )
  );
  if (!witness) return { failure: stopped('result-invalid') } as const;
  if (witness.result === `${BIRTH_PREFIX}marker:${nonce}`) {
    run.milestones.birthVerified = true;
    return { documentId: witness.documentId } as const;
  }
  if (witness.result === null) return { failure: stopped('birth-unavailable') } as const;
  if (
    witness.result === `${BIRTH_PREFIX}other` ||
    (typeof witness.result === 'string' &&
      witness.result.length <= 200 &&
      witness.result.startsWith(`${BIRTH_PREFIX}marker:`) &&
      NONCE.test(witness.result.slice(`${BIRTH_PREFIX}marker:`.length)))
  )
    return { failure: stopped('navigation-changed') } as const;
  return { failure: stopped('result-invalid') } as const;
}

export async function readPinnedMain(run: Run, tabId: number, documentId: string, nonce: string) {
  let raw: InjectionEntry[];
  try {
    raw = await bounded(
      run.api.scripting.executeScript({
        target: { tabId, documentIds: [documentId] },
        world: 'MAIN',
        injectImmediately: true,
        func: readChatGptRequestGrammarPageWire,
        args: [nonce],
      }),
      run.remaining()
    );
  } catch (error) {
    if (error === DEADLINE) throw error;
    return stopped('document-replaced');
  }
  const entry = topFrameEntry(raw);
  if (!entry) return stopped('result-invalid');
  if (entry.documentId !== documentId) return stopped('document-replaced');
  run.milestones.mainReaderReached = true;
  const wire = parseChatGptRequestGrammarWire(entry.result, nonce);
  switch (wire.kind) {
    case 'terminal':
      run.milestones.observerReady = true;
      return wire.terminal;
    case 'ready':
      run.milestones.observerReady = true;
      return undefined;
    case 'missing':
      return run.milestones.observerReady ? stopped('result-invalid') : undefined;
    case 'not-armed':
      return stopped(run.milestones.observerReady ? 'result-invalid' : 'hook-unavailable');
    case 'route-mismatch':
      return stopped('navigation-changed');
    case 'invalid':
      return stopped('result-invalid');
  }
}

export function timeout(run: Run): Terminal {
  return stopped(
    run.milestones.mainReaderReached && !run.milestones.observerReady
      ? 'reader-missing'
      : 'worker-timeout'
  );
}

interface InteractiveHooks {
  pinned(documentId: string): Promise<void>;
  ready(documentId: string): Promise<Terminal | undefined>;
  allowsActive(): boolean;
}

export async function poll(
  run: Run,
  tabId: number,
  nonce: string,
  markerUrl: string,
  interactive?: InteractiveHooks
): Promise<Terminal> {
  let documentId: string | undefined;
  while (run.remaining() > 0) {
    const tab = await bounded(run.api.tabs.get(tabId), run.remaining());
    if (run.remaining() <= 0) break;
    const nav = disposableNavigation(
      tab,
      markerUrl,
      run.activeWindowId,
      interactive?.allowsActive(),
      interactive !== undefined
    );
    if (nav === 'changed') return stopped('navigation-changed');
    if (nav === 'target') {
      if (!documentId) {
        const birth = await proveBirth(run, tabId, nonce);
        if (birth.failure) return birth.failure;
        documentId = birth.documentId;
        if (interactive) await interactive.pinned(documentId);
      }
      if (run.remaining() <= 0) break;
      const terminal = interactive
        ? await readInteractiveMain(run, tabId, documentId, nonce, interactive)
        : await readPinnedMain(run, tabId, documentId, nonce);
      if (terminal) return terminal;
    }
    if (run.remaining() > 0)
      await new Promise<void>(resolve =>
        setTimeout(resolve, Math.min(run.remaining(), run.pollMs))
      );
  }
  return timeout(run);
}

async function readInteractiveMain(
  run: Run,
  tabId: number,
  documentId: string,
  nonce: string,
  interactive: InteractiveHooks
) {
  const terminal = await readPinnedMain(run, tabId, documentId, nonce);
  if (run.remaining() <= 0) return timeout(run);
  if (terminal) return terminal;
  if (run.milestones.observerReady && !interactive.allowsActive())
    return interactive.ready(documentId);
  return undefined;
}

let operationInFlight = false;

export function tryAcquireChatGptGrammarFlight(): (() => void) | undefined {
  if (operationInFlight) return undefined;
  operationInFlight = true;
  return () => {
    operationInFlight = false;
  };
}

export function isChatGptRequestGrammarPopup(sender: chrome.runtime.MessageSender): boolean {
  return (
    sender.id === chrome.runtime.id &&
    sender.tab === undefined &&
    (sender.frameId === undefined || sender.frameId === 0) &&
    sender.url === chrome.runtime.getURL('src/popup/index.html')
  );
}

function creationCleanup(
  api: BrowserApi,
  creation: Promise<{ id?: number }>,
  sourceId: number,
  release: () => void
): void {
  // This one promise owns late cleanup, and the guard stays held until it settles.
  void creation
    .then(tab => (safeId(tab.id) && tab.id !== sourceId ? api.tabs.remove(tab.id) : undefined))
    .then(release, release);
}

// eslint-disable-next-line complexity, max-lines-per-function -- Keep the deadline and ownership transitions explicit.
export async function probeChatGptRequestGrammar(
  source: ChatGptRequestGrammarTarget,
  deps: Dependencies
): Promise<ChatGptRequestGrammarResult> {
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return stopChatGptRequestGrammar('operation-in-progress');
  const api = deps.chromeApi ?? { tabs: chrome.tabs, scripting: chrome.scripting };
  const now = deps.now ?? Date.now;
  const deadline = now() + (deps.timeoutMs ?? TIMEOUT_MS);
  const run: Run = {
    api,
    remaining: () => deadline - now(),
    pollMs: deps.pollMs ?? POLL_MS,
    activeWindowId: source.windowId,
    milestones: { birthVerified: false, mainReaderReached: false, observerReady: false },
  };
  let cleanup: GrammarCleanup = 'not-created';
  let deferred = false;
  let tabId: number | undefined;
  let terminal: Terminal;
  try {
    if (!(await bounded(deps.permitted(), run.remaining())))
      return stopChatGptRequestGrammar('permission-unavailable');
    if (
      deps.interactiveLeaseClear &&
      !(await bounded(deps.interactiveLeaseClear(), run.remaining()))
    )
      return stopChatGptRequestGrammar('operation-in-progress');
    if (run.remaining() <= 0) return stopChatGptRequestGrammar('worker-timeout');
    const nonce = (deps.createNonce ?? (() => crypto.randomUUID()))();
    if (!NONCE.test(nonce)) return stopChatGptRequestGrammar('tab-unavailable');
    const markerUrl = `${ROOT}${MARKER}${nonce}`;
    const selected = selectedChatGptRequestGrammarTarget(
      await bounded(api.tabs.query({ active: true, currentWindow: true }), run.remaining())
    );
    if (
      !selected ||
      selected.tabId !== source.tabId ||
      selected.windowId !== source.windowId ||
      selected.url !== source.url
    )
      return stopChatGptRequestGrammar('source-required');
    if (run.remaining() <= 0) return stopChatGptRequestGrammar('worker-timeout');
    cleanup = 'failed'; // Nothing should claim the create was never attempted from this point.
    const creation = api.tabs.create({ windowId: source.windowId, url: markerUrl, active: false });
    let tab: Awaited<typeof creation>;
    try {
      tab = await bounded(creation, run.remaining());
    } catch (error) {
      if (error === DEADLINE) {
        cleanup = 'late-pending';
        deferred = true;
        creationCleanup(api, creation, source.tabId, release);
      }
      throw error;
    }
    if (!safeId(tab.id) || tab.id === source.tabId)
      return chatGptRequestGrammarReceipt(stopped('tab-unavailable'), run.milestones, cleanup);
    tabId = tab.id;
    terminal = await poll(run, tabId, nonce, markerUrl);
  } catch (error) {
    terminal = error === DEADLINE ? timeout(run) : stopped('tab-unavailable');
  } finally {
    if (tabId !== undefined) {
      cleanup = (await removeOwnedTab(api, tabId)) ? 'closed' : 'failed';
      if (cleanup === 'failed') terminal = stopped('cleanup-failed');
    }
    if (!deferred) release();
  }
  return chatGptRequestGrammarReceipt(terminal, run.milestones, cleanup);
}
