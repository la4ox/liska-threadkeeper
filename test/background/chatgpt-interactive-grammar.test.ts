// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readInteractiveGrammar,
  startInteractiveGrammar,
} from '../../src/background/chatgpt-interactive-grammar';
import { routeChatGptInteractiveGrammar } from '../../src/background/chatgpt-interactive-grammar-route';
import { INTERACTIVE_GRAMMAR_SESSION_KEY as KEY } from '../../src/background/chatgpt-interactive-grammar-session';
import { routeChatGptRequestGrammar } from '../../src/background/chatgpt-request-grammar-route';
import { startChatGptRequestGrammarProbe } from '../../src/content/capture/chatgpt-request-grammar-observer';
import type { BrowserApi } from '../../src/background/chatgpt-request-grammar-probe';
import { INTERACTIVE_GRAMMAR_SCHEMA as SCHEMA } from '../../src/lib/chatgpt-interactive-grammar-contract';
import {
  CHATGPT_REQUEST_GRAMMAR_WIRE as WIRE,
  stopChatGptRequestGrammar,
} from '../../src/lib/chatgpt-request-grammar-contract';

const runId = '11111111-1111-1111-1111-111111111111';
const nonce = '22222222-2222-2222-2222-222222222222';
const otherRunId = '33333333-3333-3333-3333-333333333333';
const doc = 'doc-id-12345';
const marker = `https://chatgpt.com/#liska-chatgpt-request-grammar=${nonce}`;
const source = { tabId: 7, windowId: 2, url: 'https://chatgpt.com/c/PRIVATE_SOURCE' };
const tabId = 12;
const start = 'startChatGptInteractiveGrammar';
const read = 'readChatGptInteractiveGrammar';
const permit = async () => true;
const sender = { id: 'extension', url: 'chrome-extension://extension/src/popup/index.html' };
const birth = `liska-chatgpt-request-grammar-birth/1:marker:${nonce}`;
const ready = `${WIRE}${nonce}:ready`;
const observed = `${WIRE}${nonce}:observed:ordinary-candidate:GET:0:0:limit/one/unsigned-decimal`;
const pageTimeout = `${WIRE}${nonce}:stopped:page-timeout`;
const entry = (result: unknown, documentId = doc) => [{ frameId: 0, documentId, result }];
const identity = {
  schema: SCHEMA,
  kind: 'interactive-show-more',
  runId,
  startedAt: 1_000,
  deadlineAt: 26_000,
};
const owner = { nonce, tabId, windowId: source.windowId, documentId: doc, allowActive: true };
const candidate = {
  route: 'ordinary-candidate',
  method: 'GET',
  knownQuery: [],
  unknownNamePresent: false,
  duplicateKnownName: false,
  ambiguousRawEncoding: false,
};
const stage = {
  ...identity,
  phase: 'staged',
  owner,
  evidence: {
    terminal: { status: 'observed', candidate },
    milestones: { birthVerified: true, mainReaderReached: true, observerReady: true },
  },
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((give, fail) => {
    resolve = give;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function harness(...wires: unknown[]) {
  const state = {
    saved: undefined as unknown,
    present: true,
    active: false,
    url: marker,
    pendingUrl: undefined as string | undefined,
    sourceUrl: source.url,
  };
  const writes: Record<string, unknown>[] = [];
  const events: string[] = [];
  const tab = () => ({
    id: tabId,
    windowId: source.windowId,
    active: state.active,
    url: state.url,
    pendingUrl: state.pendingUrl,
  });
  const storage = {
    get: vi.fn(async () =>
      state.saved === undefined ? {} : { [KEY]: structuredClone(state.saved) }
    ),
    set: vi.fn(async (items: Record<string, unknown>) => {
      const lease = items[KEY] as Record<string, unknown>;
      writes.push(structuredClone(lease));
      events.push(`store:${lease.phase}`);
      state.saved = structuredClone(lease);
    }),
  };
  const tabs = {
    query: vi.fn(async (query: { active?: boolean; currentWindow?: boolean }) =>
      query.active
        ? [{ id: source.tabId, windowId: source.windowId, active: true, url: state.sourceUrl }]
        : state.present
          ? [tab()]
          : []
    ),
    get: vi.fn(async () => {
      if (!state.present) throw new Error('PRIVATE_ABSENT');
      return tab();
    }),
    create: vi.fn(async () => {
      events.push('create');
      return { id: tabId, windowId: source.windowId };
    }),
    update: vi.fn(async () => {
      events.push('activate');
      state.active = true;
      return tab();
    }),
    remove: vi.fn(async () => {
      events.push('remove');
      state.present = false;
    }),
  };
  const scripting = {
    executeScript: vi.fn<BrowserApi['scripting']['executeScript']>(async injection => {
      events.push(injection.world);
      return entry(injection.world === 'ISOLATED' ? birth : (wires.shift() ?? ready));
    }),
  };
  vi.stubGlobal('chrome', {
    runtime: { id: sender.id, getURL: () => sender.url },
    storage: { session: storage },
    tabs,
    scripting,
  });
  return { state, events, writes, tabs, storage, scripting };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000);
  vi.spyOn(crypto, 'randomUUID')
    .mockReturnValueOnce(runId)
    .mockReturnValueOnce(nonce)
    .mockReturnValue(otherRunId);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('interactive grammar lifecycle', () => {
  it('reserves before create, activates only after verified readiness and keeps final evidence after popup response loss', async () => {
    const h = harness(ready, ready, observed);
    const output = vi.fn(() => {
      throw new Error('Popup channel closed');
    });
    expect(
      routeChatGptInteractiveGrammar(
        start,
        { action: start, target: source },
        sender,
        output,
        permit
      )
    ).toBe(true);
    await vi.advanceTimersByTimeAsync(200);
    expect(h.events).toEqual([
      'store:reserved',
      'store:creating',
      'create',
      'store:bound',
      'ISOLATED',
      'store:pinned',
      'MAIN',
      'store:ready',
      'MAIN',
      'activate',
      'MAIN',
      'store:staged',
      'ISOLATED',
      'remove',
      'store:final',
    ]);
    expect(h.tabs.create).toHaveBeenCalledExactlyOnceWith({
      windowId: source.windowId,
      url: marker,
      active: false,
    });
    expect(h.tabs.update).toHaveBeenCalledExactlyOnceWith(tabId, { active: true });
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    expect(output).toHaveBeenCalledExactlyOnceWith({ state: 'running', runId, phase: 'preparing' });
    expect(JSON.stringify(h.writes)).not.toMatch(/PRIVATE_SOURCE|https:\/\//);
    h.state.sourceUrl = 'https://example.invalid/';
    h.tabs.query.mockClear();
    const receipt = deferred<unknown>();
    expect(
      routeChatGptInteractiveGrammar(read, { action: read }, sender, receipt.resolve, permit)
    ).toBe(true);
    expect(await receipt.promise).toMatchObject({
      state: 'final',
      record: {
        runId,
        kind: 'interactive-show-more',
        outcome: { status: 'observed', cleanup: 'closed', probeDispatchCount: 0 },
      },
    });
    expect(JSON.stringify(h.state.saved)).not.toMatch(
      new RegExp(`${nonce}|${doc}|tabId|windowId|owner`)
    );
    expect(h.tabs.query).not.toHaveBeenCalled();
  });

  it('creates nothing when reservation or storage access fails', async () => {
    const h = harness();
    h.storage.set.mockRejectedValueOnce(new Error('PRIVATE_RESERVATION_FAILED'));
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'session-unavailable',
    });
    h.storage.get.mockRejectedValueOnce(new Error('PRIVATE_GET_FAILED'));
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'session-unavailable',
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('creates nothing when scripting permission is unavailable', async () => {
    const h = harness();
    expect(await startInteractiveGrammar(source, async () => false)).toEqual({
      state: 'error',
      code: 'permission-unavailable',
    });
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('stops before permission when the worker budget is already exhausted', async () => {
    const h = harness();
    const now = vi.spyOn(Date, 'now').mockReturnValueOnce(1_000).mockReturnValue(26_001);
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'worker-timeout',
    });
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
    now.mockRestore();
  });

  it('creates nothing when the initial source is no longer selected', async () => {
    const h = harness();
    h.state.sourceUrl = 'https://example.invalid/';
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'source-required',
    });
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('stops before reservation when permission resolution consumes the worker budget', async () => {
    const h = harness();
    expect(
      await startInteractiveGrammar(source, async () => {
        vi.setSystemTime(26_001);
        return true;
      })
    ).toEqual({ state: 'error', code: 'worker-timeout' });
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('rejects a generated run id that collides with the previous final record', async () => {
    const h = harness();
    h.state.saved = {
      ...identity,
      phase: 'final',
      finishedAt: 2_000,
      outcome: stopChatGptRequestGrammar('worker-timeout'),
    };
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'session-unavailable',
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('finalizes a failed post-reservation source recheck without creating a tab', async () => {
    const h = harness();
    const query = h.tabs.query.getMockImplementation()!;
    let reads = 0;
    h.tabs.query.mockImplementation(async input => {
      reads += 1;
      if (reads === 2) throw new Error('PRIVATE_SOURCE_RECHECK_FAILED');
      return query(input);
    });
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'running',
      runId,
      phase: 'preparing',
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: {
        outcome: { status: 'stopped', code: 'tab-unavailable', cleanup: 'not-created' },
      },
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(JSON.stringify(h.state.saved)).not.toContain('PRIVATE_SOURCE_RECHECK_FAILED');
  });

  it.each(['synchronous throw', 'immediate rejection', 'after worker deadline'] as const)(
    'finalizes a definitively rejected create %s without an uncertain ownership gap',
    async timing => {
      const h = harness();
      const creation = deferred<{ id?: number; windowId?: number }>();
      if (timing === 'synchronous throw')
        h.tabs.create.mockImplementationOnce(() => {
          throw new Error('PRIVATE_CREATE_THROW');
        });
      else h.tabs.create.mockReturnValueOnce(creation.promise);
      const started = await startInteractiveGrammar(source, permit);
      expect(started).toEqual({ state: 'running', runId, phase: 'preparing' });
      if (timing === 'after worker deadline') await vi.advanceTimersByTimeAsync(25_000);
      if (timing !== 'synchronous throw') creation.reject(new Error('PRIVATE_CREATE_REJECTED'));
      await vi.advanceTimersByTimeAsync(0);
      expect(await readInteractiveGrammar()).toMatchObject({
        state: 'final',
        record: {
          outcome: { status: 'stopped', code: 'tab-unavailable', cleanup: 'not-created' },
        },
      });
      expect(h.tabs.remove).not.toHaveBeenCalled();
      expect(h.scripting.executeScript).not.toHaveBeenCalled();
      expect(JSON.stringify(h.state.saved)).not.toContain('PRIVATE_CREATE_REJECTED');
    }
  );

  it('revalidates source selection after reservation, before tab creation', async () => {
    const h = harness();
    const set = h.storage.set.getMockImplementation()!;
    h.storage.set.mockImplementationOnce(async items => {
      await set(items);
      h.state.sourceUrl = 'https://chatgpt.com/c/DIFFERENT';
    });
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { code: 'source-required', cleanup: 'not-created' } },
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it.each([[observed], [ready, observed]])(
    'retains a first candidate before activation without opening foreground',
    async (...wires) => {
      const h = harness(...wires);
      await startInteractiveGrammar(source, permit);
      await vi.advanceTimersByTimeAsync(200);
      expect(await readInteractiveGrammar()).toMatchObject({
        state: 'final',
        record: { outcome: { status: 'observed', cleanup: 'closed' } },
      });
      expect(h.tabs.update).not.toHaveBeenCalled();
    }
  );

  it('uses the same 20s page/25s worker budget without requiring a click', async () => {
    const h = harness();
    h.scripting.executeScript.mockImplementation(async injection =>
      entry(injection.world === 'ISOLATED' ? birth : Date.now() >= 21_000 ? pageTimeout : ready)
    );
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: {
        deadlineAt: 26_000,
        outcome: { status: 'stopped', code: 'page-timeout', cleanup: 'closed' },
      },
    });
    expect(h.tabs.update).toHaveBeenCalledOnce();
    expect(h.tabs.create).toHaveBeenCalledOnce();
  });

  it('forwards all five simulated page-owned fetches and commits only the first candidate', async () => {
    const h = harness();
    const original = vi.fn(() => Promise.resolve(Symbol('opaque result')));
    const page = {
      Object,
      Reflect,
      String,
      URL,
      Request,
      RegExp,
      fetch: original,
      location: { href: marker },
      top: undefined as unknown,
      setTimeout,
      clearTimeout,
    };
    page.top = page;
    expect(startChatGptRequestGrammarProbe(page as unknown as Window & typeof globalThis)).toEqual({
      kind: 'ready',
    });
    const reader = Object.getOwnPropertyDescriptor(page, `__liskaChatGptRequestGrammar_${nonce}`)
      ?.value as () => string;
    h.scripting.executeScript.mockImplementation(async injection =>
      entry(injection.world === 'ISOLATED' ? birth : reader())
    );
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.tabs.update).toHaveBeenCalledOnce();
    expect(original).not.toHaveBeenCalled();
    const urls = [
      '/backend-api/conversations?limit=20',
      ...Array.from(
        { length: 4 },
        (_, i) => `/backend-api/gizmos/opaque${i}/conversations?order=PRIVATE_VALUE`
      ),
    ];
    for (const url of urls) void page.fetch(url);
    expect(original.mock.calls).toEqual(urls.map(url => [url]));
    const firstWire = reader();
    expect(firstWire).toContain('ordinary-candidate');
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: {
        outcome: {
          status: 'observed',
          probeDispatchCount: 0,
          candidate: {
            route: 'ordinary-candidate',
            knownQuery: [{ name: 'limit', occurrences: 'one', valueClasses: ['unsigned-decimal'] }],
          },
        },
      },
    });
    expect(JSON.stringify(h.state.saved)).not.toMatch(
      /opaque|PRIVATE_VALUE|backend-api|gizmo-candidate/
    );
  });

  it('does not activate or close a replaced pinned document', async () => {
    const h = harness(ready);
    h.scripting.executeScript
      .mockResolvedValueOnce(entry(birth))
      .mockResolvedValueOnce(entry(ready))
      .mockResolvedValueOnce(entry(observed, 'replacement-doc'))
      .mockResolvedValueOnce(entry(birth, 'replacement-doc'));
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(
      h.scripting.executeScript.mock.calls.filter(([injection]) => injection.world === 'ISOLATED')
    ).toHaveLength(2);
    h.state.present = false;
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
    });
  });

  it('preserves a replacement that appears after activation until the user closes it', async () => {
    const h = harness();
    h.scripting.executeScript
      .mockResolvedValueOnce(entry(birth))
      .mockResolvedValueOnce(entry(ready))
      .mockResolvedValueOnce(entry(ready))
      .mockResolvedValueOnce(entry(observed, 'replacement-doc'))
      .mockResolvedValueOnce(entry(birth, 'replacement-doc'));
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(h.tabs.update).toHaveBeenCalledOnce();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    h.state.present = false;
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
    });
  });

  it('does not activate or close while a committed target has a replacement pending', async () => {
    const h = harness(ready);
    const get = h.tabs.get.getMockImplementation()!;
    let reads = 0;
    h.tabs.get.mockImplementation(async () => {
      const tab = await get();
      reads += 1;
      if (reads === 2) h.state.pendingUrl = 'https://chatgpt.com/';
      return { ...tab, pendingUrl: h.state.pendingUrl };
    });
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    h.state.present = false;
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
    });
  });

  it('does not activate when the worker budget expires after the final tab check', async () => {
    const h = harness(ready);
    const get = h.tabs.get.getMockImplementation()!;
    let reads = 0;
    h.tabs.get.mockImplementation(async () => {
      const tab = await get();
      reads += 1;
      if (reads === 2) vi.setSystemTime(26_001);
      return tab;
    });
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: {
        outcome: { status: 'stopped', code: 'worker-timeout', cleanup: 'closed' },
      },
    });
  });

  it('does not activate when persisting readiness consumes the remaining budget', async () => {
    const h = harness(ready);
    const set = h.storage.set.getMockImplementation()!;
    h.storage.set.mockImplementation(async items => {
      await set(items);
      if ((items[KEY] as { phase: string }).phase === 'ready') vi.setSystemTime(26_001);
    });
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: {
        outcome: { status: 'stopped', code: 'worker-timeout', cleanup: 'closed' },
      },
    });
  });

  it('does not activate when the final pinned read consumes the remaining budget', async () => {
    const h = harness(ready, ready);
    const execute = h.scripting.executeScript.getMockImplementation()!;
    let mainReads = 0;
    h.scripting.executeScript.mockImplementation(async injection => {
      const result = await execute(injection);
      if (injection.world === 'MAIN' && ++mainReads === 2) vi.setSystemTime(26_001);
      return result;
    });
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: {
        outcome: { status: 'stopped', code: 'worker-timeout', cleanup: 'closed' },
      },
    });
  });

  it('does not close a repurposed tab, but confirms subsequent user closure without claiming a candidate', async () => {
    const h = harness();
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    h.state.url = 'https://chatgpt.com/c/USER_NAVIGATION';
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
    h.state.present = false;
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('does not close an unpinned ordinary-root replacement with the wrong birth', async () => {
    const h = harness();
    const otherBirth = 'liska-chatgpt-request-grammar-birth/1:other';
    h.scripting.executeScript
      .mockResolvedValueOnce(entry(otherBirth, 'replacement-doc'))
      .mockResolvedValueOnce(entry(otherBirth, 'replacement-doc'));
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    h.state.present = false;
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
    });
  });

  it('a user-closed tab is confirmed absent rather than removed again', async () => {
    const h = harness();
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    h.state.present = false;
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'tab-unavailable', cleanup: 'closed' } },
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('waits for the one late creation and only binds and cleans it, without observing', async () => {
    const h = harness(observed);
    const creation = deferred<{ id: number; windowId: number }>();
    h.tabs.create.mockReturnValueOnce(creation.promise);
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await readInteractiveGrammar()).toEqual({ state: 'running', runId, phase: 'finishing' });
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'operation-in-progress',
    });
    h.state.url = 'about:blank';
    creation.resolve({ id: tabId, windowId: source.windowId });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'worker-timeout', cleanup: 'closed' } },
    });
    expect(h.tabs.create).toHaveBeenCalledOnce();
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    expect(h.scripting.executeScript).not.toHaveBeenCalled();
  });

  it('does not display staged evidence after cleanup failure or overwrite a newer generation', async () => {
    const h = harness(observed);
    const cleanup = deferred<void>();
    h.tabs.remove.mockReturnValueOnce(cleanup.promise);
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveGrammar()).toEqual({ state: 'running', runId, phase: 'finishing' });
    const newer = {
      ...identity,
      runId: otherRunId,
      phase: 'final',
      finishedAt: 2_000,
      outcome: stopChatGptRequestGrammar('worker-timeout'),
    };
    h.state.saved = newer;
    cleanup.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveGrammar()).toEqual({ state: 'final', record: newer });
    expect(h.state.saved).toEqual(newer);
  });

  it('reports an unresolved cleanup rather than observed success if removal rejects', async () => {
    const h = harness(observed);
    h.tabs.remove.mockRejectedValue(new Error('PRIVATE_CLEANUP_ERROR'));
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.state.saved).toMatchObject({ phase: 'blocked' });
    expect(JSON.stringify(h.state.saved)).not.toContain('candidate');
    expect(h.tabs.remove).toHaveBeenCalledOnce();
  });

  it('retains staged evidence across a failed final write after confirmed removal', async () => {
    const h = harness(observed);
    const set = h.storage.set.getMockImplementation()!;
    h.storage.set.mockImplementation(async items => {
      if ((items[KEY] as { phase: string }).phase === 'final')
        throw new Error('PRIVATE_FAILED_FINAL_WRITE');
      await set(items);
    });
    await startInteractiveGrammar(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.tabs.remove).toHaveBeenCalledOnce();
    expect(h.state.saved).toMatchObject({ phase: 'staged' });
    expect(await readInteractiveGrammar()).toEqual({ state: 'error', code: 'session-unavailable' });
    h.storage.set.mockImplementation(set);
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'observed', cleanup: 'closed' } },
    });
    expect(h.tabs.remove).toHaveBeenCalledOnce();
    expect(h.tabs.create).toHaveBeenCalledOnce();
  });
});

