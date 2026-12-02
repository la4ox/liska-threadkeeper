// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { startChatGptInteractiveHeaderNames } from '../../src/content/capture/chatgpt-interactive-header-names-observer';
import {
  HEADER_NAMES_MARKER,
  HEADER_NAMES_WIRE,
  parseHeaderNamesWire,
} from '../../src/lib/chatgpt-interactive-header-names-evidence';

const nonce = '12345678-1234-1234-1234-123456789abc';
const root = 'https://chatgpt.com/';
const marker = root + HEADER_NAMES_MARKER + nonce;
const slot = '__liskaChatGptInteractiveHeaderNames_' + nonce;
const route = '/backend-api/conversations';
const query =
  'order=PRIVATE_ORDER&offset=53&expand=true&is_archived=false&hide_snorlax=false&is_starred=false&limit=004&exclude_conversation_origin=PRIVATE_ORIGIN';
const target = route + '?' + query;
const exact = new URL(target, root).href;
const unrelated = '/backend-api/conversations/PRIVATE_CONTENT';

class ResponseFixture {
  constructor(
    private readonly options: {
      status?: number;
      url?: string;
      redirected?: boolean;
      headers?: Headers;
    } = {}
  ) {}

  get url() {
    return this.options.url ?? exact;
  }

  get status() {
    return this.options.status ?? 200;
  }

  get redirected() {
    return this.options.redirected ?? false;
  }

  get headers() {
    return (
      this.options.headers ??
      new Headers({
        'X-Ready': 'PRIVATE_HEADER',
        'content-type': 'application/vnd.test+json; charset=utf-8',
        'A-Token': 'PRIVATE_ACCOUNT',
      })
    );
  }

  clone(): never {
    throw new Error('Response clone forbidden');
  }

  json(): never {
    throw new Error('Response consumption forbidden');
  }
}

