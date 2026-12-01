// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { startChatGptRequestGrammarProbe } from '../../src/content/capture/chatgpt-request-grammar-observer';
import { parseChatGptRequestGrammarWire } from '../../src/lib/chatgpt-request-grammar-contract';

const nonce = '12345678-1234-1234-1234-123456789abc';
const marker = `https://chatgpt.com/#liska-chatgpt-request-grammar=${nonce}`;
const root = 'https://chatgpt.com/';
const slot = `__liskaChatGptRequestGrammar_${nonce}`;
const ordinary = '/backend-api/conversations';

function sandbox(fetch = vi.fn(() => Promise.resolve(new Response())), href = marker) {
  const page = {
    Object,
    Reflect,
    String,
    URL,
    Request,
    RegExp,
    fetch,
    location: { href },
    top: undefined as unknown,
    setTimeout: vi.fn((_callback: () => void, _delay: number) => 42),
    clearTimeout: vi.fn(),
  };
  page.top = page;
  const arm = () => startChatGptRequestGrammarProbe(page as unknown as Window & typeof globalThis);
  const wire = () => (Object.getOwnPropertyDescriptor(page, slot)?.value as () => string)();
  const result = () => parseChatGptRequestGrammarWire(wire(), nonce);
  const invoke = (args: unknown[], receiver: unknown = page) =>
    Reflect.apply(page.fetch, receiver, args);
  const expire = () => page.setTimeout.mock.calls[0][0]();
  return { page, arm, wire, result, invoke, expire };
}

