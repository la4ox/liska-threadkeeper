import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  probeChatGptScopeSchema,
  readChatGptScopeSchemaBirth,
  readChatGptScopeSchemaPageWire,
} from '../../src/background/chatgpt-scope-schema-probe';
import { routeChatGptScopeSchema } from '../../src/background/chatgpt-scope-schema-route';
import { stopChatGptScopeSchema } from '../../src/lib/chatgpt-scope-schema-contract';

const NONCE = '12345678-1234-1234-1234-123456789abc';
const MARKER = `https://chatgpt.com/#liska-chatgpt-scope-schema=${NONCE}`;
const ROOT = 'https://chatgpt.com/';
const DOC = 'document-abcdef-12';
const PREFIX = 'liska-chatgpt-scope-schema-wire/1:';
const BIRTH = 'liska-chatgpt-scope-schema-birth/1:';
const BORN = `${BIRTH}marker:${NONCE}`;
const witnessScript = readFileSync(
  resolve(import.meta.dirname, '../../src/content/capture/chatgpt-scope-schema-birth.iife.ts'),
  'utf8'
);
const wireOf = (result: unknown) => `${PREFIX}result:${NONCE}:${JSON.stringify(result)}`;
const RESULT = {
  schema: 'liska-chatgpt-scope-schema/1',
  status: 'observed',
  httpStatus: 200,
  json: true,
  scopeBinding: 'unresolved',
  probeDispatchCount: 0,
  headerNames: ['content-type', 'x-a'],
};
const SOURCE = {
  id: 17,
  windowId: 3,
  active: true,
  url: 'https://chatgpt.com/c/private-source',
};
const TARGET = { tabId: SOURCE.id, windowId: SOURCE.windowId, url: SOURCE.url };
const ACTION = { action: 'probeChatGptScopeSchema', target: TARGET };
const TEMP = { id: 90, windowId: 3, active: false, url: MARKER, status: 'complete' };

type Injection =
  | { world: 'MAIN'; func: typeof readChatGptScopeSchemaPageWire; args: [string] }
  | { world: 'ISOLATED'; func: typeof readChatGptScopeSchemaBirth; args: [] };

function runSerializedRead(injection: Injection, href: string, slot: () => string): unknown {
  return runInNewContext(`(${injection.func.toString()})(...args)`, {
    args: injection.args,
    window: { location: { href }, [`__liskaChatGptScopeSchema_${NONCE}`]: slot },
  });
}

function isolatedBirth(bornHref: string, currentHref: string) {
  const location = { href: bornHref };
  const window = { location, top: undefined as unknown };
  window.top = window;
  const realm = createContext({ window });
  runInContext(witnessScript, realm);
  location.href = currentHref;
  return (injection: Injection) => runInContext(`(${injection.func.toString()})()`, realm);
}

const docEntry = (result: unknown, documentId = DOC, frameId = 0) => ({
  frameId,
  documentId,
  result,
});

function fixture() {
  const tabs = {
    query: vi.fn(async () => [SOURCE]),
    get: vi.fn(async (_id: number) => TEMP),
    create: vi.fn(async () => ({ id: 90 })),
    remove: vi.fn(async (_id: number) => {}),
  };
  const executeScript = vi.fn<
    (
      injection: Injection
    ) => Promise<Array<{ frameId: number; documentId?: string; result?: unknown }>>
  >(async injection => [docEntry(injection.world === 'ISOLATED' ? BORN : wireOf(RESULT))]);
  const permitted = vi.fn(async () => true);
  const run = (timeoutMs = 500) =>
    probeChatGptScopeSchema(TARGET, {
      chromeApi: { tabs, scripting: { executeScript } },
      permitted,
      createNonce: () => NONCE,
      timeoutMs,
      pollMs: 1,
    });
  return { tabs, executeScript, permitted, run };
}

afterEach(() => vi.useRealTimers());

