// @vitest-environment node
import { createContext, runInContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  probeChatGptRequestGrammar,
  readChatGptRequestGrammarBirth,
  readChatGptRequestGrammarPageWire,
} from '../../src/background/chatgpt-request-grammar-probe';
import { routeChatGptRequestGrammar } from '../../src/background/chatgpt-request-grammar-route';
import {
  CHATGPT_REQUEST_GRAMMAR as SCHEMA,
  CHATGPT_REQUEST_GRAMMAR_WIRE as WIRE,
  snapshotChatGptRequestGrammarResult,
} from '../../src/lib/chatgpt-request-grammar-contract';

const nonce = '12345678-1234-1234-1234-123456789abc';
const marker = `https://chatgpt.com/#liska-chatgpt-request-grammar=${nonce}`;
const root = 'https://chatgpt.com/';
const birth = `liska-chatgpt-request-grammar-birth/1:marker:${nonce}`;
const missing = `${WIRE}missing`;
const ready = `${WIRE}${nonce}:ready`;
const observed = `${WIRE}${nonce}:observed:ordinary-candidate:GET:0:0:limit/one/unsigned-decimal`;
const pageTimeout = `${WIRE}${nonce}:stopped:page-timeout`;
const doc = 'doc-id-12345';
const source = { tabId: 7, windowId: 2, url: `${root}c/PRIVATE_SOURCE` };
const tab = { active: false, url: marker, id: 12, windowId: source.windowId };
const entry = (result: unknown, documentId = doc) => [{ frameId: 0, documentId, result }];

type Deps = Parameters<typeof probeChatGptRequestGrammar>[1];
type Api = NonNullable<Deps['chromeApi']>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(give => {
    resolve = give;
  });
  return { promise, resolve };
}

function scenario(...wires: unknown[]) {
  const reads = [...wires];
  const tabs = {
    query: vi.fn(async () => [{ ...tab, id: source.tabId, active: true, url: source.url }]),
    get: vi.fn(async () => tab),
    create: vi.fn(async () => ({ id: tab.id })),
    remove: vi.fn(async () => {}),
  };
  const scripting = {
    executeScript: vi.fn<Api['scripting']['executeScript']>(async injection => {
      if (injection.world === 'ISOLATED') return entry(birth);
      return entry(reads.length ? reads.shift() : missing);
    }),
  };
  const deps: Deps = {
    chromeApi: { tabs, scripting },
    permitted: async () => true,
    createNonce: () => nonce,
    timeoutMs: 25_000,
  };
  return { tabs, scripting, deps, run: () => probeChatGptRequestGrammar(source, deps) };
}

function receipt(fields: unknown) {
  return {
    schema: SCHEMA,
    scopeBinding: 'unresolved',
    probeDispatchCount: 0,
    transport: 'fetch',
    ...(fields as object),
  };
}

const noStages = { birthVerified: false, mainReaderReached: false, observerReady: false };
const born = { ...noStages, birthVerified: true };
const reached = { ...born, mainReaderReached: true };
const armed = { ...reached, observerReady: true };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('serialized request grammar readers', () => {
  it('accepts only a capped primitive birth latch from an immutable descriptor', () => {
    const key = '__liskaChatGptRequestGrammarBirth';
    const nativeDescriptor = Object.getOwnPropertyDescriptor;
    expect(nativeDescriptor(globalThis, key)).toBeUndefined();
    expect(readChatGptRequestGrammarBirth()).toBeNull();

    const descriptorSpy = vi
      .spyOn(Object, 'getOwnPropertyDescriptor')
      .mockImplementation((object, property) =>
        object === globalThis && property === key
          ? {
              value: birth,
              writable: false,
              enumerable: false,
              configurable: false,
            }
          : nativeDescriptor(object, property)
      );
    expect(readChatGptRequestGrammarBirth()).toBe(birth);
    descriptorSpy.mockRestore();

    const serialized = `(${readChatGptRequestGrammarBirth.toString()})()`;
    const readInIsolatedRealm = (descriptor: PropertyDescriptor) => {
      const isolated = createContext({});
      Object.defineProperty(isolated, key, descriptor);
      return runInContext(serialized, isolated);
    };
    for (const value of [null, 'x'.repeat(201), 1])
      expect(
        readInIsolatedRealm({
          value,
          writable: false,
          enumerable: false,
          configurable: false,
        })
      ).toBeNull();
    const invalidDescriptors: PropertyDescriptor[] = [
      { value: birth, writable: false, enumerable: true, configurable: false },
      { value: birth, writable: true, enumerable: false, configurable: false },
    ];
    for (const descriptor of invalidDescriptors) expect(readInIsolatedRealm(descriptor)).toBeNull();
  });

  it('reads only the expected root/marker route and a bounded string wire', () => {
    const page: Record<string, unknown> = { location: { href: marker } };
    vi.stubGlobal('window', page);
    expect(readChatGptRequestGrammarPageWire(nonce)).toBe(missing);
    page.location = { href: `${root}c/PRIVATE` };
    expect(readChatGptRequestGrammarPageWire(nonce)).toBe(`${WIRE}route-mismatch`);
    page.location = { href: marker };
    page[`__liskaChatGptRequestGrammar_${nonce}`] = () => ready;
    expect(readChatGptRequestGrammarPageWire(nonce)).toBe(ready);
    page[`__liskaChatGptRequestGrammar_${nonce}`] = () => 'x'.repeat(2_049);
    expect(readChatGptRequestGrammarPageWire(nonce)).toBe(`${WIRE}invalid`);
    page[`__liskaChatGptRequestGrammar_${nonce}`] = null;
    expect(readChatGptRequestGrammarPageWire(nonce)).toBe(`${WIRE}invalid`);
    page[`__liskaChatGptRequestGrammar_${nonce}`] = () => {
      throw new Error('PRIVATE_PAGE_ERROR');
    };
    expect(readChatGptRequestGrammarPageWire(nonce)).toBe(`${WIRE}invalid`);
  });
});

