import {
  parseChatGptScopeSchemaWire,
  selectedChatGptScopeSchemaTarget,
  stopChatGptScopeSchema,
  type ChatGptScopeSchemaResult,
  type ChatGptScopeSchemaTarget,
} from '../lib/chatgpt-scope-schema-contract';

const ROOT = 'https://chatgpt.com/';
const MARKER = '#liska-chatgpt-scope-schema=';
const NONCE = /^[a-z0-9-]{16,128}(?![\s\S])/;
const DOCUMENT = /^[A-Za-z0-9_-]{8,128}(?![\s\S])/;
const TIMEOUT_MS = 25_000;
const POLL_MS = 100;
const CLEANUP_MS = 500;
const DEADLINE = Symbol('deadline');
const BIRTH_PREFIX = 'liska-chatgpt-scope-schema-birth/1:';

type Tab = Pick<chrome.tabs.Tab, 'id' | 'windowId' | 'active' | 'url' | 'pendingUrl' | 'status'>;
type Injection =
  | {
      target: { tabId: number; frameIds: [0] };
      world: 'ISOLATED';
      injectImmediately: true;
      func: typeof readChatGptScopeSchemaBirth;
      args: [];
    }
  | {
      target: { tabId: number; documentIds: [string] };
      world: 'MAIN';
      injectImmediately: true;
      func: typeof readChatGptScopeSchemaPageWire;
      args: [string];
    };
type InjectionEntry = { result?: unknown; documentId?: string; frameId: number };

interface BrowserApi {
  tabs: {
    query(info: { currentWindow: true; active: true }): Promise<Tab[]>;
    get(tabId: number): Promise<Tab>;
    create(info: { windowId: number; url: string; active: false }): Promise<{ id?: number }>;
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
}

function safeId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function bounded<T>(operation: Promise<T>, milliseconds: number): Promise<T> {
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

async function removeOwnedTab(api: BrowserApi, tabId: number): Promise<boolean> {
  try {
    await bounded(api.tabs.remove(tabId), CLEANUP_MS);
    return true;
  } catch {
    return false;
  }
}

/** Serialized into ISOLATED: only read the classic document-start latch, never current location. */
export function readChatGptScopeSchemaBirth(): string | null {
  const latch = Object.getOwnPropertyDescriptor(globalThis, '__liskaChatGptScopeSchemaBirth');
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

/** Serialized into MAIN: invoked only on the isolated-witness pinned browser document. */
export function readChatGptScopeSchemaPageWire(nonce: string): string {
  try {
    const href = window.location.href;
    if (
      href !== `https://chatgpt.com/#liska-chatgpt-scope-schema=${nonce}` &&
      href !== 'https://chatgpt.com/'
    )
      return 'liska-chatgpt-scope-schema-wire/1:route-mismatch';
    const reader = (window as unknown as Record<string, unknown>)[
      `__liskaChatGptScopeSchema_${nonce}`
    ];
    if (reader === undefined) return 'liska-chatgpt-scope-schema-wire/1:missing';
    if (typeof reader === 'function') {
      const wire: unknown = reader();
      if (typeof wire === 'string' && wire.length <= 9_000) return wire;
    }
  } catch {
    // Do not serialize exceptions or allow page values to be promise-assimilated.
  }
  return 'liska-chatgpt-scope-schema-wire/1:invalid';
}

type Run = {
  api: BrowserApi;
  remaining: () => number;
  pollMs: number;
};

function disposableNavigation(tab: Tab, markerUrl: string): 'waiting' | 'target' | 'changed' {
  // Bare root alone is insufficient; the first read is always ISOLATED birth proof.
  const matches = (url: string | undefined) => url === markerUrl || url === ROOT;
  if (tab.pendingUrl && !matches(tab.pendingUrl)) return 'changed';
  if (matches(tab.url)) return 'target';
  if ((!tab.url || tab.url === 'about:blank') && tab.status !== 'complete') return 'waiting';
  return 'changed';
}

function topFrameEntry(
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
        func: readChatGptScopeSchemaBirth,
        args: [],
      }),
      run.remaining()
    )
  );
  if (!witness) return { failure: stopChatGptScopeSchema('result-invalid') } as const;
  if (witness.result === `${BIRTH_PREFIX}marker:${nonce}`)
    return { documentId: witness.documentId } as const;
  if (witness.result === null)
    return { failure: stopChatGptScopeSchema('hook-unavailable') } as const;
  if (
    witness.result === `${BIRTH_PREFIX}other` ||
    (typeof witness.result === 'string' &&
      witness.result.length <= 200 &&
      witness.result.startsWith(`${BIRTH_PREFIX}marker:`) &&
      NONCE.test(witness.result.slice(`${BIRTH_PREFIX}marker:`.length)))
  ) {
    return { failure: stopChatGptScopeSchema('navigation-changed') } as const;
  }
  return { failure: stopChatGptScopeSchema('result-invalid') } as const;
}