describe('interactive grammar restart and shared flight', () => {
  it('distinguishes reservations from the create-to-bind gap without guessing or restarting', async () => {
    const h = harness();
    h.state.saved = { ...identity, phase: 'reserved' };
    expect(await readInteractiveGrammar()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'not-created' } },
    });
    h.state.saved = { ...identity, phase: 'creating' };
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.get).not.toHaveBeenCalled();
    expect(h.tabs.query).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('keeps a blocked lease uncertain when tab absence cannot be queried', async () => {
    const h = harness();
    h.state.saved = { ...identity, phase: 'blocked', owner };
    h.tabs.query.mockRejectedValueOnce(new Error('PRIVATE_QUERY_FAILURE'));
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('will not remove a recovered unpinned tab that is still waiting on navigation', async () => {
    const h = harness();
    h.state.saved = {
      ...identity,
      phase: 'bound',
      owner: { ...owner, documentId: null, allowActive: false },
    };
    h.state.url = 'about:blank';
    h.state.pendingUrl = marker;
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.scripting.executeScript).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.state.saved).toMatchObject({ phase: 'blocked' });
  });

  it('blocks recovery when the stored tab id no longer names the returned tab', async () => {
    const h = harness();
    h.state.saved = { ...identity, phase: 'ready', owner };
    const get = h.tabs.get.getMockImplementation()!;
    h.tabs.get.mockImplementationOnce(async () => ({ ...(await get()), id: tabId + 1 }));
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.state.saved).toMatchObject({ phase: 'blocked' });
  });

  it('blocks recovery when navigation changes after the birth recheck', async () => {
    const h = harness();
    h.state.saved = { ...identity, phase: 'ready', owner };
    const get = h.tabs.get.getMockImplementation()!;
    let reads = 0;
    h.tabs.get.mockImplementation(async () => {
      const tab = await get();
      reads += 1;
      return reads === 2 ? { ...tab, url: 'https://chatgpt.com/c/USER_NAVIGATION' } : tab;
    });
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.scripting.executeScript).toHaveBeenCalledOnce();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.state.saved).toMatchObject({ phase: 'blocked' });
  });

  it.each([
    ['bound', { ...owner, documentId: null, allowActive: false }],
    ['pinned', { ...owner, allowActive: false }],
    ['ready', owner],
  ])(
    'recovers %s only by proven cleanup, never repinning, reading MAIN or activating',
    async (phase, storedOwner) => {
      const h = harness();
      h.state.active = storedOwner.allowActive;
      h.state.saved = { ...identity, phase, owner: storedOwner };
      expect(await readInteractiveGrammar()).toMatchObject({
        state: 'final',
        record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
      });
      expect(h.scripting.executeScript.mock.calls.map(([injection]) => injection.world)).toEqual([
        'ISOLATED',
      ]);
      expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
      expect(h.tabs.create).not.toHaveBeenCalled();
      expect(h.tabs.update).not.toHaveBeenCalled();
    }
  );

  it.each([true, false])(
    'commits staged evidence on restart only after closed is confirmed (tab present: %s)',
    async present => {
      const h = harness();
      h.state.saved = stage;
      h.state.present = present;
      expect(await readInteractiveGrammar()).toMatchObject({
        state: 'final',
        record: { outcome: { status: 'observed', cleanup: 'closed', candidate } },
      });
      expect(h.tabs.remove).toHaveBeenCalledTimes(Number(present));
      expect(h.tabs.create).not.toHaveBeenCalled();
    }
  );

  it('will not close a different document or trust a corrupt session record', async () => {
    const h = harness();
    h.state.saved = stage;
    h.scripting.executeScript.mockResolvedValueOnce(entry(birth, 'replacement-doc'));
    expect(await readInteractiveGrammar()).toEqual({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
    h.state.saved = { ...stage, url: source.url };
    expect(await readInteractiveGrammar()).toEqual({ state: 'error', code: 'session-unavailable' });
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'session-unavailable',
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('blocks passive while live and after a restart with an unresolved interactive lease', async () => {
    const h = harness();
    const passive = () => {
      const result = deferred<unknown>();
      expect(
        routeChatGptRequestGrammar(
          { action: 'probeChatGptRequestGrammar', target: source },
          sender,
          result.resolve,
          permit
        )
      ).toBe(true);
      return result.promise;
    };
    await startInteractiveGrammar(source, permit);
    expect(await passive()).toMatchObject({ code: 'operation-in-progress' });
    await vi.advanceTimersByTimeAsync(25_000);
    h.state.saved = { ...identity, phase: 'creating' };
    expect(await passive()).toMatchObject({ code: 'operation-in-progress' });
    expect(h.tabs.create).toHaveBeenCalledOnce();
  });

  it('blocks interactive while passive owns the module flight', async () => {
    const h = harness();
    const permission = deferred<boolean>();
    const result = deferred<unknown>();
    expect(
      routeChatGptRequestGrammar(
        { action: 'probeChatGptRequestGrammar', target: source },
        sender,
        result.resolve,
        () => permission.promise
      )
    ).toBe(true);
    expect(await startInteractiveGrammar(source, permit)).toEqual({
      state: 'error',
      code: 'operation-in-progress',
    });
    permission.resolve(false);
    expect(await result.promise).toMatchObject({ code: 'permission-unavailable' });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('rejects invalid senders and envelopes before storage or Chrome tab calls', () => {
    const h = harness();
    const reply = vi.fn();
    expect(
      routeChatGptInteractiveGrammar(
        read,
        { action: read },
        { ...sender, tab: {} as chrome.tabs.Tab },
        reply,
        permit
      )
    ).toBe(false);
    expect(reply).toHaveBeenLastCalledWith({ state: 'error', code: 'invalid-sender' });
    expect(
      routeChatGptInteractiveGrammar(read, { action: read, runId }, sender, reply, permit)
    ).toBe(false);
    expect(
      routeChatGptInteractiveGrammar(
        start,
        Object.create({ action: start, target: source }),
        sender,
        reply,
        permit
      )
    ).toBe(false);
    expect(reply).toHaveBeenLastCalledWith({ state: 'error', code: 'invalid-message' });
    expect(h.storage.get).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
  });
});
