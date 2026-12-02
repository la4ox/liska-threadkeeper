import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../..');
const read = (file: string) => readFileSync(resolve(root, 'src', file), 'utf8');

describe('interactive request grammar boundary', () => {
  it('routes exact popup messages before generic transport and catalog handling', () => {
    const worker = read('background/service-worker.ts');
    for (const action of ['startChatGptInteractiveGrammar', 'readChatGptInteractiveGrammar']) {
      const offset = worker.indexOf(`entryAction?.value === '${action}'`);
      expect(offset).toBeGreaterThan(-1);
      expect(offset).toBeLessThan(
        worker.indexOf('const catalogRoute = routeAccountCatalogMessage(')
      );
      expect(offset).toBeLessThan(worker.indexOf('message = detachTransportGenerations('));
    }
    expect(read('background/chatgpt-request-grammar-route.ts')).toContain(
      'interactiveLeaseClear: interactiveGrammarLeaseClear'
    );
  });

  it('keeps the lifecycle session-only and never gives it provider, DOM or wake authority', () => {
    const sources = [
      'background/chatgpt-interactive-grammar.ts',
      'background/chatgpt-interactive-grammar-cleanup.ts',
      'background/chatgpt-interactive-grammar-route.ts',
      'background/chatgpt-interactive-grammar-session.ts',
      'lib/chatgpt-interactive-grammar-contract.ts',
    ];
    for (const code of sources.map(read)) {
      expect(code).not.toMatch(
        /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|\b(?:document|history|location|window)\.[A-Za-z_$]|\.click\s*\(|\.scroll\w*\s*\(|chrome\.(?:alarms|downloads|cookies|storage\.(?:sync|local))\b|indexedDB|localStorage/u
      );
    }
    expect(read('background/chatgpt-interactive-grammar.ts')).toContain('chrome.storage.session');
    const popup = read('popup/chatgpt-interactive-grammar-tool.ts');
    expect(popup).not.toMatch(/chrome\.storage|setInterval|setTimeout|\.connect\s*\(/u);
  });
});
