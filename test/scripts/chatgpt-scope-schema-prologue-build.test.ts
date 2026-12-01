// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import {
  CHATGPT_SCOPE_BIRTH_CLASSIC,
  buildChatGptScopeSchemaPrologue,
} from '../../scripts/build-chatgpt-scope-schema-prologue.mjs';
import {
  readChatGptScopeSchemaBirth,
  readChatGptScopeSchemaPageWire,
} from '../../src/background/chatgpt-scope-schema-probe';
import { parseChatGptScopeSchemaWire } from '../../src/lib/chatgpt-scope-schema-contract';
import {
  readChatGptRequestGrammarBirth,
  readChatGptRequestGrammarPageWire,
} from '../../src/background/chatgpt-request-grammar-probe';
import { parseChatGptRequestGrammarWire } from '../../src/lib/chatgpt-request-grammar-contract';
import sourceManifest from '../../src/manifest.json';

const LOADER = 'assets/chatgpt-document-start.ts-loader-Abc123.js';
const LEGACY_MODULE = './chatgpt-document-start.ts-Abc123.js';
const DOTS = 'dots-schema-document-start.js';
const LEGACY = `legacyStarted(); void import('${LEGACY_MODULE}').catch(() => {});`;
const NONCE = '12345678-1234-1234-1234-123456789abc';
const MARKER = `https://chatgpt.com/#liska-chatgpt-scope-schema=${NONCE}`;
const ROOT = 'https://chatgpt.com/';
const BIRTH = 'liska-chatgpt-scope-schema-birth/1:';
const GRAMMAR = `https://chatgpt.com/#liska-chatgpt-request-grammar=${NONCE}`;
const GRAMMAR_BIRTH = 'liska-chatgpt-request-grammar-birth/1:';
const witnessSource = readFileSync(
  resolve(import.meta.dirname, '../../src/content/capture/chatgpt-scope-schema-birth.iife.ts'),
  'utf8'
);

function buildFixture() {
  const root = mkdtempSync(join(tmpdir(), 'liska-scope-prologue-'));
  mkdirSync(join(root, 'assets'));
  const manifest = structuredClone(sourceManifest);
  const main = manifest.content_scripts.find(
    entry => entry.world === 'MAIN' && entry.matches.includes('https://chatgpt.com/*')
  )!;
  const witness = manifest.content_scripts.find(
    entry => entry.world === 'ISOLATED' && entry.run_at === 'document_start'
  )!;
  main.js = [LOADER, DOTS];
  witness.js = [CHATGPT_SCOPE_BIRTH_CLASSIC];
  const witnessPath = join(root, CHATGPT_SCOPE_BIRTH_CLASSIC);
  mkdirSync(dirname(witnessPath), { recursive: true });
  writeFileSync(witnessPath, witnessSource);
  writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest));
  writeFileSync(join(root, DOTS), '/* Dots bytes stay unchanged. */');
  writeFileSync(join(root, LOADER), LEGACY);
  writeFileSync(join(root, 'assets', LEGACY_MODULE), '/* legacy module */');
  return { root, main, manifest, witness, witnessPath };
}

