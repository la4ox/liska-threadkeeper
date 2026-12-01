// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readChatGptScopeSchemaPageWire } from '../../src/background/chatgpt-scope-schema-probe';
import { startChatGptDocumentStartCapture } from '../../src/content/capture/chatgpt-document-start';
import { parseChatGptScopeSchemaWire } from '../../src/lib/chatgpt-scope-schema-contract';

const NONCE = 'f8c1f0a5-b3dd-4d2a-9a11-8e915f6c3e72';
const MARKER = `https://chatgpt.com/#liska-chatgpt-scope-schema=${NONCE}`;
const PATH = '/backend-api/conversations';
const QUERY =
  'offset=0&limit=20&order=updated&is_archived=false&is_starred=false&hide_snorlax=false&exclude_conversation_origin=tpp&expand=false';
const EXACT = `https://chatgpt.com${PATH}?${QUERY}`;

function fixture(href = MARKER, child = false) {
  const headerValue = vi.fn();
  const headerNames = vi.fn();
  const forbidden = vi.fn(() => {
    throw new Error('content-not-readable');
  });
  class TestHeaders extends Headers {
    override get(name: string) {
      headerValue(name);
      if (name !== 'content-type') return forbidden();
      return super.get(name);
    }
    override keys() {
      if (this === responseHeaders) headerNames();
      return super.keys();
    }
  }
  let responseHeaders: Headers | undefined;
  let timer: (() => void) | undefined;
  class TestResponse {
    constructor(readonly opts: { url?: string; status?: number; redirected?: boolean } = {}) {}
    get url() {
      return this.opts.url ?? EXACT;
    }
    get status() {
      return this.opts.status ?? 200;
    }
    get redirected() {
      return this.opts.redirected ?? false;
    }
    get headers() {
      return responseHeaders;
    }
  }
  Object.defineProperties(TestResponse.prototype, {
    body: { get: forbidden },
    bodyUsed: { get: forbidden },
    json: { value: forbidden },
    text: { value: forbidden },
    clone: { value: forbidden },
    arrayBuffer: { value: forbidden },
  });
  const fetch = vi.fn<(...args: Parameters<typeof window.fetch>) => Promise<unknown>>();
  const page = {
    Object,
    Reflect,
    JSON,
    String,
    URL,
    Request,
    Response: TestResponse,
    Headers: TestHeaders,
    Array,
    RegExp,
    Promise,
    fetch,
    location: { href },
    top: undefined as unknown,
    setTimeout(callback: () => void) {
      timer = callback;
      return 1;
    },
    clearTimeout() {
      timer = undefined;
    },
  };
  for (const key of ['document', 'localStorage', 'sessionStorage', 'indexedDB', 'cookieStore']) {
    Object.defineProperty(page, key, { get: forbidden });
  }
  if (!child) page.top = page;
  const read = () => parseChatGptScopeSchemaWire(readChatGptScopeSchemaPageWire(NONCE), NONCE);
  vi.stubGlobal('window', page);
  return {
    page,
    fetch,
    forbidden,
    headerValue,
    headerNames,
    read,
    start: () => startChatGptDocumentStartCapture(page as unknown as Window & typeof globalThis),
    expire: () => timer?.(),
    response(
      opts?: ConstructorParameters<typeof TestResponse>[0],
      headers: HeadersInit = {
        'x-z': 'hidden value',
        'Content-Type': 'application/json; charset=utf-8',
        'x-a': 'unseen value',
      }
    ) {
      responseHeaders = new TestHeaders(headers);
      return new TestResponse(opts);
    },
    replaceLateHelpers() {
      // Captured methods must not resolve poisoned page methods after arming.
      Object.defineProperties(TestHeaders.prototype, {
        keys: { value: forbidden },
        get: { value: forbidden },
      });
      Object.defineProperty(TestResponse.prototype, 'status', { get: forbidden });
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('ChatGPT document-start scope schema', () => {
  it.each([
    'https://chatgpt.com/',
    `${MARKER}&extra=1`,
    `${MARKER}\n`,
    MARKER.replace('/#', '/c/opaque#'),
    MARKER.replace('/#', '/?x=y#'),
    MARKER.replace('chatgpt.com', 'evil.test'),
    MARKER.replace('liska-', 'Liska-'),
  ])('is inert for non-exact marker %s', href => {
    const f = fixture(href);
    expect(f.start()).toEqual({ kind: 'inert' });
    expect(f.page.fetch).toBe(f.fetch);
    expect(f.fetch).not.toHaveBeenCalled();
    expect(f.forbidden).not.toHaveBeenCalled();
  });

  it('does not arm in a child frame at the marker', () => {
    const f = fixture(MARKER, true);
    expect(f.start()).toEqual({ kind: 'inert' });
    expect(f.page.fetch).toBe(f.fetch);
  });

  it('observes one page-owned response, returns the original promise, and never reads body, request headers, or other values', async () => {
    const f = fixture();
    const first = f.response();
    const promise = Promise.resolve(first);
    f.fetch.mockReturnValue(promise);
    const init = Object.defineProperties(
      { method: 'get' },
      {
        headers: { get: f.forbidden },
        credentials: { get: f.forbidden },
        body: { get: f.forbidden },
      }
    );
    expect(f.start()).toEqual({ kind: 'ready' });
    expect(f.fetch).not.toHaveBeenCalled();
    expect(f.read()).toEqual({ kind: 'ready' });
    f.replaceLateHelpers();
    const unrelated = f.page.fetch('https://chatgpt.com/backend-api/another-route');
    expect(unrelated).toBe(promise);
    expect(f.read()).toEqual({ kind: 'ready' });
    const shuffled = `${PATH}?${QUERY.split('&').reverse().join('&')}`;
    expect(f.page.fetch(shuffled, init)).toBe(promise);
    expect(f.page.fetch(shuffled, init)).toBe(promise);
    await promise;
    expect(f.fetch.mock.calls).toEqual([
      ['https://chatgpt.com/backend-api/another-route'],
      [shuffled, init],
      [shuffled, init],
    ]);
    expect(f.page.fetch).toBe(f.fetch);
    expect(f.read()).toEqual({
      kind: 'result',
      result: {
        schema: 'liska-chatgpt-scope-schema/1',
        status: 'observed',
        httpStatus: 200,
        json: true,
        probeDispatchCount: 0,
        scopeBinding: 'unresolved',
        headerNames: ['content-type', 'x-a', 'x-z'],
      },
    });
    expect(f.headerNames).toHaveBeenCalledOnce();
    expect(f.headerValue.mock.calls).toEqual([['content-type']]);
    expect(f.forbidden).not.toHaveBeenCalled();
  });

  it('accepts a native Request and a same-document host removal of the marker', async () => {
    const f = fixture();
    f.fetch.mockResolvedValue(f.response());
    const input = new Request(EXACT);
    Object.defineProperty(input, 'headers', { get: f.forbidden });
    f.start();
    f.page.location.href = 'https://chatgpt.com/';
    await f.page.fetch(input);
    expect(f.read()).toMatchObject({ kind: 'result', result: { status: 'observed' } });
    expect(f.forbidden).not.toHaveBeenCalled();
  });

  it.each([
    [EXACT, { method: 'POST' }],
    [EXACT.replace('offset=0', 'offset=20'), undefined],
    [`${EXACT}&limit=20`, undefined],
    [`${EXACT}&other=x`, undefined],
    [EXACT.replace('order=updated', 'order=%75pdated'), undefined],
    [EXACT.replace('expand=false', 'expand=true'), undefined],
    [`${EXACT}#x`, undefined],
  ] as const)(
    'stops on a nonexact list candidate without searching for a later response',
    async (url, init) => {
      const f = fixture();
      f.fetch.mockResolvedValue(f.response());
      f.start();
      await f.page.fetch(url, init);
      await f.page.fetch(EXACT);
      expect(f.read()).toMatchObject({ kind: 'result', result: { code: 'target-mismatch' } });
      expect(f.headerValue).not.toHaveBeenCalled();
      expect(f.headerNames).not.toHaveBeenCalled();
    }
  );

  it.each([
    [{ redirected: true }, 'response-redirected', null],
    [{ status: 302 }, 'response-redirected', 302],
    [
      { url: EXACT.replace('backend-api/conversations', 'auth/login') },
      'response-route-mismatch',
      null,
    ],
    [{ url: `${EXACT}&other=x` }, 'response-route-mismatch', null],
    [{ status: 401 }, 'response-unauthorized', 401],
    [{ status: 403 }, 'response-forbidden', 403],
    [{ status: 429 }, 'response-rate-limited', 429],
    [{ status: 503 }, 'response-http-error', 503],
  ] as const)('stops on bounded transport failure %j', async (opts, code, httpStatus) => {
    const f = fixture();
    f.fetch.mockResolvedValue(f.response(opts));
    f.start();
    await f.page.fetch(EXACT);
    expect(f.read()).toMatchObject({ kind: 'result', result: { code, httpStatus } });
    expect(f.headerNames).not.toHaveBeenCalled();
    expect(f.headerValue).not.toHaveBeenCalled();
  });

  it.each([
    [{ 'content-type': 'text/html', 'x-a': 'value' }, 'response-non-json'],
    [{ 'content-type': 'application/json, text/html' }, 'response-non-json'],
    [{ 'content-type': 'application/json', ['x'.repeat(129)]: 'value' }, 'header-schema-limit'],
    [
      {
        'content-type': 'application/json',
        ...Object.fromEntries(Array.from({ length: 64 }, (_, i) => [`x-${i}`, 'value'])),
      },
      'header-schema-limit',
    ],
  ] as const)(
    'does not expose any partial names from a challenge or an oversized schema',
    async (headers, code) => {
      const f = fixture();
      f.fetch.mockResolvedValue(f.response({}, headers));
      f.start();
      await f.page.fetch(EXACT);
      const result = f.read();
      expect(result).toMatchObject({ kind: 'result', result: { code, httpStatus: 200 } });
      expect(JSON.stringify(result)).not.toContain('headerNames');
      expect(f.headerValue.mock.calls).toEqual([['content-type']]);
    }
  );

  it('does not read an accessor method and does not install over an occupied state slot', async () => {
    const first = fixture();
    const init = Object.defineProperty({}, 'method', { get: first.forbidden });
    first.fetch.mockResolvedValue(first.response());
    first.start();
    await first.page.fetch(EXACT, init);
    expect(first.read()).toMatchObject({ kind: 'result', result: { code: 'target-mismatch' } });
    expect(first.forbidden).not.toHaveBeenCalled();
    const second = fixture();
    Object.defineProperty(second.page, `__liskaChatGptScopeSchema_${NONCE}`, {
      get: second.forbidden,
    });
    expect(second.start()).toEqual({ kind: 'error', code: 'hook-state-failed' });
    expect(second.forbidden).not.toHaveBeenCalled();
  });

  it('reserves a fixed failure wire even when native-response setup fails', () => {
    const f = fixture();
    Object.defineProperty(f.page, 'Headers', { get: f.forbidden });
    expect(f.start()).toEqual({ kind: 'error', code: 'hook-state-failed' });
    const slot = `__liskaChatGptScopeSchema_${NONCE}`;
    expect(Reflect.defineProperty(f.page, slot, { value: () => 'x-private' })).toBe(false);
    expect(f.read()).toMatchObject({ kind: 'result', result: { code: 'hook-unavailable' } });
  });

  it('stops at timeout and does not overwrite a later page fetch wrapper', () => {
    const f = fixture();
    f.start();
    f.page.fetch = vi.fn();
    const later = f.page.fetch;
    f.expire();
    expect(f.page.fetch).toBe(later);
    expect(f.read()).toMatchObject({ kind: 'result', result: { code: 'timed-out' } });
    expect(f.fetch).not.toHaveBeenCalled();
  });
});
