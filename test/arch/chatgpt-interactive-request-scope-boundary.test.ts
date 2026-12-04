// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { REQUEST_SCOPE_STOPS } from '../../src/lib/chatgpt-interactive-request-scope-wire';
import manifest from '../../src/manifest.json';

const read = (path: string) =>
  readFileSync(resolve(import.meta.dirname, '../../src', path), 'utf8');

describe('request-scope live-evidence authority boundary', () => {
  it('routes only the raw action before generic normalization, update or catalog authority', () => {
    const worker = read('background/service-worker.ts');
    for (const action of [
      'startChatGptInteractiveRequestScope',
      'readChatGptInteractiveRequestScope',
    ]) {
      const route = worker.indexOf(`entryAction?.value === '${action}'`);
      expect(route).toBeGreaterThan(-1);
      for (const marker of [
        'const updateRoute = routeClaudeUpdateCheck(',
        'const catalogRoute = routeAccountCatalogMessage(',
        'message = detachTransportGenerations(',
      ])
        expect(route).toBeLessThan(worker.indexOf(marker));
    }
  });

  it('does not take provider dispatch, body, persistent storage, catalog or execution authority', () => {
    const source = [
      'background/chatgpt-interactive-request-scope.ts',
      ...['probe', 'session', 'route'].map(
        name => 'background/chatgpt-interactive-request-scope-' + name + '.ts'
      ),
      ...['contract', 'wire'].map(name => 'lib/chatgpt-interactive-request-scope-' + name + '.ts'),
      ...['observer', 'hash'].map(
        name => 'content/capture/chatgpt-interactive-request-scope-' + name + '.ts'
      ),
      'content/capture/chatgpt-list-observation-gates.ts',
      'popup/chatgpt-interactive-request-scope-tool.ts',
    ];
    for (const path of source) {
      expect(read(path), path).not.toMatch(
        /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|\.click\s*\(|\.scroll\w*\s*\(|\.clone\(|\.json\(|\.text\(|\bdocument\.[a-z_$]|chrome\.(?:alarms|downloads|cookies|storage\.(?:sync|local))\b|indexedDB|localStorage|sessionStorage|console\.|from .*catalog|from .*baseline|from .*scheduler|from .*update-check|from .*export/iu
      );
    }
    const content = read('content/capture/chatgpt-interactive-request-scope-observer.ts');
    expect(content).toContain('projectOfflineRequestScope(n.project, args[1], undefined)');
    expect(content).toContain('gateListResponse(n, result, url)');
    expect(read('content/capture/chatgpt-list-observation-gates.ts')).toContain("['content-type']");
    expect(content).not.toMatch(
      /Request\.headers|\.prototype\.keys|\.prototype\.(?:entries|values)|sha256Hex\(/
    );
    const popup = read('popup/chatgpt-interactive-request-scope-tool.ts');
    const route = read('background/chatgpt-interactive-request-scope-route.ts');
    for (const publicPath of [
      popup,
      route,
      read('lib/chatgpt-interactive-request-scope-contract.ts'),
    ])
      expect(publicPath).not.toMatch(
        /\bdigest\b|preimage|PrivateRequestScopeReceipt|chatgpt-interactive-request-scope-session/iu
      );
    expect(popup).not.toMatch(/chrome\.storage|setInterval|setTimeout|\.connect\s*\(/u);
    expect(read('background/chatgpt-interactive-request-scope.ts')).toContain(
      'chrome.storage.session'
    );
  });

  it('documents the same finite allowlist, common deadline and accepted installed evidence', () => {
    const adr = read('../docs/adr/097-chatgpt-request-scope-live-evidence.md');
    const table = adr.slice(adr.indexOf('| Boundary'), adr.indexOf('### Action identities'));
    expect([...table.matchAll(/`([^\x60]+)`/g)].map(match => match[1]).sort()).toEqual(
      [...REQUEST_SCOPE_STOPS].sort()
    );
    expect(adr).toContain(
      'Status: Accepted; one installed evidence-only observation accepted 2026-12-04'
    );
    expect(adr).toContain('Request scope observed; pseudonym hidden; response owner unresolved.');
  });

  it('retains exclusive top-frame document-start manifest scope and no public birth resource', () => {
    const scoped = manifest.content_scripts.filter(
      entry => entry.run_at === 'document_start' && entry.matches.includes('https://chatgpt.com/*')
    );
    expect(scoped.map(entry => [entry.world, entry.matches])).toEqual([
      ['ISOLATED', ['https://chatgpt.com/*']],
      ['MAIN', ['https://chatgpt.com/*']],
    ]);
    expect(scoped[0]).toMatchObject({
      all_frames: false,
      js: ['src/content/capture/chatgpt-scope-schema-birth.iife.ts'],
    });
    expect(
      JSON.stringify(
        ('web_accessible_resources' in manifest && manifest.web_accessible_resources) || []
      )
    ).not.toContain('chatgpt-scope-schema-birth');
    expect(JSON.stringify(manifest)).not.toContain('interactive-request-scope');
  });

  it('ships two disabled-by-default accessible controls with complete EN/JA parity', () => {
    const { document } = new JSDOM(read('popup/index.html')).window;
    const start = document.getElementById(
      'startChatGptInteractiveRequestScopeBtn'
    ) as HTMLButtonElement;
    const refresh = document.getElementById(
      'readChatGptInteractiveRequestScopeBtn'
    ) as HTMLButtonElement;
    const output = document.getElementById('chatGptInteractiveRequestScopeEvidence')!;
    expect(start.disabled && refresh.disabled).toBe(true);
    expect(start.getAttribute('aria-describedby')).toBe(
      'chatGptInteractiveRequestScopeHelp chatGptInteractiveRequestScopeEvidence'
    );
    expect(output.getAttribute('role')).toBe('status');
    expect(output.getAttribute('aria-live')).toBe('polite');
    expect(output.hidden).toBe(true);
    const locale = (lang: string) =>
      JSON.parse(read('_locales/' + lang + '/messages.json')) as Record<
        string,
        { message: string; placeholders?: unknown }
      >;
    const en = locale('en');
    const ja = locale('ja');
    const keys = (dict: typeof en) =>
      Object.keys(dict)
        .filter(key => key.startsWith('chatGptInteractiveRequestScope'))
        .sort();
    expect(keys(en)).toHaveLength(11);
    expect(keys(ja)).toEqual(keys(en));
    for (const key of keys(en)) {
      expect(ja[key].message).toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
      expect(ja[key].placeholders).toEqual(en[key].placeholders);
    }
    expect(en.chatGptInteractiveRequestScopeObserved.message).toBe(
      'Request scope observed; pseudonym hidden; response owner unresolved.'
    );
  });
});
