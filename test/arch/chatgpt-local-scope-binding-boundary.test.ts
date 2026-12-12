// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { expect, it } from 'vitest';
import manifest from '../../src/manifest.json';

const read = (file: string) => readFileSync(file, 'utf8');
const worker = 'src/background/service-worker.ts';
const route = 'src/background/chatgpt-local-scope-binding-route.ts';
const orchestrator = 'src/background/chatgpt-local-scope-binding.ts';
const flight = 'src/background/chatgpt-local-mutation-flight.ts';
const popup = 'src/popup/chatgpt-local-scope-binding.ts';
const popupIntegration = 'src/popup/chatgpt-local-slot-controls.ts';
const contract = 'src/lib/chatgpt-local-scope-binding-contract.ts';
const storeDir = 'src/chatgpt-local-scope-bindings';
const main = 'src/popup/app.ts';

function imports(file: string) {
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const specifiers: string[] = [];
  function visit(node: ts.Node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      specifiers.push(node.moduleSpecifier.text);
    expect(
      [ts.SyntaxKind.ImportKeyword, ts.SyntaxKind.ImportEqualsDeclaration].includes(node.kind),
      file
    ).toBe(false);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return specifiers.sort();
}

it('allows only the narrow popup/worker/store boundary and never provider dispatch', () => {
  const allowed = {
    [worker]: ['routeChatGptLocalScopeBinding(message, entryAction, sender, sendResponse)'],
    [route]: [
      '../lib/chatgpt-local-scope-binding-contract',
      './catalog-popup-channel',
      './chatgpt-local-scope-binding',
    ],
    [contract]: ['./account-slot-read-contract', './chatgpt-local-slot-contract'],
    [orchestrator]: [
      '../chatgpt-local-slots/registry',
      '../chatgpt-local-scope-bindings/codec',
      '../chatgpt-local-scope-bindings/registry',
      '../lib/chatgpt-local-slot-contract',
      '../lib/chatgpt-local-scope-binding-contract',
      '../lib/chatgpt-request-scope-contract',
      './chatgpt-interactive-request-scope-session',
      './chatgpt-local-mutation-flight',
      './chatgpt-request-grammar-probe',
    ],
    [flight]: [],
    [popup]: ['../lib/chatgpt-local-scope-binding-contract', '../lib/i18n'],
    [popupIntegration]: ['./chatgpt-local-scope-binding', './chatgpt-local-slots'],
    [`${storeDir}/codec.ts`]: [
      '../chatgpt-local-slots/codec',
      '../lib/account-slot-read-contract',
      '../lib/chatgpt-interactive-request-scope-wire',
      '../lib/chatgpt-local-slot-contract',
      '../lib/chatgpt-request-scope-contract',
    ],
    [`${storeDir}/database.ts`]: ['../chatgpt-local-slots/database'],
    [`${storeDir}/registry.ts`]: [
      '../chatgpt-local-slots/database',
      '../lib/chatgpt-local-scope-binding-contract',
      '../lib/chatgpt-local-slot-contract',
      './codec',
      './database',
      './transaction',
    ],
    [`${storeDir}/transaction.ts`]: [
      '../chatgpt-local-slots/codec',
      '../chatgpt-local-slots/database',
      '../chatgpt-local-slots/transaction',
      '../lib/chatgpt-local-scope-binding-contract',
      '../lib/chatgpt-local-slot-contract',
      './codec',
      './database',
    ],
  };
  for (const [file, specifiers] of Object.entries(allowed)) {
    if (file === worker) continue;
    expect(imports(file), file).toEqual(specifiers.sort());
    expect(read(file), file).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|chrome\.(?:tabs|scripting|alarms|downloads|cookies|storage\.(?:local|sync))\b|\b(?:localStorage|sessionStorage)\b|console\.|clipboard|telemetry|startInteractiveRequestScope/u
    );
  }
  const raw = read(worker);
  const dispatch = raw.indexOf(allowed[worker][0]);
  expect(dispatch).toBeGreaterThan(
    raw.indexOf("const entryAction = readOwnPropertyDescriptor(message, 'action');")
  );
  for (const marker of [
    'routeClaudeUpdateCheck(',
    'routeAccountCatalogMessage(',
    'message = detachTransportGenerations',
  ])
    expect(dispatch).toBeLessThan(raw.indexOf(marker));
  expect(read(route)).toContain('exactPopup(sender)');
});