function deferred<T>() {
  let resolve!: (result: T) => void;
  let reject!: (result: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function sandbox(fetch = vi.fn<(...args: unknown[]) => unknown>(), href = marker) {
  let now = 0;
  const page = {
    Object,
    Reflect,
    String,
    URL,
    Request,
    RegExp,
    Array,
    Headers,
    Promise,
    performance: { now: () => now },
    Response: ResponseFixture,
    fetch,
    location: { href },
    top: undefined as unknown,
    setTimeout: vi.fn((_callback: () => void, _delay: number) => 42),
    clearTimeout: vi.fn(),
  };
  page.top = page;
  const arm = () =>
    startChatGptInteractiveHeaderNames(page as unknown as Window & typeof globalThis);
  const wire = () => (Object.getOwnPropertyDescriptor(page, slot)?.value as () => string)();
  const result = () => parseHeaderNamesWire(wire(), nonce);
  const invoke = (args: unknown[], receiver: unknown = page) =>
    Reflect.apply(page.fetch, receiver, args);
  const expire = () => {
    now = 20_000;
    page.setTimeout.mock.calls[0][0]();
  };
  return { page, arm, wire, result, invoke, expire, setNow: (time: number) => (now = time) };
}

function stopped(code: string) {
  return { kind: 'terminal', terminal: { status: 'stopped', code } };
}

function forwardThroughPageWrappers(probe: ReturnType<typeof sandbox>, count: number) {
  for (let index = 0; index < count; index += 1) {
    const inner = probe.page.fetch;
    probe.page.fetch = vi.fn(function (this: unknown, ...args: unknown[]) {
      return Reflect.apply(inner, this, args);
    });
  }
  return probe.page.fetch;
}

describe('marked ChatGPT response names observer', () => {
  it('is synchronous and inert outside its exact top-frame marker', () => {
    for (const location of [
      root,
      root + '#liska-chatgpt-interactive-header-names=' + nonce,
      marker + 'A',
      marker + '&extra',
      marker.replace('/#', '/c/x#'),
    ]) {
      const probe = sandbox(undefined, location);
      expect(probe.arm()).toEqual({ kind: 'inert' });
      expect(probe.page.setTimeout).not.toHaveBeenCalled();
    }
    const frame = sandbox();
    frame.page.top = {};
    expect(frame.arm()).toEqual({ kind: 'inert' });
    const locked = sandbox();
    Object.defineProperty(locked.page, 'fetch', { get: () => vi.fn() });
    expect(locked.arm()).toMatchObject({ kind: 'error' });
    expect(locked.result()).toEqual({ kind: 'not-armed' });
  });

  it('does not re-arm its immutable slot, and restores an originally inherited fetch', async () => {
    const pending = Promise.resolve(new ResponseFixture());
    const original = vi.fn(() => pending);
    const probe = sandbox(original);
    Reflect.deleteProperty(probe.page, 'fetch');
    Object.setPrototypeOf(probe.page, { fetch: original });
    expect(probe.arm()).toEqual({ kind: 'ready' });
    const wrapper = probe.page.fetch;
    expect(probe.arm()).toMatchObject({ kind: 'error' });
    expect(probe.page.fetch).toBe(wrapper);
    expect(probe.invoke([target])).toBe(pending);
    await pending;
    expect(probe.page.fetch).toBe(original);
    expect(Object.getOwnPropertyDescriptor(probe.page, 'fetch')).toBeUndefined();
    expect(probe.wire()).toContain('observed:');
  });

  it('fails closed when the timer cannot install, restoring the exact original fetch', () => {
    const original = vi.fn();
    const probe = sandbox(original);
    probe.page.setTimeout.mockImplementation(() => {
      throw new Error('PRIVATE_TIMER');
    });
    expect(probe.arm()).toMatchObject({ kind: 'error' });
    expect(probe.page.fetch).toBe(original);
    expect(probe.result()).toEqual({ kind: 'not-armed' });
  });

  it('keeps the original promise and caller-visible result when response hooks are unavailable', async () => {
    const opaque = { then: vi.fn() };
    const notNative = sandbox(vi.fn(() => opaque));
    notNative.arm();
    expect(notNative.invoke([target])).toBe(opaque);
    expect(opaque.then).not.toHaveBeenCalled();
    expect(notNative.result()).toEqual(stopped('hook-unavailable'));

    const hostileResponse = Promise.resolve({ PRIVATE_NOT_A_RESPONSE: true });
    const unbranded = sandbox(vi.fn(() => hostileResponse));
    unbranded.arm();
    expect(unbranded.invoke([target])).toBe(hostileResponse);
    await hostileResponse;
    expect(unbranded.result()).toEqual(stopped('hook-unavailable'));
  });

  it('does not coerce unsupported inputs, even if they could stringify to the target', () => {
    const opaque = { toString: vi.fn(() => target) };
    const fetch = vi.fn(() => Promise.resolve(new ResponseFixture()));
    const probe = sandbox(fetch);
    probe.arm();
    probe.invoke([opaque]);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(opaque);
    expect(opaque.toString).not.toHaveBeenCalled();
    expect(probe.result()).toEqual(stopped('candidate-mismatch'));
  });

  it('emits no names if the captured key iterator throws after the JSON gate', async () => {
    const keys = Headers.prototype.keys;
    const spy = vi
      .spyOn(Headers.prototype, 'keys')
      .mockImplementationOnce(keys)
      .mockImplementation(() => {
        throw new Error('PRIVATE_ITERATOR');
      });
    try {
      const pending = Promise.resolve(new ResponseFixture());
      const probe = sandbox(vi.fn(() => pending));
      probe.arm();
      expect(probe.invoke([target])).toBe(pending);
      await pending;
      expect(probe.result()).toEqual(stopped('headers-invalid'));
      expect(probe.wire()).not.toContain('PRIVATE');
    } finally {
      spy.mockRestore();
    }
  });

  it('sorts and deduplicates name iterator results without retaining any values', async () => {
    const keys = vi
      .spyOn(Headers.prototype, 'keys')
      .mockImplementation(
        () =>
          ['x-second', 'content-type', 'x-first', 'x-second'].values() as ReturnType<
            Headers['keys']
          >
      );
    try {
      const pending = Promise.resolve(new ResponseFixture());
      const probe = sandbox(vi.fn(() => pending));
      probe.arm();
      probe.invoke([target]);
      await pending;
      expect(probe.result()).toEqual({
        kind: 'terminal',
        terminal: { status: 'observed', headerNames: ['content-type', 'x-first', 'x-second'] },
      });
      expect(keys).toHaveBeenCalledTimes(2);
    } finally {
      keys.mockRestore();
    }
  });

  it('does not intercept init access or fail the page on a document location exception', () => {
    const original = vi.fn();
    const probe = sandbox(original);
    probe.arm();
    Object.defineProperty(probe.page.location, 'href', {
      get() {
        throw new Error('PRIVATE_LOCATION');
      },
    });
    expect(() => probe.invoke([target])).not.toThrow();
    expect(original).toHaveBeenCalledExactlyOnceWith(target);
    expect(probe.result()).toEqual({ kind: 'route-mismatch' });
  });

  it('passes exact receiver and all arguments once, returns the same promise and only derives names', async () => {
    const pending = deferred<ResponseFixture>();
    const fetch = vi.fn(() => pending.promise);
    const peekValue = vi.spyOn(Headers.prototype, 'get');
    const peekEntries = vi.spyOn(Headers.prototype, 'entries');
    const peekValues = vi.spyOn(Headers.prototype, 'values');
    try {
      const probe = sandbox(fetch);
      expect(probe.arm()).toEqual({ kind: 'ready' });
      expect(probe.result()).toEqual({ kind: 'ready' });
      expect(probe.page.setTimeout).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 20_000);
      const receiver = { receiver: true };
      const init = { method: 'get' };
      const args = [new URL(exact), init, 'PRIVATE_EXTRA_ARGUMENT'];
      expect(probe.invoke(args, receiver)).toBe(pending.promise);
      expect(fetch).toHaveBeenCalledExactlyOnceWith(...args);
      expect(fetch.mock.contexts).toEqual([receiver]);
      expect(probe.result()).toEqual({ kind: 'pending' });
      pending.resolve(new ResponseFixture());
      await pending.promise;
      expect(probe.result()).toEqual({
        kind: 'terminal',
        terminal: { status: 'observed', headerNames: ['a-token', 'content-type', 'x-ready'] },
      });
      expect(probe.wire()).not.toMatch(/PRIVATE|application|chatgpt\.com|offset|53/);
      expect(peekValue).toHaveBeenCalledExactlyOnceWith('content-type');
      expect(peekEntries).not.toHaveBeenCalled();
      expect(peekValues).not.toHaveBeenCalled();
      expect(probe.page.fetch).toBe(fetch);
      expect(probe.page.clearTimeout).toHaveBeenCalledExactlyOnceWith(42);
    } finally {
      peekValue.mockRestore();
      peekEntries.mockRestore();
      peekValues.mockRestore();
    }
  });

  it('ignores provably unrelated requests and never lets a faster later candidate overtake the first', async () => {
    const first = deferred<ResponseFixture>();
    const later = Promise.resolve(
      new ResponseFixture({
        headers: new Headers({ 'content-type': 'application/json', 'x-later': 'PRIVATE_LATER' }),
      })
    );
    const fetch = vi.fn((input: unknown) => (input instanceof Request ? first.promise : later));
    const probe = sandbox(fetch);
    probe.arm();
    forwardThroughPageWrappers(probe, 2);
    probe.invoke([unrelated]);
    probe.invoke(['https://unrelated.invalid/backend-api/conversations?' + query]);
    probe.invoke([target.replace(route, '/backend-api/gizmos/PRIVATE_ID/conversations')]);
    probe.invoke(['data:text/plain,' + 'x'.repeat(4_096)]);
    expect(probe.result()).toEqual({ kind: 'ready' });
    expect(probe.invoke([new Request(exact)])).toBe(first.promise);
    expect(probe.invoke([target])).toBe(later);
    await later;
    expect(probe.result()).toEqual({ kind: 'pending' });
    first.resolve(new ResponseFixture());
    await first.promise;
    expect(probe.wire()).toContain('x-ready');
    expect(probe.wire()).not.toContain('x-later');
    expect(fetch).toHaveBeenCalledTimes(6);
  });

  it.each([1, 3])(
    'observes through %i forwarding page wrappers without restoring over them',
    async count => {
      const pending = deferred<ResponseFixture>();
      const original = vi.fn(() => pending.promise);
      const probe = sandbox(original);
      expect(probe.arm()).toEqual({ kind: 'ready' });
      const outer = forwardThroughPageWrappers(probe, count);
      const descriptor = Object.getOwnPropertyDescriptor(probe.page, 'fetch');
      expect(probe.result()).toEqual({ kind: 'ready' });
      expect(probe.invoke([target])).toBe(pending.promise);
      expect(probe.result()).toEqual({ kind: 'pending' });
      pending.resolve(new ResponseFixture());
      await pending.promise;
      expect(probe.result()).toEqual({
        kind: 'terminal',
        terminal: { status: 'observed', headerNames: ['a-token', 'content-type', 'x-ready'] },
      });
      expect(outer).toHaveBeenCalledExactlyOnceWith(target);
      expect(original).toHaveBeenCalledExactlyOnceWith(target);
      expect(probe.page.fetch).toBe(outer);
      expect(Object.getOwnPropertyDescriptor(probe.page, 'fetch')).toEqual(descriptor);
    }
  );

  it('keeps a bypassed observer ready until the original deadline, without reading names or touching the replacement', async () => {
    const promise = Promise.resolve(new ResponseFixture());
    const original = vi.fn(() => promise);
    const probe = sandbox(original);
    probe.arm();
    const replacement = vi.fn(() => promise);
    probe.page.fetch = replacement;
    const descriptor = Object.getOwnPropertyDescriptor(probe.page, 'fetch');
    expect(probe.result()).toEqual({ kind: 'ready' });
    expect(probe.invoke([target])).toBe(promise);
    await promise;
    probe.setNow(19_999);
    expect(probe.result()).toEqual({ kind: 'ready' });
    probe.expire();
    expect(probe.result()).toEqual(stopped('page-timeout'));
    expect(probe.wire()).not.toContain('observed:');
    expect(probe.page.setTimeout).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 20_000);
    expect(probe.page.fetch).toBe(replacement);
    expect(Object.getOwnPropertyDescriptor(probe.page, 'fetch')).toEqual(descriptor);
    expect(original).not.toHaveBeenCalled();
  });

  it.each([
    [target.replace(route, '/old/../backend-api/conversations'), undefined, 'candidate-mismatch'],
    [target + '#private-fragment', undefined, 'candidate-mismatch'],
    [target, { method: 'POST' }, 'candidate-mismatch'],
    [target, Object.create({ method: 'GET' }), 'candidate-mismatch'],
    [
      target,
      Object.defineProperty({}, 'method', {
        get: () => {
          throw 'PRIVATE_METHOD';
        },
      }),
      'candidate-mismatch',
    ],
    [route, undefined, 'grammar-invalid'],
    [target.replace('&limit=004', ''), undefined, 'grammar-invalid'],
    [target + '&offset=60', undefined, 'grammar-invalid'],
    [target + '&account=PRIVATE_VALUE', undefined, 'grammar-invalid'],
    [target.replace('offset=53', 'offset=%35%33'), undefined, 'grammar-invalid'],
    [target.replace('order=PRIVATE_ORDER', 'order=PRIVATE+ORDER'), undefined, 'grammar-invalid'],
    [target.replace('expand=true', 'expand=True'), undefined, 'grammar-invalid'],
    [target.replace('order=PRIVATE_ORDER', 'order=53'), undefined, 'grammar-invalid'],
    [target.replace('limit=004', 'limit=-4'), undefined, 'grammar-invalid'],
    [
      target.replace('exclude_conversation_origin=PRIVATE_ORIGIN', 'exclude_conversation_origin='),
      undefined,
      'grammar-invalid',
    ],
    [target + '&', undefined, 'grammar-invalid'],
    [target.replace('PRIVATE_ORDER', 'x'.repeat(4_096)), undefined, 'grammar-invalid'],
  ])('locks the first rejected candidate with a fixed stop (%#)', (input, init, code) => {
    const fake = {
      get then() {
        throw new Error('Do not inspect rejected grammar');
      },
    };
    const fetch = vi.fn().mockReturnValue(fake);
    const probe = sandbox(fetch);
    probe.arm();
    expect(probe.invoke([input, init])).toBe(fake);
    expect(probe.invoke([target])).toBe(fake);
    expect(probe.result()).toEqual(stopped(code));
    expect(probe.wire()).not.toContain('PRIVATE');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    [{ redirected: true }, 'response-redirected'],
    [{ url: exact.replace('offset=53', 'offset=0') }, 'response-url-mismatch'],
    [{ status: 204 }, 'response-non-200'],
    [{ headers: new Headers({ 'content-type': 'text/html' }) }, 'response-non-json'],
    [
      { headers: new Headers({ 'content-type': 'application/json, text/html' }) },
      'response-non-json',
    ],
    [
      { headers: new Headers({ 'content-type': 'application/json;' + 'a'.repeat(256) }) },
      'response-non-json',
    ],
    [
      {
        headers: new Headers({ 'content-type': 'application/json', ['x'.repeat(129)]: 'PRIVATE' }),
      },
      'headers-invalid',
    ],
    [
      {
        headers: new Headers(
          Object.fromEntries([
            ['content-type', 'application/json'],
            ...Array.from({ length: 64 }, (_, i) => ['x-' + i, 'PRIVATE']),
          ])
        ),
      },
      'headers-invalid',
    ],
  ] as const)(
    'refuses to publish partial names after response validation fails (%#)',
    async (options, code) => {
      const promise = Promise.resolve(new ResponseFixture(options));
      const probe = sandbox(vi.fn(() => promise));
      probe.arm();
      expect(probe.invoke([target])).toBe(promise);
      await promise;
      expect(probe.result()).toEqual(stopped(code));
      expect(probe.wire()).not.toContain('PRIVATE');
    }
  );

  it('preserves the original async rejection and synchronous throw through forwarding wrappers', async () => {
    const error = new Error('PRIVATE_ERROR');
    const pending = deferred<ResponseFixture>();
    const receiver = { receiver: true };
    const input = new Request(exact);
    const init = { method: 'get' };
    const args = [input, init, 'PRIVATE_EXTRA_ARGUMENT'];
    const asyncFetch = vi.fn<(...args: unknown[]) => unknown>(() => pending.promise);
    const asyncProbe = sandbox(asyncFetch);
    asyncProbe.arm();
    const asyncOuter = forwardThroughPageWrappers(asyncProbe, 2);
    expect(asyncProbe.invoke(args, receiver)).toBe(pending.promise);
    expect(asyncProbe.result()).toEqual({ kind: 'pending' });
    pending.reject(error);
    await expect(pending.promise).rejects.toBe(error);
    expect(asyncProbe.result()).toEqual(stopped('fetch-rejected'));
    expect(asyncProbe.page.fetch).toBe(asyncOuter);
    const syncFetch = vi.fn<(...args: unknown[]) => unknown>(() => {
      throw error;
    });
    const syncProbe = sandbox(syncFetch);
    syncProbe.arm();
    const syncOuter = forwardThroughPageWrappers(syncProbe, 2);
    let caught: unknown;
    try {
      syncProbe.invoke(args, receiver);
    } catch (reason) {
      caught = reason;
    }
    expect(caught).toBe(error);
    expect(syncProbe.result()).toEqual(stopped('fetch-rejected'));
    expect(syncProbe.page.fetch).toBe(syncOuter);
    for (const fetch of [asyncFetch, syncFetch]) {
      expect(fetch).toHaveBeenCalledExactlyOnceWith(...args);
      expect(fetch.mock.contexts[0]).toBe(receiver);
      expect(fetch.mock.calls[0][0]).toBe(input);
      expect(fetch.mock.calls[0][1]).toBe(init);
    }
    for (const probe of [asyncProbe, syncProbe]) expect(probe.wire()).not.toContain('PRIVATE');
  });

  it('honors route and deadline when the claimed promise later resolves', async () => {
    for (const when of ['timer', 'late-callback', 'route']) {
      const pending = deferred<ResponseFixture>();
      const original = vi.fn(() => pending.promise);
      const probe = sandbox(original);
      probe.arm();
      probe.invoke([target]);
      if (when === 'timer') probe.expire();
      if (when === 'late-callback') probe.setNow(20_001);
      if (when === 'route') probe.page.location.href = root + 'c/PRIVATE';
      pending.resolve(new ResponseFixture());
      await pending.promise;
      expect(probe.result()).toEqual(
        when === 'route' ? { kind: 'route-mismatch' } : stopped('page-timeout')
      );
      expect(probe.page.fetch).toBe(original);
      expect(probe.wire()).not.toContain('PRIVATE');
      expect(probe.wire().startsWith(HEADER_NAMES_WIRE)).toBe(true);
    }
  });

  it('completes an admitted pending response even after fetch is replaced without forwarding', async () => {
    const pending = deferred<ResponseFixture>();
    const original = vi.fn(() => pending.promise);
    const probe = sandbox(original);
    probe.arm();
    expect(probe.invoke([target])).toBe(pending.promise);
    const replacement = vi.fn();
    probe.page.fetch = replacement;
    expect(probe.result()).toEqual({ kind: 'pending' });
    pending.resolve(new ResponseFixture());
    await pending.promise;
    expect(probe.result()).toEqual({
      kind: 'terminal',
      terminal: { status: 'observed', headerNames: ['a-token', 'content-type', 'x-ready'] },
    });
    expect(probe.page.fetch).toBe(replacement);
    expect(replacement).not.toHaveBeenCalled();
    expect(original).toHaveBeenCalledExactlyOnceWith(target);
  });

  it.each(['observed', 'error', 'timeout'])(
    'retained Liska wrapper only forwards after %s',
    async end => {
      const response = Promise.resolve(new ResponseFixture());
      const original = vi.fn<(...args: unknown[]) => unknown>(() => response);
      const probe = sandbox(original);
      probe.arm();
      const retained = probe.page.fetch;
      const outer = forwardThroughPageWrappers(probe, 1);
      if (end === 'timeout') probe.expire();
      else if (end === 'error') probe.invoke([route]);
      else probe.invoke([target]);
      await response;
      expect(probe.result()).toMatchObject(
        end === 'observed'
          ? { kind: 'terminal', terminal: { status: 'observed' } }
          : stopped(end === 'error' ? 'grammar-invalid' : 'page-timeout')
      );
      const settledWire = probe.wire();
      original.mockClear();
      const inspect = vi.fn(() => undefined);
      const init = new Proxy({}, { getOwnPropertyDescriptor: inspect });
      const receiver = {};
      expect(Reflect.apply(retained, receiver, [target, init])).toBe(response);
      await response;
      expect(original).toHaveBeenCalledExactlyOnceWith(target, init);
      expect(original.mock.contexts[0]).toBe(receiver);
      expect(inspect).not.toHaveBeenCalled();
      expect(probe.page.fetch).toBe(outer);
      expect(probe.wire()).toBe(settledWire);
    }
  );
});
