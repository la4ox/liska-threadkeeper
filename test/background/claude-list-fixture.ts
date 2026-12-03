import { webcrypto } from 'node:crypto';
import { vi, expect } from 'vitest';
import { collectClaudeAccountCatalog } from '../../src/background/claude-account-collector';
import type { CreatePausedClaudeInput } from '../../src/account-catalog-owner';
const org = '22222222-2222-4222-8222-222222222222',
  id = '11111111-1111-4111-8111-111111111111';
const workspace = 'synthetic-private-space',
  marker = 'synthetic-private-marker',
  secretTitle = 'discarded synthetic title';
const route = 'https://claude.ai/chat/' + id,
  token = '33333333-3333-4333-8333-333333333333',
  doc = 'synthetic_doc_1';
const row = { uuid: id, is_archived: false, updated_at: marker, title: secretTitle };
const list = (data: unknown[] = [], has_more = false) => ({ data, has_more });
function reply(
  url: string,
  value: unknown,
  params: {
    workspace?: string | null;
    organization?: string;
    status?: number;
    media?: string;
    redirect?: boolean;
    length?: string;
    raw?: Uint8Array;
    stream?: ReadableStream;
  } = {}
) {
  const headers = new Headers({
    'content-type': params.media ?? 'application/json',
    'anthropic-organization-id': params.organization ?? org,
  });
  if (params.workspace !== null)
    headers.set('anthropic-workspace-id', params.workspace ?? workspace);
  if (params.length !== undefined) headers.set('content-length', params.length);
  const r = new Response(params.stream ?? params.raw ?? JSON.stringify(value), {
    status: params.status ?? 200,
    headers,
  });
  Object.defineProperties(r, {
    url: { value: url },
    redirected: { value: params.redirect ?? false },
  });
  return r;
}
function channel<F extends (...args: never[]) => unknown>() {
  const listeners = new Set<F>();
  return {
    addListener: (f: F) => listeners.add(f),
    removeListener: (f: F) => listeners.delete(f),
    emit: (...args: Parameters<F>) => listeners.forEach(f => f(...args)),
    listeners,
  };
}
function deferred<T>() {
  let resolve!: (v: T) => void, reject!: (v: unknown) => void;
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
const newSlot = {
  kind: 'new' as const,
  slotId: 'account-slot/1:' + 'a'.repeat(32),
  label: 'Personal',
};
const completed = { dispatch: 2, page: 2, target: 1, marker: 1 };
function terminalReceipt(input: CreatePausedClaudeInput, kind = 'created') {
  return {
    kind,
    slot: { slotId: input.slotId, provider: 'claude', label: input.label },
    owner: {
      provider: 'claude',
      slotId: input.slotId,
      collectionId: input.collectionId,
      scopeKey: (input.admission as { catalog: { scopeKey: string } }).catalog.scopeKey,
    },
  };
}
function harness() {
  const win = { location: { href: route } };
  Object.assign(win, { top: win });
  vi.stubGlobal('window', win);
  vi.stubGlobal(
    'document',
    Object.assign(new EventTarget(), { visibilityState: 'visible', querySelector: () => null })
  );
  vi.stubGlobal('crypto', webcrypto);
  vi.stubGlobal('performance', { getEntriesByType: () => [] });
  vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'ccd-sync-org' ? org : null) });
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    if (init.signal?.aborted) throw Error('cancelled');
    return reply(url, list(url.includes('archived=true') ? [] : [row]));
  });
  vi.stubGlobal('fetch', fetch);
  const tab = { id: 17, windowId: 3, url: route };
  const updated = channel<(id: number, info: chrome.tabs.TabChangeInfo) => void>();
  const tabs = {
    query: vi.fn(async () => [tab]),
    get: vi.fn(async () => tab),
    onUpdated: updated,
    onActivated: channel(),
  };
  let documentId = doc;
  type Injection = {
    target: { frameIds?: number[]; documentIds?: string[] };
    func: (...args: unknown[]) => unknown;
    args: unknown[];
    world: string;
  };
  const executeScript = vi.fn(async (i: Injection) => {
    expect(i.world).toBe('ISOLATED');
    if (i.target.documentIds && !i.target.documentIds.includes(documentId))
      throw Error(secretTitle);
    return [{ result: await i.func(...i.args), frameId: 0, documentId }];
  });
  const browser = {
    tabs,
    scripting: { executeScript },
    windows: { onFocusChanged: channel<(windowId: number) => void>() },
  };
  const owner = {
    readSlot: vi.fn(async (): Promise<{ provider: 'claude'; slotId: string } | null> => null),
    listOwners: vi.fn(
      async (): Promise<{ provider: string; slotId: string; scopeKey: string }[]> => []
    ),
    createPausedClaudeSingleScope: vi.fn(
      async (input: CreatePausedClaudeInput, _signal?: AbortSignal) => terminalReceipt(input)
    ),
    close: vi.fn(async () => undefined),
  };
  const operations = new Set<number>();
  const deps = {
    slot: newSlot,
    source: { tabId: tab.id, windowId: tab.windowId, url: tab.url },
    operations,
    permitted: vi.fn(async () => true),
    browser: browser as never,
    openCatalog: vi.fn(async () => owner) as never,
  };
  return {
    fetch,
    tab,
    browser,
    owner,
    deps,
    updated,
    executeScript,
    run: () => collectClaudeAccountCatalog(deps),
    aba: () => {
      updated.emit(tab.id, { url: route + '/other' });
      updated.emit(tab.id, { url: route });
    },
    replaceDoc: () => {
      documentId = 'synthetic_doc_2';
    },
  };
}
export {
  org,
  id,
  workspace,
  marker,
  secretTitle,
  route,
  token,
  doc,
  row,
  list,
  reply,
  deferred,
  newSlot,
  completed,
  terminalReceipt,
  harness,
};
