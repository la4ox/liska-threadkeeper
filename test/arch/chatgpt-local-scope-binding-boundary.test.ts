// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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

it('keeps the dormant popup compatibility route exact and binding storage provider-free', () => {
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
    [popupIntegration]: ['./chatgpt-local-slots'],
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
  for (const file of [route, popupIntegration, contract, main])
    expect(read(file), file).not.toMatch(forbidden);
  const externalImports: string[] = [];
  for (const file of readdirSync('src', { recursive: true, withFileTypes: true })) {
    const path = join(file.parentPath, file.name).replaceAll('\\', '/');
    if (
      !file.isFile() ||
      !path.endsWith('.ts') ||
      path.startsWith(storeDir + '/') ||
      path === orchestrator ||
      path === route
    )
      continue;
    if (/from [^;]*chatgpt-local-scope-bindings?\b/u.test(read(path))) externalImports.push(path);
  }
  // The offline recovery reader and verifier use only the canonical byte codec.
  // Neither receives mutation functions, live evidence or public messaging.
  expect(externalImports.sort()).toEqual([
    'src/background/backup-center-custody.ts',
    'src/background/backup-center-route.ts',
    worker,
    'src/backup-center/controller.ts',
    'src/chatgpt-scope-recovery/capsule.ts',
    'src/chatgpt-scope-recovery/reader.ts',
    'src/lib/backup-center-contract.ts',
  ]);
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

it('restricts private recovery preparation to the read-only storage and codec boundary', () => {
  const root = 'src/chatgpt-scope-recovery/';
  const common = [
    '../chatgpt-local-scope-bindings/codec',
    '../chatgpt-local-slots/codec',
    '../lib/chatgpt-local-slot-contract',
  ];
  const allowed = {
    'reader.ts': [...common, '../lib/readonly-existing-idb'],
    'capsule.ts': [...common, '../lib/sha256'],
    'prepare.ts': [
      '../background/chatgpt-local-mutation-flight',
      '../chatgpt-local-slots/codec',
      '../lib/chatgpt-local-slot-contract',
      '../lib/readonly-existing-idb',
      './reader',
      './protocol',
      './capsule',
    ],
  };
  for (const [file, boundaries] of Object.entries(allowed)) {
    expect(imports(root + file)).toEqual(boundaries.sort());
    expect(read(root + file)).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(|\bchrome\.|\bconsole\.|\b(?:localStorage|sessionStorage)\b|\.(?:open|put|add|delete|update|deleteDatabase|createObjectStore)\s*\(|['"]readwrite['"]/u
    );
  }
});

it('ships the Backup Center launcher and slot editor, never the older association panel', () => {
  const html = read('src/popup/index.html');
  const { document } = new JSDOM(html).window;
  const slots = document.querySelector('#chatgptLocalSlots')!;
  expect([...slots.querySelectorAll('button')].map(button => button.id)).toEqual([
    'openBackupCenter',
    'chatgptLocalSlotCreate',
    'chatgptLocalSlotRename',
    'chatgptLocalSlotRefresh',
  ]);
  expect(slots.querySelector('[data-i18n="backupCenter_openHelp"]')?.textContent).toContain(
    'local request-scope association'
  );
  for (const file of [
    'src/popup/index.html',
    'src/_locales/en/messages.json',
    'src/_locales/ja/messages.json',
  ])
    expect(read(file), file).not.toMatch(
      /chatgptBinding|chatgptLocalScopeBinding|Prepare retention|保存を準備/u
    );
  expect(existsSync('src/popup/chatgpt-local-scope-binding.ts')).toBe(false);
});
