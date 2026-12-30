// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import ts from 'typescript';
import { expect, it } from 'vitest';
import { SCOPE_RECOVERY_PAGE } from '../../src/chatgpt-scope-recovery/protocol';
import { closure, modules } from './recovery-closure';

const read = (file: string) => readFileSync(file, 'utf8');
const page = 'src/chatgpt-scope-recovery/';
const route = 'src/background/chatgpt-scope-recovery-route.ts';

it('keeps read-only lookup in the worker and the private download on the recovery page', () => {
  const common = [
    ...modules('chatgpt-scope-recovery', ['capsule', 'protocol']),
    ...modules('chatgpt-local-slots', ['codec']),
    ...modules('chatgpt-local-scope-bindings', ['codec']),
    ...modules('lib', [
      'account-slot-read-contract',
      'chatgpt-interactive-request-scope-wire',
      'chatgpt-local-slot-contract',
      'chatgpt-request-grammar-contract',
      'chatgpt-request-scope-contract',
      'chatgpt-request-scope-projection',
      'chatgpt-scope-schema-contract',
      'sha256',
    ]),
  ];
  const ui = closure(page + 'entry.ts');
  const worker = closure(route);
  expect(ui).toEqual(
    [
      ...common,
      ...modules('chatgpt-scope-recovery', ['app', 'entry', 'contract']),
      'src/lib/private-recovery-download.ts',
    ].sort()
  );
  expect(worker).toEqual(
    [
      ...common,
      route,
      'src/background/chatgpt-local-mutation-flight.ts',
      'src/lib/readonly-existing-idb.ts',
      ...modules('chatgpt-scope-recovery', ['reader', 'prepare']),
    ].sort()
  );
  for (const file of new Set([...ui, ...worker])) {
    // Test executable code, not erased annotations such as Pick<chrome.tabs.Tab, ...>.
    const { outputText } = ts.transpileModule(read(file), {
      compilerOptions: {
        target: ts.ScriptTarget.ESNext,
        module: ts.ModuleKind.ESNext,
        removeComments: true,
      },
    });
    expect(outputText, file).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(|\.(?:createObjectStore|createIndex|deleteObjectStore|deleteDatabase|put|update)\s*\(|['"]readwrite['"]|\bchrome\.(?:tabs|scripting|storage|cookies|alarms)\b|\bconsole\.|\.innerHTML\b/u
    );
  }
});

it('routes only the original request and never exposes it to other features', () => {
  const worker = read('src/background/service-worker.ts');
  const call = worker.indexOf(
    'routeChatGptScopeRecovery(message, entryAction, sender, sendResponse)'
  );
  expect(call).toBeGreaterThan(
    worker.indexOf("const entryAction = readOwnPropertyDescriptor(message, 'action')")
  );
  expect(call).toBeLessThan(worker.indexOf('message = detachTransportGenerations'));
  expect(worker).toContain('if (scopeRecovery !== undefined) return scopeRecovery;');
  const external = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .map(file => 'src/' + file.replaceAll('\\', '/'))
    .filter(file => file.endsWith('.ts') && !file.startsWith(page))
    .filter(file =>
      /chatgpt-scope-recovery\/|prepareChatGptScopeRecovery|listChatGptScopeRecoverySlots/u.test(
        read(file)
      )
    );
  expect(external).toEqual([route]);
});

it('opens a private, initially inert page without new permissions', () => {
  const { document } = new JSDOM(read(SCOPE_RECOVERY_PAGE)).window;
  const csp = document
    .querySelector('meta[http-equiv="Content-Security-Policy"]')
    ?.getAttribute('content');
  for (const directive of [
    "default-src 'none'",
    "connect-src 'none'",
    "object-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
  ])
    expect(csp?.split('; ')).toContain(directive);
  expect(
    document.querySelectorAll('form,iframe,a,[onclick],button:enabled,input:enabled,select:enabled')
  ).toHaveLength(0);
  expect(document.querySelector('input[type="checkbox"]:checked')).toBeNull();
  expect(document.querySelectorAll('script[type="module"][src$="entry.ts"]')).toHaveLength(1);
  expect(read('src/popup/index.html')).toMatch(
    /href="\.\.\/chatgpt-scope-recovery\/index\.html"\s+target="_blank"\s+rel="noopener"/u
  );
  expect(read('vite.config.ts')).toContain(SCOPE_RECOVERY_PAGE);
  expect(read('src/manifest.json')).not.toContain('chatgpt-scope-recovery');
});