it('keeps canonical evidence private and adds no catalog, capture, update, scheduler or generic path', () => {
  const forbidden =
    /\bdigest\b|\bscopeKey\b|preimage|(?:LiveObservedScope|PrivateRequestScope)Receipt|chatgpt-interactive-request-scope-session/u;
  for (const file of [route, popup, popupIntegration, contract, main])
    expect(read(file), file).not.toMatch(forbidden);
  const externalImports: string[] = [];
  for (const file of readdirSync('src', { recursive: true, withFileTypes: true })) {
    const path = join(file.parentPath, file.name).replaceAll('\\', '/');
    if (
      !file.isFile() ||
      !path.endsWith('.ts') ||
      path.startsWith(storeDir + '/') ||
      path === orchestrator ||
      path === popup ||
      path === route
    )
      continue;
    if (/from [^;]*chatgpt-local-scope-bindings?\b/u.test(read(path))) externalImports.push(path);
  }
  expect(externalImports.sort()).toEqual([worker, popupIntegration]);
  expect(read('src/lib/messaging.ts')).not.toContain('ChatGptLocalScopeBinding');
  expect(read('src/lib/constants.ts')).not.toContain('ChatGptLocalScopeBinding');
  expect(manifest.permissions).toEqual([
    'storage',
    'downloads',
    'offscreen',
    'clipboardWrite',
    'scripting',
  ]);
  expect(JSON.stringify(manifest)).not.toContain('scope-binding');
});

it('ships disabled controls, an unchecked separate acknowledgement and exact EN/JA locale parity', () => {
  const html = read('src/popup/index.html');
  const { document } = new JSDOM(html).window;
  const panel = document.querySelector<HTMLElement>(
    '#chatgptLocalSlots #chatgptLocalScopeBinding'
  )!;
  expect(panel.hidden).toBe(true);
  expect(panel.querySelectorAll('button:disabled')).toHaveLength(4);
  const check = panel.querySelector<HTMLInputElement>('input[type=checkbox]')!;
  expect(check.disabled).toBe(true);
  expect(check.checked).toBe(false);
  expect(check.hasAttribute('checked')).toBe(false);
  expect(panel.querySelector('[role=status]')?.getAttribute('aria-live')).toBe('polite');
  const locale = (name: string) =>
    JSON.parse(read(`src/_locales/${name}/messages.json`)) as Record<
      string,
      { message: string; placeholders?: unknown }
    >;
  const en = locale('en');
  const ja = locale('ja');
  const keys = (dict: typeof en) =>
    Object.keys(dict)
      .filter(key => key.startsWith('chatgptBinding'))
      .sort();
  const used = new Set<string>();
  for (const element of panel.querySelectorAll('[data-i18n]')) {
    const key = element.getAttribute('data-i18n')!;
    expect(element.textContent?.trim().replace(/\s+/gu, ' '), key).toBe(en[key].message);
    used.add(key);
  }
  for (const [, key, fallback] of read(popup).matchAll(/\b(chatgptBinding\w+):\s*'([^']+)'/gu)) {
    expect(fallback, key).toBe(en[key].message);
    used.add(key);
  }
  expect([...used].sort()).toEqual(keys(en));
  expect(keys(ja)).toEqual(keys(en));
  for (const key of keys(en)) {
    expect(ja[key].message).toMatch(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
    expect(ja[key].placeholders).toEqual(en[key].placeholders);
  }
  for (const disclosure of [
    'durable local pseudonym',
    'across runs and installations',
    'guesses offline',
    'raw header value is not retained',
    'account/principal and response owner remain unresolved',
    'No sync, update discovery or automatic backup',
  ])
    expect(en.chatgptBindingHelp.message).toContain(disclosure);
});
