import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '../../src/manifest.json';

const root = resolve(import.meta.dirname, '../..');
const read = (relative: string) => readFileSync(resolve(root, relative), 'utf8');
const observer = read('src/content/capture/chatgpt-request-grammar-observer.ts');
const birth = read('src/content/capture/chatgpt-scope-schema-birth.iife.ts');
const probe = read('src/background/chatgpt-request-grammar-probe.ts');
const route = read('src/background/chatgpt-request-grammar-route.ts');
const contract = read('src/lib/chatgpt-request-grammar-contract.ts');
const popup = read('src/popup/chatgpt-request-grammar-tool.ts');

describe('request grammar authority boundary', () => {
  it('keeps the grammar observer fetch-only, never reads a response or another surface', () => {
    expect(observer.match(/n\.apply\(captured, this, args\)/gu)).toHaveLength(3);
    expect(observer.match(/getter\(Q\.prototype, '[^']+'\)/gu)).toEqual([
      "getter(Q.prototype, 'url')",
      "getter(Q.prototype, 'method')",
    ]);
    expect(observer).not.toMatch(
      /XMLHttpRequest|WebSocket|EventSource|sendBeacon|new Request\s*\(|\bfetch\s*\(|\bResponse\b|\.(?:then|catch|finally)\(|\.(?:clone|body|bodyUsed|headers|text|json|arrayBuffer|cookie)\b|\b(?:document|chrome)\.[A-Za-z_$]/u
    );
    expect(probe).not.toMatch(/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/u);
    expect(read('src/content/capture/chatgpt-scope-schema-observer.ts')).not.toContain(
      'XMLHttpRequest'
    );
    for (const code of [birth, observer, probe, route, contract, popup]) {
      expect(code).not.toMatch(
        /chrome\.storage|localStorage|sessionStorage|indexedDB|cookieStore|chrome\.downloads|chrome\.cookies|archive\/catalog|account-slot|update-discovery|scheduler|resumability-journal/u
      );
    }
  });

  it('separates birth, browser document metadata and the bounded primitive reader', () => {
    expect(birth).toContain('__liskaChatGptRequestGrammarBirth');
    expect(birth).not.toMatch(
      /\b(?:import|export|async|await|Promise|setTimeout|queueMicrotask|postMessage)\b/u
    );
    expect(probe).toMatch(/target: \{ tabId, frameIds: \[0\] \},\s*world: 'ISOLATED'/u);
    expect(probe).toMatch(/target: \{ tabId, documentIds: \[documentId\] \},\s*world: 'MAIN'/u);
    expect(probe).not.toMatch(/target: \{ tabId, frameIds: \[0\] \},\s*world: 'MAIN'/u);
    const thunk = probe.slice(
      probe.indexOf('export function readChatGptRequestGrammarPageWire'),
      probe.indexOf('type Run =')
    );
    expect(thunk).toContain("typeof wire === 'string'");
    expect(thunk).not.toMatch(/(?:Object|Reflect|JSON|RegExp|Array|String|Number|Promise)\./u);
    expect(observer).not.toMatch(/JSON\.stringify|JSON\.parse|postMessage/u);
    const worker = read('src/background/service-worker.ts');
    expect(worker.indexOf("entryAction?.value === 'probeChatGptRequestGrammar'")).toBeLessThan(
      worker.indexOf('const catalogRoute = routeAccountCatalogMessage(')
    );
    expect(worker.indexOf("entryAction?.value === 'probeChatGptRequestGrammar'")).toBeLessThan(
      worker.indexOf('message = detachTransportGenerations(')
    );
  });

  it('adds no permission, content entry or public resource and leaves Dots in order', () => {
    expect(manifest.permissions).toEqual([
      'storage',
      'downloads',
      'offscreen',
      'clipboardWrite',
      'scripting',
    ]);
    const scripts = manifest.content_scripts.filter(
      entry => entry.matches.includes('https://chatgpt.com/*') && entry.run_at === 'document_start'
    );
    expect(scripts.map(entry => entry.js)).toEqual([
      ['src/content/capture/chatgpt-scope-schema-birth.iife.ts'],
      [
        'src/content/capture/chatgpt-document-start.ts',
        'src/content/capture/dots-schema-document-start.ts',
      ],
    ]);
    expect(JSON.stringify(manifest)).not.toContain('request-grammar');
  });
});