describe('ChatGPT scope-schema disposable tab lifecycle', () => {
  it('freezes the selected source and reads precisely the owned top-frame tab', async () => {
    const f = fixture();
    await expect(f.run()).resolves.toEqual(RESULT);
    expect(f.tabs.query).toHaveBeenCalledExactlyOnceWith({ active: true, currentWindow: true });
    expect(f.tabs.get.mock.calls).toEqual([[90]]);
    expect(f.permitted.mock.invocationCallOrder[0]).toBeLessThan(
      f.tabs.query.mock.invocationCallOrder[0]
    );
    expect(f.tabs.query.mock.invocationCallOrder[0]).toBeLessThan(
      f.tabs.create.mock.invocationCallOrder[0]
    );
    expect(f.tabs.create).toHaveBeenCalledExactlyOnceWith({
      windowId: 3,
      url: MARKER,
      active: false,
    });
    expect(f.executeScript).toHaveBeenCalledTimes(2);
    expect(f.executeScript).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        target: { tabId: 90, frameIds: [0] },
        world: 'ISOLATED',
        args: [],
        injectImmediately: true,
      })
    );
    expect(f.executeScript).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        target: { tabId: 90, documentIds: [DOC] },
        world: 'MAIN',
        args: [NONCE],
        injectImmediately: true,
      })
    );
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(90);
    expect(JSON.stringify(RESULT)).not.toContain('private-source');
  });

  it.each([
    'https://not-chatgpt.com/',
    'http://chatgpt.com/',
    'https://user@chatgpt.com/',
    'blob:https://chatgpt.com/source',
  ])('does not use a noneligible selected source %s', async url => {
    const f = fixture();
    f.tabs.query.mockResolvedValue([{ ...SOURCE, url }]);
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('source-required'));
    expect(f.tabs.create).not.toHaveBeenCalled();
    expect(f.executeScript).not.toHaveBeenCalled();
  });

  it.each([
    { id: 44 },
    { windowId: 9 },
    { url: 'https://chatgpt.com/c/changed' },
    { active: false },
    { pendingUrl: 'https://chatgpt.com/' },
  ])('never opens a tab when the click-bound selection drifts: %j', async changed => {
    const f = fixture();
    let allow!: (permitted: boolean) => void;
    f.permitted.mockReturnValueOnce(
      new Promise(resolve => {
        allow = resolve;
      })
    );
    const inFlight = f.run();
    expect(f.tabs.query).not.toHaveBeenCalled();
    f.tabs.query.mockResolvedValueOnce([{ ...SOURCE, ...changed }]);
    allow(true);
    await expect(inFlight).resolves.toEqual(stopChatGptScopeSchema('source-required'));
    expect(f.tabs.create).not.toHaveBeenCalled();
    expect(f.executeScript).not.toHaveBeenCalled();
    expect(f.tabs.remove).not.toHaveBeenCalled();
  });

  it('does not query or create when permission is denied', async () => {
    const f = fixture();
    f.permitted.mockResolvedValue(false);
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('permission-unavailable'));
    expect(f.tabs.query).not.toHaveBeenCalled();
    expect(f.tabs.create).not.toHaveBeenCalled();
  });

  it('rejects a MAIN result with a different documentId, even when its wire is valid', async () => {
    const f = fixture();
    f.executeScript.mockResolvedValueOnce([docEntry(BORN)]);
    f.executeScript.mockResolvedValueOnce([
      {
        documentId: 'replacement-document',
        frameId: 0,
        result: wireOf(RESULT),
      },
    ]);
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('document-replaced'));
    expect(f.executeScript).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ target: { tabId: 90, documentIds: [DOC] } })
    );
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(90);
  });

  it('never repins if Chrome cannot inject into the document proven by the witness', async () => {
    const f = fixture();
    f.executeScript
      .mockResolvedValueOnce([docEntry(BORN)])
      .mockRejectedValueOnce(new Error('old document unavailable'));
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('document-replaced'));
    expect(f.executeScript).toHaveBeenCalledTimes(2);
    expect(f.executeScript).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        world: 'MAIN',
        target: { tabId: TEMP.id, documentIds: [DOC] },
      })
    );
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(TEMP.id);
  });

  it('does not seek any alternate route after navigation', async () => {
    const f = fixture();
    f.tabs.get.mockResolvedValueOnce({ ...TEMP, url: 'https://chatgpt.com/auth/login' });
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('navigation-changed'));
    expect(f.executeScript).not.toHaveBeenCalled();
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(90);
  });

  it('rejects a root-born replacement that restores the marker and forges a nonce slot, before any MAIN read', async () => {
    const f = fixture();
    const readBirth = isolatedBirth(ROOT, MARKER);
    const forged = vi.fn(() => wireOf({ ...RESULT, headerNames: ['arbitrary-private-value'] }));
    f.executeScript.mockImplementation(async injection => [
      docEntry(
        injection.world === 'ISOLATED'
          ? readBirth(injection)
          : runSerializedRead(injection, MARKER, forged),
        'replacement-root-b'
      ),
    ]);
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('navigation-changed'));
    expect(f.executeScript).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        target: { tabId: TEMP.id, frameIds: [0] },
        world: 'ISOLATED',
        args: [],
      })
    );
    expect(forged).not.toHaveBeenCalled();
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(TEMP.id);
  });

  it('accepts a genuine marker-born document that stripped its hash before the first poll, even with an immediately terminal MAIN wire', async () => {
    const f = fixture();
    const readBirth = isolatedBirth(MARKER, ROOT);
    f.tabs.get.mockResolvedValueOnce({ ...TEMP, url: ROOT });
    f.executeScript.mockImplementationOnce(async injection => [docEntry(readBirth(injection))]);
    f.executeScript.mockImplementationOnce(async injection => [
      {
        frameId: 0,
        documentId: DOC,
        result: runSerializedRead(injection, ROOT, () => wireOf(RESULT)),
      },
    ]);
    await expect(f.run()).resolves.toEqual(RESULT);
    expect(f.executeScript).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        target: { tabId: TEMP.id, documentIds: [DOC] },
        world: 'MAIN',
        args: [NONCE],
      })
    );
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(TEMP.id);
  });

  it.each([
    [[docEntry(null)], 'hook-unavailable'],
    [[docEntry(`${BIRTH}other`)], 'navigation-changed'],
    [[docEntry(`${BIRTH}marker:11111111-1111-1111-1111-111111111111`)], 'navigation-changed'],
    [[docEntry({ href: MARKER })], 'result-invalid'],
    [[docEntry(BORN, DOC, 7)], 'result-invalid'],
    [[{ frameId: 0, result: BORN }], 'result-invalid'],
    [[], 'result-invalid'],
    [[docEntry(BORN), docEntry(BORN)], 'result-invalid'],
  ] as const)(
    'fails closed on unusable birth evidence without any MAIN read: %#',
    async (witness, code) => {
      const f = fixture();
      f.executeScript.mockResolvedValueOnce([...witness]);
      await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema(code));
      expect(f.executeScript).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ world: 'ISOLATED' })
      );
      expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(TEMP.id);
    }
  );

  it('pins the marker-born document proven by Chrome, not an assumed first tab commit', async () => {
    const f = fixture();
    const bornReplacement = 'marker-born-replacement';
    f.executeScript.mockResolvedValueOnce([docEntry(BORN, bornReplacement)]);
    f.executeScript.mockResolvedValueOnce([docEntry(`${PREFIX}ready:${NONCE}`, bornReplacement)]);
    f.executeScript.mockResolvedValueOnce([docEntry(wireOf(RESULT), bornReplacement)]);
    await expect(f.run()).resolves.toEqual(RESULT);
    expect(f.executeScript).toHaveBeenCalledTimes(3);
    for (let call = 2; call <= 3; call += 1) {
      expect(f.executeScript).toHaveBeenNthCalledWith(
        call,
        expect.objectContaining({
          world: 'MAIN',
          target: { tabId: TEMP.id, documentIds: [bornReplacement] },
        })
      );
    }
  });

  it.each([
    wireOf({ ...RESULT, headerNames: ['unexpected:value'] }),
    { kind: 'result', result: RESULT },
    wireOf(RESULT).replace(NONCE, '11111111-1111-1111-1111-111111111111'),
  ])('stops on invalid or object-valued wire without attempting another read', async result => {
    const f = fixture();
    f.executeScript.mockResolvedValueOnce([docEntry(BORN)]);
    f.executeScript.mockResolvedValueOnce([
      {
        documentId: DOC,
        frameId: 0,
        result,
      },
    ]);
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('result-invalid'));
    expect(f.executeScript).toHaveBeenCalledTimes(2);
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(90);
  });

  it('reports cleanup failure without releasing names', async () => {
    const f = fixture();
    f.tabs.remove.mockRejectedValueOnce(new Error('sensitive browser detail'));
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('cleanup-failed'));
  });

  it('cleans only the late owned id after timeout and never retries creation', async () => {
    vi.useFakeTimers();
    const f = fixture();
    let finish!: (tab: { id: number }) => void;
    f.tabs.create.mockReturnValueOnce(
      new Promise(resolve => {
        finish = resolve;
      })
    );
    const pending = f.run(25);
    await vi.advanceTimersByTimeAsync(25);
    await expect(pending).resolves.toEqual(stopChatGptScopeSchema('timed-out'));
    await expect(f.run()).resolves.toEqual(stopChatGptScopeSchema('operation-in-progress'));
    expect(f.tabs.remove).not.toHaveBeenCalled();
    finish({ id: 90 });
    await vi.advanceTimersByTimeAsync(0);
    expect(f.tabs.create).toHaveBeenCalledOnce();
    expect(f.tabs.remove).toHaveBeenCalledExactlyOnceWith(90);
    expect(f.executeScript).not.toHaveBeenCalled();
  });
});