describe('ChatGPT fetch-only request grammar', () => {
  it('rejects malformed marker nonces and fails closed when the hook slot cannot be created', () => {
    const malformed = sandbox(undefined, marker.replace(nonce, `${nonce.slice(0, -1)}A`));
    expect(malformed.arm()).toEqual({ kind: 'inert' });
    expect(malformed.page.setTimeout).not.toHaveBeenCalled();

    const locked = sandbox();
    Object.preventExtensions(locked.page);
    expect(locked.arm()).toEqual({ kind: 'error', code: 'hook-state-failed' });
    expect(Object.getOwnPropertyDescriptor(locked.page, slot)).toBeUndefined();
  });

  it('forwards the exact receiver, all arguments, and opaque return value; never checks then or response', () => {
    const read = vi.fn(() => {
      throw new Error('PRIVATE_RESULT');
    });
    const pending = new Proxy(Promise.resolve(), { get: read });
    const calls: unknown[][] = [];
    const contexts: unknown[] = [];
    const original = function (this: unknown, ...args: unknown[]) {
      calls.push(args);
      contexts.push(this);
      return pending;
    };
    const probe = sandbox(original as never);
    const method = vi.fn(() => 'SECRET_METHOD');
    const init = Object.defineProperties(
      {},
      {
        method: { get: method },
        headers: { get: read },
        body: { get: read },
        credentials: { get: read },
      }
    );
    const receiver = { tag: 'receiver' };
    expect(probe.arm()).toEqual({ kind: 'ready' });
    expect(probe.result()).toEqual({ kind: 'ready' });
    expect(probe.page.setTimeout).toHaveBeenCalledWith(expect.any(Function), 20_000);
    const args = [ordinary, init, 'EXTRA_POSITIONAL'];
    expect(Object.is(probe.invoke(args, receiver), pending)).toBe(true);
    expect(calls).toEqual([args]);
    expect(contexts).toEqual([receiver]);
    expect(method).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    expect(probe.result()).toMatchObject({
      kind: 'terminal',
      terminal: { status: 'observed', candidate: { method: 'unavailable' } },
    });
    expect(probe.page.fetch).toBe(original);
    expect(probe.page.clearTimeout).toHaveBeenCalledWith(42);
  });

  it('reports a synchronous original throw without counting it, and rethrows the identical value', () => {
    const sentinel = { secret: 'PRIVATE_ERROR' };
    const original = vi.fn(() => {
      throw sentinel;
    });
    const probe = sandbox(original);
    probe.arm();
    let thrown: unknown;
    try {
      probe.invoke([ordinary]);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBe(sentinel);
    expect(original).toHaveBeenCalledExactlyOnceWith(ordinary);
    expect(probe.result()).toEqual({
      kind: 'terminal',
      terminal: { status: 'stopped', code: 'fetch-threw' },
    });
    expect(probe.wire()).not.toContain('PRIVATE_ERROR');
    expect(probe.page.fetch).toBe(original);
  });

  it('claims the first candidate, independently of method, known query ordering, or family projection', () => {
    const probe = sandbox();
    probe.arm();
    for (const unrelated of [
      '/renamed/list',
      'https://example.invalid/backend-api/conversations',
      '/backend-api/%63onversations',
      '/backend-api/conversations/',
      '/backend-api/conversations#',
      'https://@chatgpt.com/backend-api/conversations',
      'https://PRIVATE:SECRET@chatgpt.com/backend-api/conversations',
      'blob:https://chatgpt.com/backend-api/conversations',
    ])
      probe.invoke([unrelated]);
    expect(probe.result()).toEqual({ kind: 'ready' });
    probe.page.location.href = root;
    const request = new Request(
      `${root}backend-api/gizmos/PRIVATE_SEGMENT/conversations?order=PRIVATE_VALUE&%6cimit=PRIVATE_UNKNOWN+%ff&limit=002&expand&limit=false&limit=&limit=x+y&limit=2`,
      { method: 'POST' }
    );
    probe.invoke([request]);
    const first = probe.wire();
    probe.invoke([ordinary, { method: 'GET' }]);
    expect(probe.wire()).toBe(first);
    expect(first).not.toMatch(/PRIVATE|%6cimit|POST|002|false|x\+y/);
    expect(probe.result()).toEqual({
      kind: 'terminal',
      terminal: {
        status: 'observed',
        candidate: {
          route: 'gizmo-candidate',
          method: 'other',
          unknownNamePresent: true,
          duplicateKnownName: true,
          ambiguousRawEncoding: true,
          knownQuery: [
            { name: 'expand', occurrences: 'one', valueClasses: ['empty'] },
            {
              name: 'limit',
              occurrences: 'multiple',
              valueClasses: ['boolean-token', 'empty', 'other', 'unsigned-decimal'],
            },
            { name: 'order', occurrences: 'one', valueClasses: ['other'] },
          ],
        },
      },
    });
  });

  it.each([
    [ordinary, 'ordinary-candidate'],
    [`https://chatgpt.com${ordinary}`, 'ordinary-candidate'],
    [`//chatgpt.com${ordinary}`, 'ordinary-candidate'],
    ['backend-api/conversations', 'ordinary-candidate'],
    ['/a/b/c/d/e/f/g/conversations', 'masked-conversations-candidate'],
    ['/a/../backend-api/conversations', 'masked-conversations-candidate'],
    ['/backend-api/gizmos//conversations', 'masked-conversations-candidate'],
    ['/archive/PRIVATE_ROUTE/conversations', 'masked-conversations-candidate'],
  ])('maps a bounded raw path to its fixed label %#', (target, route) => {
    const probe = sandbox();
    probe.arm();
    probe.invoke([target, { method: 'gEt' }]);
    expect(probe.result()).toMatchObject({
      kind: 'terminal',
      terminal: { status: 'observed', candidate: { route, method: 'GET' } },
    });
    expect(probe.wire()).not.toMatch(/PRIVATE_ROUTE|\/backend-api/);
  });

  it('only flags encoded names and allowlisted values; unknown value spans are never projected', () => {
    const probe = sandbox();
    probe.arm();
    probe.invoke([new URL(`${ordinary}?unknown=PRIVATE+%ff&limit=1`, root)]);
    expect(probe.result()).toMatchObject({
      kind: 'terminal',
      terminal: { candidate: { unknownNamePresent: true, ambiguousRawEncoding: false } },
    });
    expect(probe.wire()).not.toMatch(/PRIVATE|unknown|%ff/);
  });

  it('marks invalid method tokens unavailable and never consults an inherited method', () => {
    const invalid = sandbox();
    invalid.arm();
    invalid.invoke([ordinary, { method: 'GET with credentials' }]);
    expect(invalid.result()).toMatchObject({
      kind: 'terminal',
      terminal: { status: 'observed', candidate: { method: 'unavailable' } },
    });

    const inherited = sandbox();
    inherited.arm();
    const previous = Object.getOwnPropertyDescriptor(Object.prototype, 'method');
    try {
      Object.defineProperty(Object.prototype, 'method', {
        value: 'POST',
        configurable: true,
      });
      inherited.invoke([ordinary, {}]);
    } finally {
      if (previous) Object.defineProperty(Object.prototype, 'method', previous);
      else delete (Object.prototype as { method?: unknown }).method;
    }
    expect(inherited.result()).toMatchObject({
      kind: 'terminal',
      terminal: { status: 'observed', candidate: { method: 'unavailable' } },
    });
  });

  it('reports route changes and a throwing location getter without observing the request', () => {
    const changed = sandbox();
    changed.arm();
    changed.page.location.href = `${root}c/PRIVATE_NAVIGATION`;
    changed.invoke([ordinary]);
    changed.page.location.href = root;
    expect(changed.result()).toEqual({
      kind: 'terminal',
      terminal: { status: 'stopped', code: 'navigation-changed' },
    });

    const throwing = sandbox();
    throwing.arm();
    Object.defineProperty(throwing.page.location, 'href', {
      configurable: true,
      get() {
        throw new Error('PRIVATE_LOCATION');
      },
    });
    expect(throwing.result()).toEqual({ kind: 'route-mismatch' });
    expect(throwing.wire()).toBe('liska-chatgpt-request-grammar-wire/1:route-mismatch');
  });

  it('removes only its own wrapper when fetch was inherited', () => {
    const probe = sandbox();
    const original = probe.page.fetch;
    delete probe.page.fetch;
    Object.setPrototypeOf(probe.page, { fetch: original });
    expect(Object.hasOwn(probe.page, 'fetch')).toBe(false);
    expect(probe.arm()).toEqual({ kind: 'ready' });
    probe.invoke([ordinary]);
    expect(Object.hasOwn(probe.page, 'fetch')).toBe(false);
    expect(probe.page.fetch).toBe(original);
    expect(probe.result()).toMatchObject({
      kind: 'terminal',
      terminal: { status: 'observed' },
    });
  });

  it.each([
    [`${ordinary}?sentinel=${'s'.repeat(4096)}`, 'url-limit'],
    ['/a/b/c/d/e/f/g/h/conversations?limit=10', 'path-limit'],
    [`${ordinary}?${Array.from({ length: 17 }, () => 'limit=1').join('&')}`, 'query-limit'],
    [`${ordinary}?limit=1&&expand=false`, 'query-malformed'],
    [`${ordinary}?=PRIVATE&limit=1`, 'query-malformed'],
    [`${ordinary}?limit=1&`, 'query-malformed'],
    ['https:\\chatgpt.com\\backend-api\\conversations', 'input-unsupported'],
  ])('stops atomically at a cap or unsupported shape %#', (target, code) => {
    const probe = sandbox();
    probe.arm();
    probe.invoke([target]);
    expect(probe.result()).toEqual({ kind: 'terminal', terminal: { status: 'stopped', code } });
    expect(probe.wire()).not.toMatch(/PRIVATE|sentinel|limit\/one/);
  });

  it('skips prototype/accessor traps and fails closed on a proxied input without coercion', () => {
    const get = vi.fn(() => {
      throw new Error('PRIVATE_TRAP');
    });
    const probe = sandbox();
    probe.arm();
    probe.invoke([new Proxy({}, { get })]);
    expect(probe.result()).toEqual({
      kind: 'terminal',
      terminal: { status: 'stopped', code: 'input-unsupported' },
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('does not allow reentrant method reflection to claim a second candidate', () => {
    const original = vi.fn(() => Promise.resolve(new Response()));
    const probe = sandbox(original);
    probe.arm();
    const init = new Proxy(
      {},
      {
        getOwnPropertyDescriptor() {
          probe.invoke([ordinary]);
          throw new Error('PRIVATE_TRAP');
        },
      }
    );
    const route = '/another-family/conversations';
    probe.invoke([route, init]);
    expect(original.mock.calls).toEqual([[ordinary], [route, init]]);
    expect(probe.result()).toMatchObject({
      kind: 'terminal',
      terminal: { candidate: { route: 'masked-conversations-candidate', method: 'unavailable' } },
    });
    expect(probe.wire()).not.toContain('PRIVATE_TRAP');
  });

  it('reports a 20-second page deadline and never overwrites a later page fetch property', () => {
    const probe = sandbox();
    probe.arm();
    const later = vi.fn();
    probe.page.fetch = later;
    probe.expire();
    expect(probe.page.fetch).toBe(later);
    expect(probe.result()).toEqual({
      kind: 'terminal',
      terminal: { status: 'stopped', code: 'page-timeout' },
    });
  });

  it('records unavailable installation without asserting ready, and does nothing outside the root marker', () => {
    const notArmed = sandbox();
    const before = notArmed.page.fetch;
    notArmed.page.setTimeout.mockImplementationOnce(() => {
      throw new Error('PRIVATE_TIMER');
    });
    expect(notArmed.arm()).toMatchObject({ kind: 'error' });
    expect(notArmed.result()).toEqual({ kind: 'not-armed' });
    expect(notArmed.page.fetch).toBe(before);
    const inert = sandbox(undefined, marker.replace('/#', '/c/PRIVATE#'));
    expect(inert.arm()).toEqual({ kind: 'inert' });
    expect(inert.page.setTimeout).not.toHaveBeenCalled();
    expect(Object.getOwnPropertyDescriptor(inert.page, slot)).toBeUndefined();
  });
});
