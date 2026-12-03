// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { startChatGptInteractiveRequestScope } from '../../src/content/capture/chatgpt-interactive-request-scope-observer';
import {
  REQUEST_SCOPE_MARKER,
  parseRequestScopeWire,
} from '../../src/lib/chatgpt-interactive-request-scope-wire';

const root = 'https://chatgpt.com/';
const nonce = 'n'.repeat(128);
const marker = root + REQUEST_SCOPE_MARKER + nonce + '.21000';
const route = '/backend-api/conversations';
const target =
  route +
  '?order=PRIVATE_ORDER&offset=004&expand=true&is_archived=false&hide_snorlax=false&is_starred=false&limit=20&exclude_conversation_origin=PRIVATE_ORIGIN';
const exact = new URL(target, root).href;
const name = 'ChatGPT-Account-ID';
const value = 'PRIVATE_!~"\\Aa';
const init = { headers: { [name]: value } };
const stopped = (code: string) => ({ kind: 'terminal', terminal: { status: 'stopped', code } });

class ResponseFixture {
  constructor(
    private readonly options: {
      redirected?: boolean;
      status?: number;
      url?: string;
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
      new Headers({ 'content-type': 'application/vnd.test+json; charset=utf-8' })
    );
  }
  clone(): never {
    throw new Error('forbidden Response clone');
  }
  json(): never {
    throw new Error('forbidden Response body');
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function sandbox(href = marker) {
  let now = 5_000;
  const response = deferred<unknown>();
  const digest = deferred<ArrayBuffer>();
  const digestFn = vi.fn((_algorithm: string, _bytes: Uint8Array) => digest.promise);
  const original = vi.fn<(...args: unknown[]) => unknown>(() => response.promise);
  const page = {
    Object,
    Reflect,
    String,
    URL,
    Request,
    Response: ResponseFixture,
    Headers,
    Promise,
    JSON,
    Array,
    Symbol,
    Uint8Array,
    ArrayBuffer,
    TextEncoder,
    RegExp,
    Date: { now: () => now },
    crypto: { subtle: { digest: digestFn } },
    fetch: original,
    location: { href },
    top: undefined as unknown,
    setTimeout: vi.fn((_callback: () => void, _delay: number) => 42),
    clearTimeout: vi.fn(),
  };
  page.top = page;
  const arm = () =>
    startChatGptInteractiveRequestScope(page as unknown as Window & typeof globalThis);
  const wire = () =>
    (
      Object.getOwnPropertyDescriptor(page, '__liskaChatGptInteractiveRequestScope_' + nonce)
        ?.value as () => string
    )();
  const result = () => parseRequestScopeWire(wire(), nonce);
  const invoke = (args: unknown[], receiver: unknown = page) =>
    Reflect.apply(page.fetch, receiver, args);
  return {
    page,
    arm,
    wire,
    result,
    invoke,
    original,
    response,
    digest,
    digestFn,
    time: (time: number) => {
      now = time;
    },
  };
}

const hashBytes = new Uint8Array(32).fill(0xab);
const observed = (carrier: string, digest = 'ab'.repeat(32)) => ({
  kind: 'terminal',
  terminal: { status: 'observed', carrier, digest },
});

describe('marked first request-scope observation', () => {
  it('admits the canonical scoped preimage and uses the exact receiver, arguments and response promise', async () => {
    const f = sandbox();
    f.digestFn.mockImplementation(
      async (_algorithm, bytes) =>
        Uint8Array.from(createHash('sha256').update(bytes).digest()).buffer
    );
    const spy = vi.spyOn(Headers.prototype, 'get');
    const keys = vi.spyOn(Headers.prototype, 'keys');
    try {
      expect(f.arm()).toEqual({ kind: 'ready' });
      const receiver = { receiver: true };
      const args = [new URL(exact), init, 'PRIVATE_EXTRA'];
      expect(f.invoke(args, receiver)).toBe(f.response.promise);
      expect(f.original.mock.contexts).toEqual([receiver]);
      expect(f.original).toHaveBeenCalledExactlyOnceWith(...args);
      expect(f.result()).toEqual({ kind: 'pending' });
      const preimage = JSON.stringify([
        'liska-chatgpt-request-scope/1',
        'https://chatgpt.com',
        'chatgpt-account-id',
        value,
      ]);
      expect(f.digestFn).toHaveBeenCalledExactlyOnceWith(
        'SHA-256',
        new TextEncoder().encode(preimage)
      );
      f.response.resolve(new ResponseFixture());
      await f.response.promise;
      expect(f.result()).toEqual(
        observed('init-record', createHash('sha256').update(preimage).digest('hex'))
      );
      expect(f.wire()).not.toMatch(/PRIVATE|chatgpt-account-id|https:|offset|application/);
      expect(spy).toHaveBeenCalledExactlyOnceWith('content-type');
      expect(keys).not.toHaveBeenCalled();
      expect(f.page.fetch).toBe(f.original);
    } finally {
      spy.mockRestore();
      keys.mockRestore();
    }
  });

  it.each(['hash', 'response'])(
    'joins either order, with %s first and until both succeed',
    async first => {
      const f = sandbox();
      const headers = [
        [
          'x-private',
          {
            get value() {
              throw 'PRIVATE';
            },
          },
        ],
        [name.toUpperCase(), value],
      ];
      const request = new Request(exact, { headers: { [name]: 'NOT_THE_SELECTED_VALUE' } });
      const fallback = vi.spyOn(Request.prototype, 'headers', 'get').mockImplementation(() => {
        throw 'PRIVATE';
      });
      try {
        f.arm();
        expect(f.invoke([request, { headers }])).toBe(f.response.promise);
        if (first === 'hash') {
          f.digest.resolve(hashBytes.buffer);
          await f.digest.promise;
        } else {
          f.response.resolve(new ResponseFixture());
          await f.response.promise;
        }
        expect(f.result()).toEqual({ kind: 'pending' });
        f.invoke([target, init]);
        f.response.resolve(new ResponseFixture());
        f.digest.resolve(hashBytes.buffer);
        await Promise.all([f.response.promise, f.digest.promise]);
        expect(f.result()).toEqual(observed('init-tuples'));
        expect(fallback).not.toHaveBeenCalled();
        expect(f.digestFn).toHaveBeenCalledOnce();
        expect(f.original).toHaveBeenCalledTimes(2);
      } finally {
        fallback.mockRestore();
      }
    }
  );

  const dense = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      i === 0 ? [name, value] : ['x-' + i, 'PRIVATE_OTHER']
    );
  const denseRecord = (count: number) => Object.fromEntries(dense(count));
  const accessor = vi.fn(() => {
    throw 'PRIVATE_ACCESSOR';
  });
  const field = (name: PropertyKey, attrs: PropertyDescriptor) =>
    Object.defineProperty({}, name, attrs);

  it.each([
    ['missing init', undefined, 'carrier-unavailable'],
    ['undefined header', { headers: undefined }, 'carrier-unavailable'],
    ['header accessor', field('headers', { get: accessor }), 'invalid-init'],
    ['null init is not ordinary data', null, 'invalid-init'],
    ['inherited init', Object.create({ headers: init.headers }), 'candidate-mismatch'],
    ['null carrier', { headers: null }, 'unsupported-carrier'],
    ['native Headers', { headers: new Headers(init.headers) }, 'unsupported-carrier'],
    ['arbitrary iterable', { headers: new Set([[name, value]]) }, 'unsupported-carrier'],
    ['request object as carrier', { headers: new Request(exact, init) }, 'unsupported-carrier'],
    [
      'header carrier exotic prototype',
      { headers: Object.create(init.headers) },
      'unsupported-carrier',
    ],
    [
      'inherited headers target',
      { headers: Object.create({ [name]: value }) },
      'unsupported-carrier',
    ],
    ['absent', { headers: { 'x-other': value } }, 'header-absent'],
    [
      'duplicate record',
      { headers: { ...init.headers, [name.toLowerCase()]: value } },
      'duplicate-header',
    ],
    [
      'duplicate tuples',
      {
        headers: [
          [name, value],
          [name.toLowerCase(), value],
        ],
      },
      'duplicate-header',
    ],
    ['empty', { headers: [[name, '']] }, 'invalid-header-value'],
    ['257 chars', { headers: [[name, 'x'.repeat(257)]] }, 'invalid-header-value'],
    ['non-string', { headers: [[name, { toString: accessor }]] }, 'invalid-header-value'],
    [
      'invalid name',
      {
        headers: [
          ['bad name', value],
          [name, value],
        ],
      },
      'invalid-carrier',
    ],
    [
      '129-unit name',
      {
        headers: [
          ['x'.repeat(129), value],
          [name, value],
        ],
      },
      'invalid-carrier',
    ],
    ['extra symbol', { headers: { ...init.headers, [Symbol()]: value } }, 'invalid-carrier'],
    [
      'unrelated accessor',
      { headers: field('other', { get: accessor, enumerable: true }) },
      'invalid-carrier',
    ],
    ['non-enumerable', { headers: field(name, { value }) }, 'invalid-carrier'],
    ['33 tuples', { headers: dense(33) }, 'invalid-carrier'],
    ['33 names', { headers: denseRecord(33) }, 'invalid-carrier'],
    ['sparse array', { headers: [, [name, value]] }, 'invalid-carrier'],
    ['sparse tuple', { headers: [[name, ,]] }, 'invalid-carrier'],
    ['wide tuple', { headers: [[name, value, null]] }, 'invalid-carrier'],
    [
      'extra tuple key',
      { headers: [Object.assign([name, value], { other: true })] },
      'invalid-carrier',
    ],
    ...[' ', ',', '\t', '\r', '\n', '\x1f', '\x7f', 'Ж', '😀'].map(char => [
      'value code unit',
      { headers: [[name, 'x' + char]] },
      'invalid-header-value',
    ]),
  ])('stops the first candidate on unsupported scope: %s', (_label, badInit, code) => {
    const f = sandbox();
    f.arm();
    const input = new Request(exact, init);
    expect(f.invoke([input, badInit])).toBe(f.response.promise);
    f.invoke([target, init]);
    expect(f.result()).toEqual(stopped(code as string));
    expect(f.original).toHaveBeenCalledTimes(2);
    expect(f.digestFn).not.toHaveBeenCalled();
    expect(accessor).not.toHaveBeenCalled();
  });

  it.each([
    [
      'init-record',
      Object.assign(Object.create(null), denseRecord(32), { ['z'.repeat(128)]: 'nothing' }),
    ],
    [
      'init-tuples',
      dense(32).map(([key, v], index) => (index === 31 ? ['x'.repeat(128), v] : [key, v])),
    ],
    ['init-record', { [name]: '!' }],
    ['init-record', { [name]: '~'.repeat(256) }],
  ])('accepts the exact ADR-096 limits (%#)', async (carrier, headers) => {
    // At most 32 own keys, including the 128-unit name.
    if (!Array.isArray(headers) && Reflect.ownKeys(headers).length === 33) delete headers['x-31'];
    const f = sandbox();
    f.arm();
    f.invoke([target, { headers }]);
    f.response.resolve(new ResponseFixture());
    f.digest.resolve(hashBytes.buffer);
    await Promise.all([f.response.promise, f.digest.promise]);
    expect(f.result()).toEqual(observed(carrier as string));
  });

  it.each([
    [target, { ...init, method: 'POST' }, 'candidate-mismatch'],
    [target.replace(route, '/old/../backend-api/conversations'), init, 'candidate-mismatch'],
    [target + '#private', init, 'candidate-mismatch'],
    [route, init, 'grammar-invalid'],
    [target + '&order=extra', init, 'grammar-invalid'],
    [target + '&private=extra', init, 'grammar-invalid'],
    [target.replace('PRIVATE_ORDER', 'PRIVATE+ORDER'), init, 'grammar-invalid'],
    [target.replace('limit=20', 'limit=+20'), init, 'grammar-invalid'],
    [target.replace('limit=20', 'limit=%32%30'), init, 'grammar-invalid'],
    [target.replace('&is_archived=false', ''), init, 'grammar-invalid'],
    [target.replace('is_starred=false', 'is_starred=False'), init, 'grammar-invalid'],
    [target.replace('PRIVATE_ORDER', 'x'.repeat(4100)), init, 'grammar-invalid'],
  ])(
    'fails closed on the first admitted route, without skipping invalid method or grammar (%#)',
    (url, candidateInit, code) => {
      const f = sandbox();
      f.arm();
      f.invoke(['https://example.invalid' + target, init]);
      f.invoke(['/backend-api/conversations/private', init]);
      f.invoke([{ toString: accessor }, init]);
      expect(f.result()).toEqual({ kind: 'ready' });
      f.invoke([url, candidateInit]);
      f.invoke([target, init]);
      expect(f.result()).toEqual(stopped(code as string));
      expect(f.original).toHaveBeenCalledTimes(5);
      expect(f.digestFn).not.toHaveBeenCalled();
    }
  );

  it('claims before reflection, even when an ordinary-appearing Proxy invokes the wrapper again', async () => {
    const f = sandbox();
    f.arm();
    const trap = vi.fn((raw: object, key: PropertyKey) => {
      if (key === 'headers') f.invoke([target, { headers: { [name]: 'WRONG_INVOCATION' } }]);
      return Reflect.getOwnPropertyDescriptor(raw, key);
    });
    const apparent = new Proxy(init, { getOwnPropertyDescriptor: trap });
    f.invoke([target, apparent]);
    expect(trap).toHaveBeenCalled();
    expect(f.original).toHaveBeenCalledTimes(2);
    expect(f.digestFn).toHaveBeenCalledOnce();
    expect(new TextDecoder().decode(f.digestFn.mock.calls[0][1])).not.toContain('WRONG_INVOCATION');
    f.response.resolve(new ResponseFixture());
    f.digest.resolve(hashBytes.buffer);
    await Promise.all([f.response.promise, f.digest.promise]);
    expect(f.result()).toEqual(observed('init-record'));
  });

  it('preserves the identical async rejection and sync throw, through forwarding wrappers', async () => {
    const err = new Error('PRIVATE_REASON');
    for (const synchronous of [false, true]) {
      const f = sandbox();
      if (synchronous)
        f.original.mockImplementation(() => {
          throw err;
        });
      f.arm();
      const inner = f.page.fetch;
      const outer = vi.fn(function (this: unknown, ...args: unknown[]) {
        return Reflect.apply(inner, this, args);
      });
      f.page.fetch = outer;
      if (synchronous) {
        let caught: unknown;
        try {
          f.invoke([target, init]);
        } catch (reason) {
          caught = reason;
        }
        expect(caught).toBe(err);
      } else {
        expect(f.invoke([target, init])).toBe(f.response.promise);
        f.response.reject(err);
        await expect(f.response.promise).rejects.toBe(err);
      }
      expect(f.result()).toEqual(stopped('fetch-rejected'));
      expect(f.wire()).not.toContain('PRIVATE');
      expect(f.original).toHaveBeenCalledExactlyOnceWith(target, init);
      expect(f.page.fetch).toBe(outer);
    }
  });

  it.each([
    [{ redirected: true }, 'response-redirected'],
    [{ url: exact.replace('offset=004', 'offset=0') }, 'response-url-mismatch'],
    [{ status: 201 }, 'response-non-200'],
    [{ headers: new Headers() }, 'response-non-json'],
    [
      { headers: new Headers({ 'content-type': 'application/json, text/html' }) },
      'response-non-json',
    ],
    [{ headers: new Headers({ 'content-type': 'text/html' }) }, 'response-non-json'],
    [
      { headers: new Headers({ 'content-type': 'application/json;' + 'x'.repeat(256) }) },
      'response-non-json',
    ],
  ] as const)(
    'does not resurrect a failed response when the digest is late (%#)',
    async (options, code) => {
      const f = sandbox();
      f.arm();
      f.invoke([target, init]);
      f.response.resolve(new ResponseFixture(options));
      await f.response.promise;
      expect(f.result()).toEqual(stopped(code));
      f.digest.resolve(hashBytes.buffer);
      await f.digest.promise;
      expect(f.result()).toEqual(stopped(code));
      expect(f.wire()).not.toContain('ab'.repeat(32));
    }
  );

  it.each([
    new ArrayBuffer(31),
    new ArrayBuffer(33),
    new SharedArrayBuffer(32),
    { byteLength: 32 },
    32,
    undefined,
  ])('fails closed on invalid or rejected hash output (%#)', async raw => {
    const f = sandbox();
    f.arm();
    f.invoke([target, init]);
    if (raw === undefined) f.digest.reject('PRIVATE_HASH_ERROR');
    else f.digest.resolve(raw as ArrayBuffer);
    await f.digest.promise.catch(() => {});
    expect(f.result()).toEqual(stopped('hash-unavailable'));
    f.response.resolve(new ResponseFixture());
    await f.response.promise;
    expect(f.result()).toEqual(stopped('hash-unavailable'));
    expect(f.wire()).not.toContain('PRIVATE');
  });

  it('uses captured realm operations even after later replacements and poison prototypes', async () => {
    const f = sandbox();
    f.arm();
    const throwLater = () => {
      throw 'PRIVATE_PATCH';
    };
    Object.assign(f.page, {
      Object: { getOwnPropertyDescriptor: throwLater },
      Reflect: { apply: throwLater },
      RegExp: undefined,
      Date: { now: throwLater },
      URL: throwLater,
      JSON: { stringify: throwLater },
      Promise: { prototype: { then: throwLater } },
      TextEncoder: throwLater,
      Uint8Array: throwLater,
      setTimeout: throwLater,
      clearTimeout: throwLater,
    });
    f.page.crypto.subtle.digest = vi.fn(throwLater);
    const hash = f.digestFn;
    expect(f.invoke([target, init])).toBe(f.response.promise);
    f.response.resolve(new ResponseFixture());
    f.digest.resolve(hashBytes.buffer);
    await Promise.all([f.response.promise, f.digest.promise]);
    expect(f.result()).toEqual(observed('init-record'));
    expect(hash).toHaveBeenCalledOnce();
    expect(f.page.crypto.subtle.digest).not.toHaveBeenCalled();
  });

  it.each(['ready', 'pending', 'hash-first', 'response-first', 'bypassed'])(
    'does not restart the common-start deadline at %s',
    async state => {
      const f = sandbox();
      f.arm();
      expect(f.page.setTimeout).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 16_000);
      const retained = f.page.fetch;
      f.page.location.href = root;
      f.time(20_999);
      if (state === 'bypassed') f.page.fetch = vi.fn(() => f.response.promise);
      if (state !== 'ready') f.invoke([target, init]);
      if (state === 'hash-first') {
        f.digest.resolve(hashBytes.buffer);
        await f.digest.promise;
      }
      if (state === 'response-first') {
        f.response.resolve(new ResponseFixture());
        await f.response.promise;
      }
      f.time(21_000);
      f.page.setTimeout.mock.calls[0][0]();
      f.digest.resolve(hashBytes.buffer);
      f.response.resolve(new ResponseFixture());
      await Promise.all([f.response.promise, f.digest.promise]);
      expect(f.result()).toEqual(stopped('page-timeout'));
      expect(f.page.setTimeout).toHaveBeenCalledOnce();
      const later = new Proxy(init, { getOwnPropertyDescriptor: accessor });
      expect(Reflect.apply(retained, null, [target, later])).toBe(f.response.promise);
      expect(accessor).not.toHaveBeenCalled();
    }
  );

  it('re-arms only remaining time if a native timer fires early, and stops on navigation', () => {
    const f = sandbox();
    f.arm();
    f.time(18_000);
    f.page.setTimeout.mock.calls[0][0]();
    expect(f.page.setTimeout).toHaveBeenNthCalledWith(2, expect.any(Function), 3_000);
    f.page.location.href = root + 'c/PRIVATE';
    expect(f.result()).toEqual({ kind: 'route-mismatch' });
    f.page.location.href = root;
    expect(f.result()).toEqual(stopped('navigation-changed'));
  });

  it('captures the operations themselves, not later JSON, encoder, tuple iterator or promise methods', async () => {
    const f = sandbox();
    // Keep test doubles from spreading arguments through the intentionally poisoned iterator.
    f.page.fetch = (() => f.response.promise) as typeof f.page.fetch;
    f.page.crypto.subtle.digest = (() => f.digest.promise) as typeof f.page.crypto.subtle.digest;
    f.arm();
    const headers = [[name, value]];
    const unexpected = () => {
      throw new Error('PRIVATE_PATCH');
    };
    const props = [
      [JSON, 'stringify'],
      [TextEncoder.prototype, 'encode'],
      [Promise.prototype, 'then'],
      [Array, 'isArray'],
      [Array.prototype, Symbol.iterator],
    ] as const;
    const snapshots = props.map(([object, key]) => ({
      object,
      key,
      descriptor: Object.getOwnPropertyDescriptor(object, key)!,
    }));
    let returned: unknown;
    try {
      for (let i = 0; i < snapshots.length; i++) {
        const { object, key, descriptor } = snapshots[i];
        Object.defineProperty(object, key, { ...descriptor, value: unexpected });
      }
      returned = f.invoke([target, { headers }]);
    } finally {
      // The intentionally poisoned iterator must not be used even during restoration.
      for (let i = 0; i < snapshots.length; i++) {
        const { object, key, descriptor } = snapshots[i];
        Object.defineProperty(object, key, descriptor);
      }
    }
    expect(returned).toBe(f.response.promise);
    f.digest.resolve(hashBytes.buffer);
    f.response.resolve(new ResponseFixture());
    await Promise.all([f.response.promise, f.digest.promise]);
    expect(f.result()).toEqual(observed('init-tuples'));
  });

  it('restores an inherited original without replacing outer wrappers, and never probes an own fetch accessor', async () => {
    const f = sandbox();
    Reflect.deleteProperty(f.page, 'fetch');
    Object.setPrototypeOf(f.page, { fetch: f.original });
    expect(f.arm()).toEqual({ kind: 'ready' });
    expect(f.arm()).toEqual({ kind: 'error' });
    f.invoke([target, init]);
    f.digest.resolve(hashBytes.buffer);
    f.response.resolve(new ResponseFixture());
    await Promise.all([f.response.promise, f.digest.promise]);
    expect(Object.hasOwn(f.page, 'fetch')).toBe(false);
    expect(f.page.fetch).toBe(f.original);
    const locked = sandbox();
    Object.defineProperty(locked.page, 'fetch', { get: accessor });
    expect(locked.arm()).toEqual({ kind: 'error' });
    expect(locked.result()).toEqual({ kind: 'not-armed' });
    expect(accessor).not.toHaveBeenCalled();
  });

  it('does not settle observed after an inaccessible response, digest hook, or deadline outside the run', async () => {
    const f = sandbox();
    f.arm();
    f.invoke([target, init]);
    f.digest.resolve(hashBytes.buffer);
    f.response.resolve({
      get redirected() {
        throw 'PRIVATE_RESPONSE';
      },
    });
    await Promise.all([f.response.promise, f.digest.promise]);
    expect(f.result()).toEqual(stopped('hook-unavailable'));
    const hash = sandbox();
    hash.digestFn.mockReturnValueOnce({ then: accessor } as unknown as Promise<ArrayBuffer>);
    hash.arm();
    hash.invoke([target, init]);
    expect(hash.result()).toEqual(stopped('hash-unavailable'));
    expect(accessor).not.toHaveBeenCalled();
    const future = sandbox(marker.replace('.21000', '.25001'));
    expect(future.arm()).toEqual({ kind: 'error' });
    expect(future.result()).toEqual({ kind: 'not-armed' });
    expect(future.page.fetch).toBe(future.original);
    expect(future.page.setTimeout).not.toHaveBeenCalled();
  });

  it('does not arm after a late birth, in a frame, or from malformed/foreign markers', () => {
    const expired = sandbox();
    expired.time(21_000);
    expect(expired.arm()).toEqual({ kind: 'error' });
    expect(expired.result()).toEqual(stopped('page-timeout'));
    expect(expired.page.fetch).toBe(expired.original);
    for (const href of [
      root,
      marker + 'x',
      marker + '\n',
      marker.replace('21000', '021000'),
      marker.replace(nonce, nonce + 'n'),
      marker.replace(nonce, nonce.slice(0, 15)),
      marker.replace('21000', '10000000000000'),
      root + '#liska-chatgpt-interactive-header-names-v2=' + nonce,
    ]) {
      const f = sandbox(href);
      expect(f.arm()).toEqual({ kind: 'inert' });
      expect(f.page.fetch).toBe(f.original);
    }
    const frame = sandbox();
    frame.page.top = {};
    expect(frame.arm()).toEqual({ kind: 'inert' });
  });

  it('keeps an unsupported promise unchanged, does not assimilate thenables, and fails closed on unavailable hooks', async () => {
    const f = sandbox();
    const opaque = { then: accessor };
    f.original.mockReturnValue(opaque);
    f.arm();
    expect(f.invoke([target, init])).toBe(opaque);
    expect(accessor).not.toHaveBeenCalled();
    expect(f.result()).toEqual(stopped('hook-unavailable'));
    const hashless = sandbox();
    Object.assign(hashless.page, { crypto: undefined });
    hashless.arm();
    expect(hashless.invoke([target, init])).toBe(hashless.response.promise);
    expect(hashless.result()).toEqual(stopped('hash-unavailable'));
    const synchronousHash = sandbox();
    synchronousHash.digestFn.mockImplementation(() => {
      throw 'PRIVATE';
    });
    synchronousHash.arm();
    expect(synchronousHash.invoke([target, init])).toBe(synchronousHash.response.promise);
    expect(synchronousHash.result()).toEqual(stopped('hash-unavailable'));
    const failedTimer = sandbox();
    failedTimer.page.setTimeout.mockImplementation(() => {
      throw 'PRIVATE';
    });
    expect(failedTimer.arm()).toEqual({ kind: 'error' });
    expect(failedTimer.result()).toEqual({ kind: 'not-armed' });
    expect(failedTimer.page.fetch).toBe(failedTimer.original);
  });
});
