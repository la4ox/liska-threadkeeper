// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) =>
  readFileSync(resolve(import.meta.dirname, '../../src', path), 'utf8');

describe('interactive header names authority boundary', () => {
  it('routes only the raw popup action ahead of any generic transport or catalog logic', () => {
    const worker = read('background/service-worker.ts');
    for (const action of [
      'startChatGptInteractiveHeaderNames',
      'readChatGptInteractiveHeaderNames',
    ]) {
      const route = worker.indexOf(`entryAction?.value === '${action}'`);
      expect(route).toBeGreaterThan(-1);
      expect(route).toBeLessThan(
        worker.indexOf('const catalogRoute = routeAccountCatalogMessage(')
      );
      expect(route).toBeLessThan(worker.indexOf('message = detachTransportGenerations('));
    }
  });

  it('does not gain catalog, provider dispatch, DOM or persistent storage authority', () => {
    const sourceFiles = ['probe', 'cleanup', 'route', 'session'].map(
      part => `background/chatgpt-interactive-header-names-${part}.ts`
    );
    sourceFiles.push(
      'background/chatgpt-interactive-header-names.ts',
      'lib/chatgpt-interactive-header-names-contract.ts'
    );
    for (const path of sourceFiles) {
      expect(read(path)).not.toMatch(
        /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|\.click\s*\(|\.scroll\w*\s*\(|chrome\.(?:alarms|downloads|cookies|storage\.(?:sync|local))\b|indexedDB|localStorage|from .*catalog|from .*baseline|from .*scheduler/iu
      );
    }
    const observer = read('content/capture/chatgpt-interactive-header-names-observer.ts');
    expect(observer).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|\.clone\(|\.json\(|\.text\(|document\.|localStorage|sessionStorage|console\./u
    );
    expect(observer).toContain('H.prototype.keys');
    const gates = read('content/capture/chatgpt-list-observation-gates.ts');
    expect(observer).toContain('gateListResponse(n, response, exactUrl)');
    expect(gates).toContain("['content-type']");
    expect(read('background/chatgpt-interactive-header-names.ts')).toContain(
      'chrome.storage.session'
    );
    expect(read('popup/chatgpt-interactive-header-names-tool.ts')).not.toMatch(
      /chrome\.storage|setInterval|setTimeout|\.connect\s*\(/u
    );
  });

  it('ships both accessible controls and matching EN/JA message keys', () => {
    const popup = read('popup/index.html');
    for (const id of [
      'startChatGptInteractiveHeaderNamesBtn',
      'readChatGptInteractiveHeaderNamesBtn',
      'chatGptInteractiveHeaderNamesHelp',
      'chatGptInteractiveHeaderNamesEvidence',
    ])
      expect(popup).toContain(`id="${id}"`);
    const parse = (language: string) =>
      JSON.parse(read(`_locales/${language}/messages.json`)) as Record<
        string,
        { message: string; placeholders?: unknown }
      >;
    const en = parse('en');
    const ja = parse('ja');
    const names = (entries: typeof en) =>
      Object.keys(entries)
        .filter(key => key.startsWith('chatGptInteractiveHeaderNames'))
        .sort();
    expect(names(en)).toHaveLength(11);
    expect(names(ja)).toEqual(names(en));
    for (const name of names(en)) {
      expect(ja[name].message).toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
      expect(ja[name].placeholders).toEqual(en[name].placeholders);
    }
    expect(en.chatGptInteractiveHeaderNamesHelp.message).toMatch(
      /one temporary ChatGPT tab.*ready.*Show more.*request can arrive first.*header names, not values.*unresolved/
    );
    expect(en.chatGptInteractiveHeaderNamesObserved.message).toMatch(
      /Show more is not established.*unresolved/
    );
  });
});