describe('request grammar disposable lifecycle', () => {
  it('rejects an invalid generated nonce before creating a disposable tab', async () => {
    const test = scenario();
    test.deps.createNonce = () => 'invalid nonce';

    expect(await test.run()).toEqual(
      receipt({
        ...noStages,
        cleanup: 'not-created',
        status: 'stopped',
        code: 'tab-unavailable',
      })
    );
    expect(test.tabs.query).not.toHaveBeenCalled();
    expect(test.tabs.create).not.toHaveBeenCalled();
  });

  it('allows ISOLATED birth → missing → ready → observed, never repins, then closes one owned tab', async () => {
    vi.useFakeTimers();
    const test = scenario(missing, ready, observed);
    test.tabs.get.mockResolvedValueOnce({ ...tab, url: root });
    const pending = test.run();
    await vi.advanceTimersByTimeAsync(200);
    const result = await pending;
    expect(result).toMatchObject(
      receipt({
        ...armed,
        cleanup: 'closed',
        status: 'observed',
        candidate: { route: 'ordinary-candidate', method: 'GET' },
      })
    );
    expect(snapshotChatGptRequestGrammarResult(result)).toEqual(result);
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_SOURCE|12345678|doc-id|https?:/);
    expect(test.tabs.create).toHaveBeenCalledExactlyOnceWith({
      windowId: source.windowId,
      url: marker,
      active: false,
    });
    expect(test.tabs.remove).toHaveBeenCalledExactlyOnceWith(tab.id);
    const [first, ...main] = test.scripting.executeScript.mock.calls.map(call => call[0]);
    expect(first).toEqual({
      target: { tabId: tab.id, frameIds: [0] },
      world: 'ISOLATED',
      injectImmediately: true,
      func: readChatGptRequestGrammarBirth,
      args: [],
    });
    expect(main).toHaveLength(3);
    for (const request of main)
      expect(request).toEqual({
        target: { tabId: tab.id, documentIds: [doc] },
        world: 'MAIN',
        injectImmediately: true,
        func: readChatGptRequestGrammarPageWire,
        args: [nonce],
      });
  });

  it.each([
    [observed, 'observed', undefined, armed],
    [pageTimeout, 'stopped', 'page-timeout', armed],
    [`${WIRE}${nonce}:not-armed`, 'stopped', 'hook-unavailable', reached],
    [`${WIRE}route-mismatch`, 'stopped', 'navigation-changed', reached],
    [{ code: 'page-timeout' }, 'stopped', 'result-invalid', reached],
    [`${WIRE}${nonce}:stopped:result-invalid`, 'stopped', 'result-invalid', reached],
  ])(
    'sets milestones from the returned frame and validated primitive, independently %#',
    async (wire, status, code, stages) => {
      const test = scenario(wire);
      const result = await test.run();
      expect(result).toMatchObject(
        receipt({ ...stages, cleanup: 'closed', status, ...(code ? { code } : {}) })
      );
      expect(snapshotChatGptRequestGrammarResult(result)).toEqual(result);
    }
  );

  it('releases the in-flight guard when late owned-tab cleanup rejects', async () => {
    vi.useFakeTimers();
    const test = scenario();
    const creation = deferred<{ id: number }>();
    test.tabs.create.mockReturnValueOnce(creation.promise);
    const pending = test.run();
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await pending).toEqual(
      receipt({ ...noStages, cleanup: 'late-pending', status: 'stopped', code: 'worker-timeout' })
    );

    test.tabs.remove.mockRejectedValueOnce(new Error('PRIVATE_REMOVE'));
    creation.resolve({ id: tab.id });
    test.deps.permitted = async () => false;
    await vi.waitFor(async () =>
      expect(await test.run()).toMatchObject({
        code: 'permission-unavailable',
        cleanup: 'not-created',
      })
    );
    expect(test.tabs.remove).toHaveBeenCalledExactlyOnceWith(tab.id);
    expect(test.tabs.create).toHaveBeenCalledOnce();
  });

  it.each([
    ['running-create', 'worker-timeout', noStages, 'late-pending'],
    ['running-witness', 'worker-timeout', noStages, 'closed'],
    ['running-main', 'worker-timeout', born, 'closed'],
    ['missing', 'reader-missing', reached, 'closed'],
    ['ready', 'worker-timeout', armed, 'closed'],
  ])(
    'classifies a deadline by the last worker-owned proof (%s)',
    async (phase, code, stages, cleanup) => {
      vi.useFakeTimers();
      const test = scenario();
      const creation = deferred<{ id: number }>();
      const operation = new Promise<Awaited<ReturnType<Api['scripting']['executeScript']>>>(
        () => {}
      );
      if (phase === 'running-create') test.tabs.create.mockReturnValueOnce(creation.promise);
      if (phase === 'running-witness') test.scripting.executeScript.mockReturnValueOnce(operation);
      if (phase === 'running-main')
        test.scripting.executeScript
          .mockResolvedValueOnce(entry(birth))
          .mockReturnValueOnce(operation);
      if (phase === 'ready')
        test.scripting.executeScript.mockImplementation(async injection =>
          entry(injection.world === 'ISOLATED' ? birth : ready)
        );
      const pending = test.run();
      await vi.advanceTimersByTimeAsync(25_000);
      const result = await pending;
      expect(result).toEqual(receipt({ ...stages, cleanup, status: 'stopped', code }));
      expect(snapshotChatGptRequestGrammarResult(result)).toEqual(result);
      if (phase === 'running-create') {
        expect(test.tabs.remove).not.toHaveBeenCalled();
        const lateRemove = deferred<void>();
        test.tabs.remove.mockReturnValueOnce(lateRemove.promise);
        expect(await test.run()).toMatchObject({
          code: 'operation-in-progress',
          cleanup: 'not-created',
        });
        creation.resolve({ id: tab.id });
        await vi.advanceTimersByTimeAsync(1_000);
        expect(test.tabs.remove).toHaveBeenCalledExactlyOnceWith(tab.id);
        expect(await test.run()).toMatchObject({ code: 'operation-in-progress' });
        lateRemove.resolve();
        await vi.advanceTimersByTimeAsync(0);
        test.deps.permitted = async () => false;
        expect(await test.run()).toMatchObject({
          code: 'permission-unavailable',
          cleanup: 'not-created',
        });
      } else {
        expect(test.tabs.remove).toHaveBeenCalledExactlyOnceWith(tab.id);
      }
      expect(test.tabs.create).toHaveBeenCalledOnce();
    }
  );

  it.each([
    [null, 'birth-unavailable'],
    ['liska-chatgpt-request-grammar-birth/1:other', 'navigation-changed'],
    [
      'liska-chatgpt-scope-schema-birth/1:marker:12345678-1234-1234-1234-123456789abc',
      'result-invalid',
    ],
  ])('does not accept a rehashed bare root or a different witness (%s)', async (latch, code) => {
    const test = scenario(observed);
    test.tabs.get.mockResolvedValueOnce({ ...tab, url: root });
    test.scripting.executeScript.mockResolvedValueOnce(entry(latch));
    expect(await test.run()).toEqual(
      receipt({ ...noStages, cleanup: 'closed', status: 'stopped', code })
    );
    expect(test.scripting.executeScript.mock.calls.map(call => call[0].world)).toEqual([
      'ISOLATED',
    ]);
  });

  it('distinguishes document replacement from malformed Chrome entries, never re-pinning', async () => {
    for (const [details, code] of [
      [entry(observed, 'replacement-doc'), 'document-replaced'],
      [[{ frameId: 4, documentId: doc, result: observed }], 'result-invalid'],
      [[...entry(observed), ...entry(observed)], 'result-invalid'],
    ] as const) {
      const test = scenario();
      test.scripting.executeScript
        .mockResolvedValueOnce(entry(birth))
        .mockResolvedValueOnce([...details]);
      expect(await test.run()).toMatchObject({ ...born, code, cleanup: 'closed' });
      expect(test.scripting.executeScript).toHaveBeenCalledTimes(2);
    }
    const test = scenario();
    test.scripting.executeScript
      .mockResolvedValueOnce(entry(birth))
      .mockRejectedValueOnce(new Error('PRIVATE_BROWSER'));
    expect(await test.run()).toMatchObject({
      ...born,
      code: 'document-replaced',
      cleanup: 'closed',
    });
    expect(test.scripting.executeScript).toHaveBeenCalledTimes(2);
  });

  it('halts on changed navigation or active selection and preserves completed milestones on cleanup failure', async () => {
    const changed = scenario();
    changed.tabs.get.mockResolvedValueOnce({ ...tab, url: `${root}c/PRIVATE_NAV` });
    expect(await changed.run()).toMatchObject({
      ...noStages,
      code: 'navigation-changed',
      cleanup: 'closed',
    });
    expect(changed.scripting.executeScript).not.toHaveBeenCalled();
    const stale = scenario();
    stale.tabs.query.mockResolvedValueOnce([{ ...tab, active: true, id: source.tabId, url: root }]);
    expect(await stale.run()).toMatchObject({
      ...noStages,
      code: 'source-required',
      cleanup: 'not-created',
    });
    expect(stale.tabs.create).not.toHaveBeenCalled();
    const failure = scenario(observed);
    failure.tabs.remove.mockRejectedValueOnce(new Error('PRIVATE_REMOVE'));
    const result = await failure.run();
    expect(result).toEqual(
      receipt({ ...armed, status: 'stopped', code: 'cleanup-failed', cleanup: 'failed' })
    );
    expect(snapshotChatGptRequestGrammarResult(result)).toEqual(result);
  });

  it('does not remove the selected source when creation returns its ID or an absent usable tab', async () => {
    const wrong = scenario();
    wrong.tabs.create.mockResolvedValueOnce({ id: source.tabId });
    expect(await wrong.run()).toMatchObject({
      ...noStages,
      status: 'stopped',
      code: 'tab-unavailable',
      cleanup: 'failed',
    });
    expect(wrong.tabs.remove).not.toHaveBeenCalled();
    const rejected = scenario();
    rejected.tabs.create.mockRejectedValueOnce(new Error('PRIVATE_CREATE'));
    expect(await rejected.run()).toMatchObject({
      ...noStages,
      code: 'tab-unavailable',
      cleanup: 'failed',
    });
  });
});

