// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { compileChatGptScopeSchemaPrologue } from '../../scripts/build-chatgpt-scope-schema-prologue.mjs';
import {
  readHeaderNamesBirth,
  readHeaderNamesPageWire,
} from '../../src/background/chatgpt-interactive-header-names-probe';
import {
  HEADER_NAMES_MARKER,
  parseHeaderNamesWire,
} from '../../src/lib/chatgpt-interactive-header-names-evidence';

const nonce = '12345678-1234-1234-1234-123456789abc';
const root = 'https://chatgpt.com/';
const marker = root + HEADER_NAMES_MARKER + nonce;
const oldHeaderNames = root + '#liska-chatgpt-interactive-header-names=' + nonce;
const oldScope = root + '#liska-chatgpt-scope-schema=' + nonce;
const oldGrammar = root + '#liska-chatgpt-request-grammar=' + nonce;
const birthPrefix = 'liska-chatgpt-interactive-header-names-birth/2:';
const birthSource = readFileSync(
  resolve(import.meta.dirname, '../../src/content/capture/chatgpt-scope-schema-birth.iife.ts'),
  'utf8'
);
const url =
  root +
  'backend-api/conversations?exclude_conversation_origin=MARKED_TEST&order=updated&offset=41&limit=20&expand=false&hide_snorlax=false&is_starred=false&is_archived=false';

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
    return new Headers({ 'content-type': 'application/json', 'x-canary': 'PRIVATE_TEST' });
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
    performance,
    RegExp,
    URL,
    Request,
    Response: ResponseFixture,
    Headers,
    JSON,
    Promise,
    fetch,
    setTimeout: vi.fn(() => 1),
    clearTimeout: vi.fn(),
  };
  window.top = window;
  return { window, fetch, promise };
}

const headerSlot = '__liskaChatGptInteractiveHeaderNames_' + nonce;
const grammarSlot = '__liskaChatGptRequestGrammar_' + nonce;
const scopeSlot = '__liskaChatGptScopeSchema_' + nonce;

