import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';

const read = (path: string) => readFileSync(path, 'utf8');
const contract = 'src/lib/chatgpt-local-slot-contract.ts';
const popup = 'src/popup/chatgpt-local-slots.ts';
const popupIntegration = 'src/popup/chatgpt-local-slot-controls.ts';
const route = 'src/background/chatgpt-local-slots-route.ts';
const storage = 'src/chatgpt-local-slots';
const actions = ['listChatGptLocalSlots', 'createChatGptLocalSlot', 'renameChatGptLocalSlot'];

function imports(file: string) {
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const specifiers: string[] = [];
  function visit(node: ts.Node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    }
    expect(
      [ts.SyntaxKind.ImportKeyword, ts.SyntaxKind.ImportEqualsDeclaration].includes(node.kind)
    ).toBe(false);
    if (ts.isCallExpression(node))
      expect(node.expression.getText(ast)).not.toMatch(
        /^(?:require|fetch|eval|importScripts|chrome\.tabs\.\w+)$/u
      );
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return specifiers.sort();
}

it('keeps the isolated registry, popup and route on a closed import allowlist', () => {
  expect(readdirSync(storage).sort()).toEqual([
    'codec.ts',
    'database.ts',
    'registry.ts',
    'transaction.ts',
  ]);
  const allowed = {
    [contract]: ['./account-slot-read-contract'],
    [`${storage}/codec.ts`]: ['../lib/chatgpt-local-slot-contract'],
    [`${storage}/database.ts`]: ['../lib/chatgpt-local-slot-contract'],
    [`${storage}/registry.ts`]: [
      '../lib/chatgpt-local-slot-contract',
      './codec',
      './database',
      './transaction',
    ],
    [`${storage}/transaction.ts`]: ['../lib/chatgpt-local-slot-contract', './codec', './database'],
    [route]: [
      '../chatgpt-local-slots/registry',
      '../lib/chatgpt-local-slot-contract',
      './catalog-popup-channel',
      './chatgpt-local-mutation-flight',
    ],
    [popup]: ['../lib/chatgpt-local-slot-contract', '../lib/i18n'],
    [popupIntegration]: ['./chatgpt-local-scope-binding', './chatgpt-local-slots'],
  };
  for (const [file, specifiers] of Object.entries(allowed))
    expect(imports(file), file).toEqual(specifiers.sort());
  expect(read(contract)).toMatch(
    /import\s*\{\s*collectorFields,\s*validSlotLabel\s*\}\s*from '\.\/account-slot-read-contract'/u
  );
  expect(imports('src/lib/account-slot-read-contract.ts')).toEqual([]);
  expect(imports('src/background/catalog-popup-channel.ts')).toEqual([]);
  expect(imports('src/lib/i18n.ts')).toEqual([]);
});

it('routes the three closed actions on the original descriptor, with live local popup senders only', () => {
  const worker = read('src/background/service-worker.ts');
  const boundary = worker.indexOf(
    "const entryAction = readOwnPropertyDescriptor(message, 'action');"
  );
  const dispatch = worker.indexOf(
    'routeChatGptLocalSlots(message, entryAction, sender, sendResponse)'
  );
  const detach = worker.indexOf('message = detachTransportGenerations');
  expect(boundary).toBeGreaterThan(0);
  expect(dispatch).toBeGreaterThan(boundary);
  expect(detach).toBeGreaterThan(dispatch);
  expect(read(route)).toContain('exactPopup(sender)');
  for (const action of actions) {
    expect(read(popup)).toContain(`action: '${action}'`);
    expect(read('src/lib/constants.ts')).not.toContain(action);
    expect(read('src/lib/messaging.ts')).not.toContain(action);
  }
});

it('adds no extension permission or ChatGPT slot route to the manifest', () => {
  const manifest = JSON.parse(read('src/manifest.json'));
  expect(manifest.permissions).toEqual([
    'storage',
    'downloads',
    'offscreen',
    'clipboardWrite',
    'scripting',
  ]);
  expect(JSON.stringify(manifest)).not.toContain('local-slots');
});

it('has matching shipped and English fallback strings, with no hidden account claims in Settings', () => {
  const locales = ['en', 'ja'].map(
    locale =>
      JSON.parse(read(`src/_locales/${locale}/messages.json`)) as Record<
        string,
        { message: string }
      >
  );
  const [en, ja] = locales;
  const markup = read('src/popup/index.html').match(
    /<section class="section" id="chatgptLocalSlots"[\s\S]*?<\/section>/u
  )?.[0];
  expect(markup).toBeDefined();
  const used = new Set<string>();
  for (const [, key, fallback] of markup!.matchAll(
    /data-i18n="(chatgptSlots\w+)"[^>]*>([^<]+)</gu
  )) {
    used.add(key);
    expect(fallback.trim().replace(/\s+/gu, ' '), key).toBe(en[key].message);
  }
  for (const [, key, fallback] of read(popup).matchAll(/\b(chatgptSlots\w+):\s*'([^']+)'/gu)) {
    used.add(key);
    expect(fallback, key).toBe(en[key].message);
  }
  expect([...used].sort()).toEqual(
    Object.keys(en)
      .filter(key => key.startsWith('chatgptSlots'))
      .sort()
  );
  for (const key of used) expect(ja[key]?.message.trim(), key).toBeTruthy();
});