describe('ChatGPT scope-schema classic prologue', () => {
  it('arms synchronously before any import only in the exact top frame and keeps the old loader, order, and permissions', async () => {
    const { root, manifest } = buildFixture();
    try {
      expect(await buildChatGptScopeSchemaPrologue(root)).toMatchObject({
        ok: true,
        entry: LOADER,
        alreadyInstalled: false,
      });
      const code = readFileSync(join(root, LOADER), 'utf8');
      expect(code.indexOf('liska-chatgpt-scope-schema-prologue/1')).toBe(3);
      expect(code.indexOf(LEGACY)).toBeGreaterThan(code.indexOf('typeof window'));
      expect(code.match(/\bimport\(/g)).toHaveLength(1);
      expect(JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'))).toEqual(manifest);
      expect(readFileSync(join(root, DOTS), 'utf8')).toBe('/* Dots bytes stay unchanged. */');
      const fetch = vi.fn();
      const legacyStarted = vi.fn();
      const window = {
        Object,
        Reflect,
        JSON,
        String,
        URL,
        Request,
        Response,
        Headers,
        Array,
        RegExp,
        Promise,
        fetch,
        location: { href: MARKER },
        top: undefined as unknown,
        setTimeout: vi.fn(() => 1),
        clearTimeout: vi.fn(),
      };
      window.top = window;
      runInNewContext(code, { window, legacyStarted });
      const wrapper = window.fetch;
      expect(wrapper).not.toBe(fetch);
      expect(window.setTimeout).toHaveBeenCalledOnce();
      expect(legacyStarted).not.toHaveBeenCalled();
      runInNewContext(code, { window, legacyStarted });
      expect(window.fetch).toBe(wrapper);
      expect(window.setTimeout).toHaveBeenCalledOnce();
      const assertNoRead = vi.fn(() => {
        throw new Error('non-marker touched primordials');
      });
      for (const href of [
        'https://chatgpt.com/',
        MARKER.replace('/#', '/c/id#'),
        MARKER.replace('/#', '/?x=y#'),
        `${MARKER}&x=y`,
      ]) {
        const ordinary = Object.defineProperty({ location: { href } }, 'Headers', {
          get: assertNoRead,
        });
        runInNewContext(code, { window: ordinary, legacyStarted });
      }
      expect(assertNoRead).not.toHaveBeenCalled();
      expect(legacyStarted).toHaveBeenCalledTimes(4);
      expect(await buildChatGptScopeSchemaPrologue(root)).toMatchObject({
        ok: true,
        alreadyInstalled: true,
      });
      expect(readFileSync(join(root, LOADER), 'utf8')).toBe(code);
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it('rejects altered order and does not write to the legacy loader', async () => {
    const { root, manifest, main } = buildFixture();
    try {
      main.js = [DOTS, LOADER];
      writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest));
      await expect(buildChatGptScopeSchemaPrologue(root)).rejects.toThrow('unexpected-main-entry');
      expect(readFileSync(join(root, LOADER), 'utf8')).toBe(LEGACY);
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it('hands off only the genuine primitive wire after the page poisons serializers, reflection and prototypes', async () => {
    const { root } = buildFixture();
    try {
      await buildChatGptScopeSchemaPrologue(root);
      const code = readFileSync(join(root, LOADER), 'utf8');
      const exact =
        'https://chatgpt.com/backend-api/conversations?offset=0&limit=20&order=updated&is_archived=false&is_starred=false&hide_snorlax=false&exclude_conversation_origin=tpp&expand=false';
      class ObservedResponse {
        get status() {
          return 200;
        }
        get url() {
          return exact;
        }
        get redirected() {
          return false;
        }
        get headers() {
          return new Headers({ 'content-type': 'application/json', 'x-safe': 'private-value' });
        }
      }
      const poisoned = vi.fn(() => 'private-value');
      const legacyStarted = vi.fn();
      const pageFetch = vi.fn(() => Promise.resolve(new ObservedResponse()));
      const ctx = createContext({
        poisoned,
        legacyStarted,
        URL,
        Request,
        Response: ObservedResponse,
        Headers,
        fetch: pageFetch,
        setTimeout: () => 1,
        clearTimeout: () => {},
        location: { href: MARKER },
      });
      runInContext('this.window = this; this.top = this;', ctx);
      runInContext(code, ctx);
      const slot = `__liskaChatGptScopeSchema_${NONCE}`;
      const reader = `(${readChatGptScopeSchemaPageWire.toString()})(${JSON.stringify(NONCE)})`;
      const before = runInContext(reader, ctx);
      expect(parseChatGptScopeSchemaWire(before, NONCE)).toEqual({ kind: 'ready' });
      const replaced = runInContext(
        `Reflect.defineProperty(window, ${JSON.stringify(slot)}, { value: poisoned })`,
        ctx
      );
      expect(replaced).toBe(false);
      runInContext(
        `
        Object.getOwnPropertyDescriptor = poisoned;
        Reflect.ownKeys = poisoned;
        Reflect.apply = poisoned;
        JSON.stringify = poisoned;
        Object.prototype.toJSON = poisoned;
        Object.prototype.then = poisoned;
        Array.prototype.toJSON = poisoned;
        Array.prototype.sort = poisoned;
        String.prototype.toJSON = poisoned;
        RegExp.prototype.exec = poisoned;
      `,
        ctx
      );
      await runInContext(`window.fetch(${JSON.stringify(exact)})`, ctx);
      const wire = runInContext(reader, ctx);
      expect(typeof wire).toBe('string');
      expect(wire).not.toContain('private-value');
      expect(parseChatGptScopeSchemaWire(wire, NONCE)).toMatchObject({
        kind: 'result',
        result: { status: 'observed', headerNames: ['content-type', 'x-safe'] },
      });
      expect(poisoned).not.toHaveBeenCalled();
      expect(pageFetch).toHaveBeenCalledOnce();
      expect(legacyStarted).not.toHaveBeenCalled();
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it('requires a synchronous isolated witness that cannot be changed by a later hash or second execution', async () => {
    const { root, witnessPath } = buildFixture();
    try {
      await buildChatGptScopeSchemaPrologue(root);
      const code = readFileSync(witnessPath, 'utf8');
      const read = `(${readChatGptScopeSchemaBirth.toString()})()`;
      for (const [born, later, expected] of [
        [MARKER, ROOT, `${BIRTH}marker:${NONCE}`],
        [ROOT, MARKER, `${BIRTH}other`],
        [`${MARKER}&extra`, MARKER, `${BIRTH}other`],
      ]) {
        const window = { location: { href: born }, top: undefined as unknown };
        window.top = window;
        const realm = createContext({ window });
        runInContext(code, realm);
        expect(runInContext(read, realm)).toBe(expected);
        window.location.href = later;
        runInContext(code, realm);
        expect(runInContext(read, realm)).toBe(expected);
        expect(
          runInContext(
            'Object.getOwnPropertyDescriptor(globalThis, "__liskaChatGptScopeSchemaBirth")',
            realm
          )
        ).toEqual({
          value: expected,
          writable: false,
          enumerable: false,
          configurable: false,
        });
      }
      const child = createContext({ window: { top: {}, location: { href: MARKER } } });
      runInContext(code, child);
      expect(runInContext(read, child)).toBeNull();
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it('arms the separate grammar marker before import and hands off a primitive after page-global poisoning', async () => {
    const { root } = buildFixture();
    try {
      await buildChatGptScopeSchemaPrologue(root);
      const code = readFileSync(join(root, LOADER), 'utf8');
      const poisoned = vi.fn(() => {
        throw new Error('PRIVATE_POISON');
      });
      const legacyStarted = vi.fn();
      const returnValue = new Proxy({}, { get: poisoned });
      const calls: unknown[][] = [];
      const pageFetch = (...args: unknown[]) => {
        calls.push(args);
        return returnValue;
      };
      const ctx = createContext({
        poisoned,
        legacyStarted,
        URL,
        Request,
        fetch: pageFetch,
        location: { href: GRAMMAR },
        setTimeout: vi.fn(() => 1),
        clearTimeout: vi.fn(),
      });
      // Use a normal object to model the page, not Node's contextified-global
      // exotic object (V8 can crash when reflecting on it after prototype poisoning).
      runInContext(
        'this.window = { Object, Reflect, String, URL, Request, RegExp, fetch, location, setTimeout, clearTimeout }; window.top = window;',
        ctx
      );
      runInContext(code, ctx);
      expect(
        runInContext(`window[${JSON.stringify(`__liskaChatGptScopeSchema_${NONCE}`)}]`, ctx)
      ).toBeUndefined();
      const slot = `__liskaChatGptRequestGrammar_${NONCE}`;
      const reader = `(${readChatGptRequestGrammarPageWire.toString()})(${JSON.stringify(NONCE)})`;
      expect(parseChatGptRequestGrammarWire(runInContext(reader, ctx), NONCE)).toEqual({
        kind: 'ready',
      });
      expect(
        runInContext(
          `Reflect.defineProperty(window, ${JSON.stringify(slot)}, { value: poisoned })`,
          ctx
        )
      ).toBe(false);
      runInContext(
        `
        Object.defineProperty(Object.prototype, 'get', { get: poisoned });
        Object.defineProperty = poisoned;
        Object.getOwnPropertyDescriptor = poisoned;
        Reflect.ownKeys = poisoned;
        Reflect.apply = poisoned;
        JSON.stringify = poisoned;
        Object.prototype.toJSON = poisoned;
        Object.prototype.then = poisoned;
        Array.prototype.sort = poisoned;
        String.prototype.indexOf = poisoned;
        String.prototype.slice = poisoned;
        String.prototype.lastIndexOf = poisoned;
        String.prototype[Symbol.split] = poisoned;
        RegExp.prototype.exec = poisoned;
        `,
        ctx
      );
      const exact =
        '/backend-api/gizmos/PRIVATE_ROUTE/conversations?limit=123&%6cimit=PRIVATE_VALUE';
      expect(
        Object.is(runInContext(`window.fetch(${JSON.stringify(exact)})`, ctx), returnValue)
      ).toBe(true);
      const wire = runInContext(reader, ctx);
      expect(typeof wire).toBe('string');
      expect(wire).not.toMatch(/PRIVATE|%6cimit|123&/);
      expect(parseChatGptRequestGrammarWire(wire, NONCE)).toMatchObject({
        kind: 'terminal',
        terminal: {
          status: 'observed',
          candidate: {
            route: 'gizmo-candidate',
            method: 'GET',
            unknownNamePresent: true,
            ambiguousRawEncoding: true,
            knownQuery: [{ name: 'limit', occurrences: 'one', valueClasses: ['unsigned-decimal'] }],
          },
        },
      });
      expect(runInContext('window.fetch', ctx)).toBe(pageFetch);
      expect(poisoned).not.toHaveBeenCalled();
      expect(calls).toEqual([[exact]]);
      expect(legacyStarted).not.toHaveBeenCalled();
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it('latches the grammar and scope-schema births independently, with no root-rehash authorization', async () => {
    const { root, witnessPath } = buildFixture();
    try {
      await buildChatGptScopeSchemaPrologue(root);
      const code = readFileSync(witnessPath, 'utf8');
      const grammarRead = `(${readChatGptRequestGrammarBirth.toString()})()`;
      const scopeRead = `(${readChatGptScopeSchemaBirth.toString()})()`;
      for (const [born, grammarResult, scopeResult] of [
        [GRAMMAR, `${GRAMMAR_BIRTH}marker:${NONCE}`, `${BIRTH}other`],
        [MARKER, `${GRAMMAR_BIRTH}other`, `${BIRTH}marker:${NONCE}`],
        [ROOT, `${GRAMMAR_BIRTH}other`, `${BIRTH}other`],
        [`${GRAMMAR}&extra`, `${GRAMMAR_BIRTH}other`, `${BIRTH}other`],
      ]) {
        const window = { location: { href: born }, top: undefined as unknown };
        window.top = window;
        const realm = createContext({ window });
        runInContext(code, realm);
        window.location.href = GRAMMAR;
        runInContext(code, realm);
        expect(runInContext(grammarRead, realm)).toBe(grammarResult);
        expect(runInContext(scopeRead, realm)).toBe(scopeResult);
        expect(
          runInContext(
            'Object.getOwnPropertyDescriptor(globalThis, "__liskaChatGptRequestGrammarBirth")',
            realm
          )
        ).toEqual({
          value: grammarResult,
          writable: false,
          enumerable: false,
          configurable: false,
        });
      }
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });

  it('fails the production gate if a witness is asynchronous or not an isolated top-frame entry', async () => {
    const { root, witness, manifest, witnessPath } = buildFixture();
    try {
      writeFileSync(witnessPath, 'void import("./witness-module.js");');
      await expect(buildChatGptScopeSchemaPrologue(root)).rejects.toThrow('async-birth-witness');
      writeFileSync(witnessPath, witnessSource);
      witness.all_frames = true;
      writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest));
      await expect(buildChatGptScopeSchemaPrologue(root)).rejects.toThrow(
        'unexpected-birth-witness-entry'
      );
      expect(readFileSync(join(root, LOADER), 'utf8')).toBe(LEGACY);
    } finally {
      rmSync(root, { force: true, recursive: true });
    }
  });
});