describe('request grammar exact popup route', () => {
  it('rejects foreign, embedded, inherited and oversized messages before dependencies', () => {
    const url = 'chrome-extension://ext/src/popup/index.html';
    vi.stubGlobal('chrome', { runtime: { id: 'ext', getURL: () => url } });
    const envelope = { action: 'probeChatGptRequestGrammar', target: source };
    const permitted = vi.fn(async () => true);
    const output = vi.fn();
    expect(
      routeChatGptRequestGrammar(
        envelope,
        { id: 'ext', url, tab: {} as chrome.tabs.Tab },
        output,
        permitted
      )
    ).toBe(false);
    expect(output).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: 'invalid-sender', ...noStages })
    );
    expect(routeChatGptRequestGrammar(envelope, { id: 'other', url }, output, permitted)).toBe(
      false
    );
    expect(
      routeChatGptRequestGrammar(
        { ...envelope, sentinel: true },
        { id: 'ext', url },
        output,
        permitted
      )
    ).toBe(false);
    expect(output).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: 'invalid-message', ...noStages })
    );
    expect(
      routeChatGptRequestGrammar(Object.create(envelope), { id: 'ext', url }, output, permitted)
    ).toBe(false);
    expect(permitted).not.toHaveBeenCalled();
  });

  it('runs the permission gate only for the exact popup-owned action', async () => {
    const url = 'chrome-extension://ext/src/popup/index.html';
    const test = scenario();
    vi.stubGlobal('chrome', {
      runtime: { id: 'ext', getURL: () => url },
      tabs: test.tabs,
      scripting: test.scripting,
    });
    const output = deferred<unknown>();
    const permitted = vi.fn(async () => false);
    expect(
      routeChatGptRequestGrammar(
        { action: 'probeChatGptRequestGrammar', target: source },
        { id: 'ext', url },
        output.resolve,
        permitted
      )
    ).toBe(true);
    expect(await output.promise).toEqual(
      receipt({
        ...noStages,
        code: 'permission-unavailable',
        cleanup: 'not-created',
        status: 'stopped',
      })
    );
    expect(permitted).toHaveBeenCalledOnce();
    expect(test.tabs.create).not.toHaveBeenCalled();
  });
});
