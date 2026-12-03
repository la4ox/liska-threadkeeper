// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { compileChatGptScopeSchemaPrologue } from '../../scripts/build-chatgpt-scope-schema-prologue.mjs';
import {
  readRequestScopeBirth,
  readRequestScopePageWire,
} from '../../src/background/chatgpt-interactive-request-scope-probe';
import {
  REQUEST_SCOPE_BIRTH,
  REQUEST_SCOPE_MARKER,
  REQUEST_SCOPE_WIRE,
  parseRequestScopeWire,
} from '../../src/lib/chatgpt-interactive-request-scope-wire';

const root = 'https://chatgpt.com/';
const nonce = 'n'.repeat(128);
const token = nonce + '.1730000020000';
const marker = root + REQUEST_SCOPE_MARKER + token;
const slot = '__liskaChatGptInteractiveRequestScope_' + nonce;
const oldHeader = root + '#liska-chatgpt-interactive-header-names-v2=' + nonce;
const oldGrammar = root + '#liska-chatgpt-request-grammar=' + nonce;
const oldScope = root + '#liska-chatgpt-scope-schema=' + nonce;
const birthSource = readFileSync(
  resolve(import.meta.dirname, '../../src/content/capture/chatgpt-scope-schema-birth.iife.ts'),
  'utf8'
);
const safeDescriptor = { writable: false, enumerable: false, configurable: false };
const serializedBirth = '(' + readRequestScopeBirth.toString() + ')()';
const serializedReader = '(' + readRequestScopePageWire.toString() + ')(token)';
const url =
  root +
  'backend-api/conversations?exclude_conversation_origin=PRIVATE_TEST&order=updated&offset=41&limit=20&expand=false&hide_snorlax=false&is_starred=false&is_archived=false';

class ResponseFixture {
  get redirected() {
    return false;
  }
  get status() {
    return 200;
  }
  get url() {
    return url;
  }
  get headers() {
    return new Headers({ 'content-type': 'application/json', 'X-Unread': 'PRIVATE_TEST' });
  }
}

function page(href: string) {
  const promise = Promise.resolve(new ResponseFixture());
  const fetch = vi.fn(() => promise);
  const window = {
    location: { href },
    top: undefined as unknown,
    Object,
    Reflect,
    String,
    Array,
    Symbol,
    performance,
    RegExp,
    URL,
    Request,
    Response: ResponseFixture,
    Headers,
    JSON,
    Promise,
    Uint8Array,
    ArrayBuffer,
    TextEncoder,
    Date: { now: () => 1_730_000_001_234 },
    crypto,
    fetch,
    setTimeout: vi.fn(() => 1),
    clearTimeout: vi.fn(),
  };
  window.top = window;
  return { window, fetch, promise };
}