async function readPinnedMain(run: Run, tabId: number, documentId: string, nonce: string) {
  let raw: InjectionEntry[];
  try {
    raw = await bounded(
      run.api.scripting.executeScript({
        target: { tabId, documentIds: [documentId] },
        world: 'MAIN',
        injectImmediately: true,
        func: readChatGptScopeSchemaPageWire,
        args: [nonce],
      }),
      run.remaining()
    );
  } catch (error) {
    if (error === DEADLINE) throw error;
    return stopChatGptScopeSchema('document-replaced');
  }
  const entry = topFrameEntry(raw);
  if (!entry) return stopChatGptScopeSchema('result-invalid');
  if (entry.documentId !== documentId) return stopChatGptScopeSchema('document-replaced');
  const wire = parseChatGptScopeSchemaWire(entry.result, nonce);
  if (wire.kind === 'result') return wire.result;
  if (wire.kind === 'invalid') return stopChatGptScopeSchema('result-invalid');
  return undefined;
}

async function poll(
  run: Run,
  tabId: number,
  nonce: string,
  markerUrl: string
): Promise<ChatGptScopeSchemaResult> {
  let documentId: string | undefined;
  while (run.remaining() > 0) {
    const tab = await bounded(run.api.tabs.get(tabId), run.remaining());
    const nav = disposableNavigation(tab, markerUrl);
    if (nav === 'changed') return stopChatGptScopeSchema('navigation-changed');
    if (nav === 'target') {
      if (!documentId) {
        const birth = await proveBirth(run, tabId, nonce);
        if (birth.failure) return birth.failure;
        documentId = birth.documentId;
      }
      const result = await readPinnedMain(run, tabId, documentId, nonce);
      if (result) return result;
    }
    if (run.remaining() > 0) {
      await new Promise<void>(resolve =>
        setTimeout(resolve, Math.min(run.remaining(), run.pollMs))
      );
    }
  }
  return stopChatGptScopeSchema('timed-out');
}

let operationInFlight = false;

/** Exact popup only; no route is inherited from content scripts or the account/catalog page. */
export function isChatGptScopeSchemaPopup(sender: chrome.runtime.MessageSender): boolean {
  return (
    sender.id === chrome.runtime.id &&
    sender.tab === undefined &&
    (sender.frameId === undefined || sender.frameId === 0) &&
    sender.url === chrome.runtime.getURL('src/popup/index.html')
  );
}

/** Own one disposable tab. A timed-out create is never reissued; late cleanup owns just its returned id. */
// eslint-disable-next-line complexity, max-lines-per-function -- Keep the ownership transitions and late-create path explicit.
export async function probeChatGptScopeSchema(
  source: ChatGptScopeSchemaTarget,
  deps: Dependencies
): Promise<ChatGptScopeSchemaResult> {
  if (operationInFlight) return stopChatGptScopeSchema('operation-in-progress');
  operationInFlight = true;
  const api = deps.chromeApi ?? { tabs: chrome.tabs, scripting: chrome.scripting };
  const now = deps.now ?? Date.now;
  const deadline = now() + (deps.timeoutMs ?? TIMEOUT_MS);
  const run = { api, remaining: () => deadline - now(), pollMs: deps.pollMs ?? POLL_MS };
  let deferred = false;
  let tabId: number | undefined;
  let result: ChatGptScopeSchemaResult;
  try {
    if (!(await bounded(deps.permitted(), run.remaining())))
      return stopChatGptScopeSchema('permission-unavailable');
    const nonce = (deps.createNonce ?? (() => crypto.randomUUID()))();
    if (!NONCE.test(nonce)) return stopChatGptScopeSchema('tab-unavailable');
    const markerUrl = `${ROOT}${MARKER}${nonce}`;
    const selected = selectedChatGptScopeSchemaTarget(
      await bounded(api.tabs.query({ active: true, currentWindow: true }), run.remaining())
    );
    if (
      !selected ||
      selected.tabId !== source.tabId ||
      selected.windowId !== source.windowId ||
      selected.url !== source.url
    )
      return stopChatGptScopeSchema('source-required');
    if (run.remaining() <= 0) return stopChatGptScopeSchema('timed-out');
    const creation = api.tabs.create({
      windowId: source.windowId,
      url: markerUrl,
      active: false,
    });
    let tab: Awaited<typeof creation>;
    try {
      tab = await bounded(creation, run.remaining());
    } catch (error) {
      if (error === DEADLINE) {
        deferred = true;
        void creation
          .then(
            async late => {
              if (safeId(late.id) && late.id !== source.tabId) await removeOwnedTab(api, late.id);
            },
            () => undefined
          )
          .finally(() => {
            operationInFlight = false;
          });
      }
      throw error;
    }
    if (!safeId(tab.id) || tab.id === source.tabId)
      return stopChatGptScopeSchema('tab-unavailable');
    tabId = tab.id;
    result = await poll(run, tabId, nonce, markerUrl);
  } catch (error) {
    result = stopChatGptScopeSchema(error === DEADLINE ? 'timed-out' : 'tab-unavailable');
  } finally {
    if (tabId !== undefined && !(await removeOwnedTab(api, tabId))) {
      result = stopChatGptScopeSchema('cleanup-failed');
    }
    if (!deferred) operationInFlight = false;
  }
  return result;
}