describe('ChatGPT scope-schema exact popup-only route', () => {
  const sender = () => ({
    id: chrome.runtime.id,
    url: chrome.runtime.getURL('src/popup/index.html'),
  });

  it('dispatches the exact popup action through the closed response contract', async () => {
    const query = vi.fn(async () => [SOURCE]);
    const prior = Object.getOwnPropertyDescriptor(chrome.tabs, 'query');
    Object.defineProperty(chrome.tabs, 'query', { value: query, configurable: true });
    try {
      const permitted = vi.fn(async () => false);
      const send = vi.fn();
      expect(routeChatGptScopeSchema(ACTION, sender(), send, permitted)).toBe(true);
      await vi.waitFor(() =>
        expect(send).toHaveBeenCalledExactlyOnceWith(
          stopChatGptScopeSchema('permission-unavailable')
        )
      );
      expect(query).not.toHaveBeenCalled();
      expect(permitted).toHaveBeenCalledOnce();
      expect(chrome.storage.sync.get).not.toHaveBeenCalled();
      expect(chrome.storage.local.get).not.toHaveBeenCalled();
    } finally {
      if (prior) Object.defineProperty(chrome.tabs, 'query', prior);
      else Reflect.deleteProperty(chrome.tabs, 'query');
    }
  });

  it('does not read accessors or query, create, execute, or clean up when the target envelope is invalid or absent', () => {
    const f = fixture();
    const get = vi.fn(() => TARGET.url);
    const getTarget = vi.fn(() => TARGET);
    const permitted = vi.fn();
    const send = vi.fn();
    const invalid = [
      { action: ACTION.action },
      { ...ACTION, target: Object.defineProperty({ ...TARGET }, 'url', { get }) },
      Object.defineProperty({ ...ACTION }, 'target', { get: getTarget }),
      { ...ACTION, target: { ...TARGET, tabId: -1 } },
      { ...ACTION, target: { ...TARGET, url: 'http://chatgpt.com/' } },
      { ...ACTION, target: Object.create(TARGET) },
      Object.assign(Object.create({ untrusted: true }), ACTION),
    ];
    const original = Object.getOwnPropertyDescriptor(globalThis, 'chrome')!;
    Object.defineProperty(globalThis, 'chrome', {
      ...original,
      value: { ...chrome, tabs: f.tabs, scripting: { executeScript: f.executeScript } },
    });
    try {
      for (const message of invalid) {
        expect(routeChatGptScopeSchema(message, sender(), send, permitted)).toBe(false);
        expect(send).toHaveBeenLastCalledWith(stopChatGptScopeSchema('invalid-message'));
      }
    } finally {
      Object.defineProperty(globalThis, 'chrome', original);
    }
    expect(get).not.toHaveBeenCalled();
    expect(getTarget).not.toHaveBeenCalled();
    expect(permitted).not.toHaveBeenCalled();
    expect(f.tabs.query).not.toHaveBeenCalled();
    expect(f.tabs.create).not.toHaveBeenCalled();
    expect(f.executeScript).not.toHaveBeenCalled();
    expect(f.tabs.remove).not.toHaveBeenCalled();
  });

  it.each([
    { tab: { id: 17 } },
    { frameId: 1 },
    { id: 'foreign' },
    { url: 'https://chatgpt.com/' },
    { url: 'chrome-extension://test-extension-id/src/snapshot-catalog/snapshot-catalog.html' },
  ])('rejects non-popup authority %j', extra => {
    const send = vi.fn();
    const permitted = vi.fn();
    expect(
      routeChatGptScopeSchema(
        ACTION,
        { ...sender(), ...extra } as chrome.runtime.MessageSender,
        send,
        permitted
      )
    ).toBe(false);
    expect(send).toHaveBeenCalledExactlyOnceWith(stopChatGptScopeSchema('invalid-sender'));
    expect(permitted).not.toHaveBeenCalled();
  });

  it.each([
    { slot: 'default' },
    { exportOperationId: 'opaque' },
    { textPreviewCaptureId: 'opaque' },
    { target: 'offscreen' },
  ])('does not accept widened envelopes %j', extra => {
    const send = vi.fn();
    const permitted = vi.fn();
    expect(routeChatGptScopeSchema({ ...ACTION, ...extra }, sender(), send, permitted)).toBe(false);
    expect(send).toHaveBeenCalledExactlyOnceWith(stopChatGptScopeSchema('invalid-message'));
    expect(permitted).not.toHaveBeenCalled();
  });
});
