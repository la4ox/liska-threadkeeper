import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '../../src/manifest.json';

const root = resolve(import.meta.dirname, '../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');
const observer = read('src/content/capture/chatgpt-scope-schema-observer.ts');
const birthWitness = read('src/content/capture/chatgpt-scope-schema-birth.iife.ts');
const contract = read('src/lib/chatgpt-scope-schema-contract.ts');
const background = read('src/background/chatgpt-scope-schema-probe.ts');
const route = read('src/background/chatgpt-scope-schema-route.ts');
const popup = read('src/popup/chatgpt-scope-schema-tool.ts');

describe('ChatGPT scope-schema capability boundary', () => {
  it('uses only the isolated synchronous birth latch to authorize a pinned MAIN read', () => {
    expect(birthWitness).toContain('window.top !== window');
    expect(birthWitness).toContain('window.location.href');
    expect(birthWitness).toContain('Object.defineProperty(globalThis, key');
    expect(birthWitness).not.toMatch(
      /\b(?:import|export|async|await|Promise|setTimeout|queueMicrotask|postMessage|sendMessage|window\.name|document\.)\b/u
    );
    const birthReader = background.slice(
      background.indexOf('export function readChatGptScopeSchemaBirth'),
      background.indexOf('export function readChatGptScopeSchemaPageWire')
    );
    expect(birthReader).toContain('__liskaChatGptScopeSchemaBirth');
    expect(birthReader).not.toContain('location.href');
    expect(background).toMatch(/target: \{ tabId, frameIds: \[0\] \},\s*world: 'ISOLATED'/u);
    expect(background).toMatch(
      /target: \{ tabId, documentIds: \[documentId\] \},\s*world: 'MAIN'/u
    );
    expect(background).not.toMatch(/target: \{ tabId, frameIds: \[0\] \},\s*world: 'MAIN'/u);
  });
  it('crosses MAIN as a capped primitive wire, never validating MAIN data with page globals', () => {
    const thunk = background.slice(
      background.indexOf('export function readChatGptScopeSchemaPageWire'),
      background.indexOf('type Run =')
    );
    expect(thunk).toContain('typeof wire');
    expect(thunk).toContain('reader()');
    expect(thunk.indexOf('window.location.href')).toBeLessThan(
      thunk.indexOf('__liskaChatGptScopeSchema_')
    );
    expect(thunk).not.toMatch(/\b(?:Object|Reflect|JSON|RegExp|Array|String|Number|Promise)\./u);
    expect(background).toContain('func: readChatGptScopeSchemaPageWire');
    expect(background).toContain('parseChatGptScopeSchemaWire(entry.result, nonce)');
    expect(contract).not.toMatch(/\bwindow\b/u);
    expect(observer.match(/n\.stringify\([^)]*\)/g)).toEqual([
      'n.stringify(terminal.headerNames[i])',
    ]);
  });
  it('retains only native request URL/method and forwards the exact page fetch without issuing another request', () => {
    expect(observer.match(/n\.apply\(n\.fetch, this, args\)/g)).toHaveLength(2);
    expect(observer.match(/n\.fetch\b/g)).toHaveLength(4);
    expect(observer).not.toMatch(
      /\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|fetch\s*\(|new Request\s*\()/u
    );
    expect(observer.match(/getter\(Q\.prototype, '[^']+'\)/g)).toEqual([
      "getter(Q.prototype, 'url')",
      "getter(Q.prototype, 'method')",
    ]);
    expect(observer.match(/getter\(Res\.prototype, '[^']+'\)/g)).toEqual([
      "getter(Res.prototype, 'status')",
      "getter(Res.prototype, 'redirected')",
      "getter(Res.prototype, 'url')",
      "getter(Res.prototype, 'headers')",
    ]);
  });

  it('admits only native header keys and one fixed content-type classification, never response content or storage', () => {
    expect(observer.match(/n\.apply\(n\.responseContentType, headers, \[[^\]]+\]\)/g)).toEqual([
      "n.apply(n.responseContentType, headers, ['content-type'])",
    ]);
    expect(observer).toContain('H.prototype.keys');
    expect(observer).not.toMatch(
      /\.(?:body|bodyUsed|text|json|arrayBuffer|clone|entries|values|forEach|cookie)\b/u
    );
    for (const source of [birthWitness, observer, contract, background, route, popup]) {
      expect(source).not.toMatch(
        /\b(?:chrome\.storage|localStorage|sessionStorage|indexedDB|cookieStore|downloads|navigator\.credentials|chrome\.cookies)\b/u
      );
      expect(source).not.toMatch(
        /update-discovery|observeChatGptUnboundConversationListPage|account-slot|archive\/catalog|resumability-journal|scheduler|baseline/u
      );
    }
    expect(background).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/u
    );
    expect(observer).not.toMatch(/\b(?:document|chrome)\.[A-Za-z_$]/u);
  });

  it('intercepts the original action before generic routes and uses the existing ordered top-frame MAIN entry', () => {
    const worker = read('src/background/service-worker.ts');
    expect(worker.indexOf("entryAction?.value === 'probeChatGptScopeSchema'")).toBeLessThan(
      worker.indexOf('const catalogRoute = routeAccountCatalogMessage(')
    );
    expect(worker.indexOf("entryAction?.value === 'probeChatGptScopeSchema'")).toBeLessThan(
      worker.indexOf('message = detachTransportGenerations(')
    );
    const entries = manifest.content_scripts.filter(
      entry => entry.world === 'MAIN' && entry.matches.includes('https://chatgpt.com/*')
    );
    expect(entries).toEqual([
      {
        js: [
          'src/content/capture/chatgpt-document-start.ts',
          'src/content/capture/dots-schema-document-start.ts',
        ],
        matches: ['https://chatgpt.com/*'],
        world: 'MAIN',
        run_at: 'document_start',
      },
    ]);
    expect(manifest.permissions).toEqual([
      'storage',
      'downloads',
      'offscreen',
      'clipboardWrite',
      'scripting',
    ]);
    const html = read('src/popup/index.html');
    expect(html.indexOf('settings_archiveTools')).toBeLessThan(
      html.indexOf('probeChatGptScopeSchemaBtn')
    );
    expect(read('src/_locales/en/messages.json')).toContain('No scope admitted.');
  });
});