describe('compiled classic interactive header names branch', () => {
  it('checks the actual serialized readers against malformed or inaccessible primitive data', () => {
    const descriptor = { configurable: false, enumerable: false, writable: false };
    for (const [latch, output] of [
      [undefined, null],
      [{ ...descriptor, value: 'a'.repeat(201) }, null],
      [{ ...descriptor, value: {} }, null],
      [{ ...descriptor, configurable: true, value: 'marker' }, null],
      [{ ...descriptor, enumerable: true, value: 'marker' }, null],
      [{ ...descriptor, writable: true, value: 'marker' }, null],
      [{ ...descriptor, value: birthPrefix + 'marker:' + nonce }, birthPrefix + 'marker:' + nonce],
    ] as const) {
      const own = vi.spyOn(Object, 'getOwnPropertyDescriptor').mockReturnValueOnce(latch);
      const result = readHeaderNamesBirth();
      own.mockRestore();
      expect(result).toBe(output);
    }
    const prefix = 'liska-chatgpt-interactive-header-names-wire/2:';
    for (const [href, slot, expected] of [
      [root + 'c/private', undefined, 'route-mismatch'],
      [oldHeaderNames, undefined, 'route-mismatch'],
      [root, undefined, 'missing'],
      [marker, { ...descriptor, value: () => prefix + nonce + ':ready' }, nonce + ':ready'],
      [marker, { ...descriptor, value: () => 'a'.repeat(8_513) }, 'invalid'],
      [marker, { ...descriptor, value: () => ({ secret: 'PRIVATE' }) }, 'invalid'],
      [
        marker,
        {
          ...descriptor,
          value: () => {
            throw 'PRIVATE';
          },
        },
        'invalid',
      ],
      [marker, { ...descriptor, configurable: true, value: () => 'ready' }, 'invalid'],
      [marker, { ...descriptor, value: {} }, 'invalid'],
    ] as const) {
      const fake = { location: { href } };
      if (slot) Object.defineProperty(fake, headerSlot, slot);
      vi.stubGlobal('window', fake);
      try {
        expect(readHeaderNamesPageWire(nonce)).toBe(prefix + expected);
      } finally {
        vi.unstubAllGlobals();
      }
    }
  });

  it('sets only the matching classic MAIN observer and preserves the pre-existing normal/marker branches', async () => {
    const compiled = await compileChatGptScopeSchemaPrologue();
    const code = compiled + '\nlegacy();\n})();\n';
    const legacy = vi.fn();
    for (const [href, expectedSlot] of [
      [marker, headerSlot],
      [oldScope, scopeSlot],
      [oldGrammar, grammarSlot],
      [oldHeaderNames, undefined],
      [root, undefined],
      [marker.replace('/#', '/c/private#'), undefined],
      [marker + '&extra', undefined],
    ] as const) {
      const fixture = page(href);
      runInNewContext(code, { window: fixture.window, legacy });
      const active = [headerSlot, grammarSlot, scopeSlot].filter(slot =>
        Object.getOwnPropertyDescriptor(fixture.window, slot)
      );
      expect(active).toEqual(expectedSlot ? [expectedSlot] : []);
      expect(fixture.window.setTimeout).toHaveBeenCalledTimes(expectedSlot ? 1 : 0);
      expect(fixture.fetch).not.toHaveBeenCalled();
    }
    expect(legacy).toHaveBeenCalledTimes(4);

    const fixture = page(marker);
    runInNewContext(code, { window: fixture.window, legacy });
    const outer: unknown = runInNewContext(
      `for (let i = 0; i < 2; i++) {
        const inner = window.fetch;
        window.fetch = function (...args) { return Reflect.apply(inner, this, args); };
      }
      window.fetch;`,
      { window: fixture.window }
    );
    const pinned = (selected = nonce): unknown =>
      runInNewContext('(' + readHeaderNamesPageWire.toString() + ')(nonce)', {
        window: fixture.window,
        nonce: selected,
      });
    expect(parseHeaderNamesWire(pinned(), nonce)).toEqual({ kind: 'ready' });
    fixture.window.location.href = root;
    expect(Reflect.apply(fixture.window.fetch, fixture.window, [url])).toBe(fixture.promise);
    expect(parseHeaderNamesWire(pinned(), nonce)).toEqual({ kind: 'pending' });
    await fixture.promise;
    expect(parseHeaderNamesWire(pinned(), nonce)).toMatchObject({
      kind: 'terminal',
      terminal: { status: 'observed', headerNames: ['content-type', 'x-canary'] },
    });
    expect(pinned()).not.toMatch(/PRIVATE|MARKED_TEST|offset|https:/);
    expect(fixture.fetch).toHaveBeenCalledExactlyOnceWith(url);
    expect(fixture.window.fetch).toBe(outer);
    fixture.window.location.href = root + 'c/replacement';
    expect(parseHeaderNamesWire(pinned(), nonce)).toEqual({ kind: 'route-mismatch' });
  });

  it('latches the action-specific ISOLATED birth before MAIN and cannot be granted by a later URL change', () => {
    for (const href of [marker, root, oldScope, oldGrammar, oldHeaderNames, marker + '&extra']) {
      const window = { location: { href }, top: undefined as unknown };
      window.top = window;
      const isolated = { window };
      const read = '(' + readHeaderNamesBirth.toString() + ')()';
      const run = birthSource + '\nwindow.location.href = next;\n' + birthSource + '\n' + read;
      expect(runInNewContext(run, { ...isolated, next: href === marker ? root : marker })).toBe(
        birthPrefix + (href === marker ? 'marker:' + nonce : 'other')
      );
    }
    expect(
      runInNewContext(birthSource + '\n(' + readHeaderNamesBirth.toString() + ')()', {
        window: { top: {}, location: { href: marker } },
      })
    ).toBeNull();
  });
});