describe('compiled request-scope document-start and serialized readers', () => {
  it('latches only canonical action-specific birth and cannot synthesize birth after navigation', () => {
    for (const href of [
      marker,
      root,
      oldHeader,
      oldGrammar,
      oldScope,
      marker + '\n',
      marker + '&x',
      marker.replace(nonce, nonce + 'n'),
      marker.replace('.1', '.01'),
      marker + '0',
    ]) {
      const { window } = page(href);
      const next = href === marker ? root : marker;
      const result = runInNewContext(
        birthSource + '\nwindow.location.href = next;\n' + birthSource + '\n' + serializedBirth,
        { window, next }
      );
      expect(result).toBe(REQUEST_SCOPE_BIRTH + (href === marker ? 'marker:' + token : 'other'));
    }
    expect(
      runInNewContext(birthSource + '\n' + serializedBirth, {
        window: { top: {}, location: { href: marker } },
      })
    ).toBeNull();
    for (const descriptor of [
      undefined,
      { value: {} },
      { ...safeDescriptor, value: 'x'.repeat(201) },
      { ...safeDescriptor, writable: true, value: REQUEST_SCOPE_BIRTH + 'other' },
      { ...safeDescriptor, enumerable: true, value: REQUEST_SCOPE_BIRTH + 'other' },
      { ...safeDescriptor, configurable: true, value: REQUEST_SCOPE_BIRTH + 'other' },
    ]) {
      const context = {};
      if (descriptor)
        Object.defineProperty(context, '__liskaChatGptInteractiveRequestScopeBirth', descriptor);
      expect(runInNewContext(serializedBirth, context)).toBeNull();
      const spy = vi.spyOn(Object, 'getOwnPropertyDescriptor').mockReturnValueOnce(descriptor);
      const actual = readRequestScopeBirth();
      spy.mockRestore();
      expect(actual).toBeNull();
    }
    for (const value of [REQUEST_SCOPE_BIRTH + 'marker:' + token, 'x'.repeat(200)]) {
      const spy = vi
        .spyOn(Object, 'getOwnPropertyDescriptor')
        .mockReturnValueOnce({ ...safeDescriptor, value });
      const actual = readRequestScopeBirth();
      spy.mockRestore();
      expect(actual).toBe(value);
    }
  });

  it('rejects other action/location/slot/wire types; caps the serialized raw string at exactly 320 units', () => {
    for (const [href, descriptor, expected] of [
      [marker, undefined, REQUEST_SCOPE_WIRE + 'missing'],
      [oldHeader, undefined, REQUEST_SCOPE_WIRE + 'route-mismatch'],
      [root + 'c/PRIVATE', undefined, REQUEST_SCOPE_WIRE + 'route-mismatch'],
      [marker.replace('.1', '.2'), undefined, REQUEST_SCOPE_WIRE + 'route-mismatch'],
      [marker, { value: () => 'a'.repeat(320) }, 'a'.repeat(320)],
      [root, { value: () => 'a'.repeat(321) }, REQUEST_SCOPE_WIRE + 'invalid'],
      [marker, { value: () => ({ private: true }) }, REQUEST_SCOPE_WIRE + 'invalid'],
      [
        marker,
        {
          value: () => {
            throw 'PRIVATE';
          },
        },
        REQUEST_SCOPE_WIRE + 'invalid',
      ],
      [marker, { value: 42 }, REQUEST_SCOPE_WIRE + 'invalid'],
      [marker, { configurable: true, value: () => 'wire' }, REQUEST_SCOPE_WIRE + 'invalid'],
      [marker, { writable: true, value: () => 'wire' }, REQUEST_SCOPE_WIRE + 'invalid'],
      [marker, { enumerable: true, value: () => 'wire' }, REQUEST_SCOPE_WIRE + 'invalid'],
    ] as const) {
      const { window } = page(href);
      if (descriptor) Object.defineProperty(window, slot, { ...safeDescriptor, ...descriptor });
      expect(runInNewContext(serializedReader, { window, token })).toBe(expected);
      vi.stubGlobal('window', window);
      try {
        expect(readRequestScopePageWire(token)).toBe(expected);
      } finally {
        vi.unstubAllGlobals();
      }
    }
  });

  it('bundles a synchronous exclusive MAIN branch that joins an ordinary captured Fetch with live hash', async () => {
    const compiled = await compileChatGptScopeSchemaPrologue();
    const code = compiled + '\nlegacy();\n})();\n';
    const legacy = vi.fn();
    for (const href of [root, oldHeader, oldGrammar, oldScope, marker + '&extra', marker]) {
      const { window, fetch } = page(href);
      runInNewContext(code, { window, legacy });
      expect(Object.hasOwn(window, slot)).toBe(href === marker);
      expect(fetch).not.toHaveBeenCalled();
      if (href === marker) {
        expect(Object.keys(window).some(key => key.startsWith('__liska'))).toBe(false);
        expect(window.setTimeout).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 18_766);
        expect(Object.getOwnPropertyNames(window).filter(key => key.startsWith('__liska'))).toEqual(
          [slot]
        );
      }
    }
    expect(legacy).toHaveBeenCalledTimes(2);
    const f = page(marker);
    runInNewContext(code, { window: f.window, legacy });
    const read = () => runInNewContext(serializedReader, { window: f.window, token });
    const value = 'SYNTHETIC_"\\~!';
    expect(parseRequestScopeWire(read(), nonce)).toEqual({ kind: 'ready' });
    f.window.location.href = root;
    const init = { headers: [['ChatGPT-Account-ID', value]] };
    expect(Reflect.apply(f.window.fetch, f.window, [url, init])).toBe(f.promise);
    expect(parseRequestScopeWire(read(), nonce)).toEqual({ kind: 'pending' });
    const digest = createHash('sha256')
      .update(
        JSON.stringify([
          'liska-chatgpt-request-scope/1',
          'https://chatgpt.com',
          'chatgpt-account-id',
          value,
        ])
      )
      .digest('hex');
    await vi.waitFor(() =>
      expect(parseRequestScopeWire(read(), nonce)).toEqual({
        kind: 'terminal',
        terminal: { status: 'observed', carrier: 'init-tuples', digest },
      })
    );
    expect(read()).not.toMatch(/SYNTHETIC|PRIVATE_TEST|chatgpt-account-id|https:/);
    expect(f.fetch).toHaveBeenCalledExactlyOnceWith(url, init);
  });
});
