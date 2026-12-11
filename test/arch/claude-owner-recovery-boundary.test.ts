// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { RECOVERY_PAGE } from '../../src/claude-owner-recovery/contract';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const folder = 'src/claude-owner-recovery/';
const route = 'src/background/claude-owner-recovery-route.ts';
const reader = 'src/lib/readonly-existing-idb.ts';
const resolve = (from: string, imported: string) => {
  expect(imported.startsWith('.'), from).toBe(true);
  const file = path.posix.join(path.posix.dirname(from), imported);
  return existsSync(path.join(root, file + '.ts')) ? file + '.ts' : file + '/index.ts';
};

function closure(entry: string) {
  const seen = new Set<string>();
  function visit(file: string) {
    if (seen.has(file)) return;
    seen.add(file);
    const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
    function walk(node: ts.Node) {
      if (ts.isCallExpression(node))
        expect(node.expression.getText(tree), file).not.toMatch(
          /^(?:import|require|eval|Function)$/u
        );
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        !(ts.isImportDeclaration(node) ? node.importClause?.isTypeOnly : node.isTypeOnly)
      ) {
        expect(ts.isStringLiteral(node.moduleSpecifier), file).toBe(true);
        visit(resolve(file, (node.moduleSpecifier as ts.StringLiteral).text));
      }
      ts.forEachChild(node, walk);
    }
    walk(tree);
  }
  visit(entry);
  return [...seen].sort();
}

const modules = (prefix: string, names: string[]) => names.map(name => `src/${prefix}/${name}.ts`);
const common = [
  ...modules('claude-owner-recovery', ['capsule', 'contract']),
  ...modules('lib', [
    'account-slot-read-contract',
    'readonly-existing-idb',
    'sha256',
    'slot-preview-contract',
  ]),
  ...modules('account-catalog-owner', ['codec', 'errors', 'inventory', 'recovery-reader']),
  ...modules('slot-execution-owner', ['codec', 'errors']),
  ...modules('slot-preview', ['seed']),
  ...modules('archive/catalog', [
    'admission',
    'contracts',
    'conversation-key',
    'encode',
    'format',
    'safe-input',
  ]),
  ...modules('claude-baseline', [
    'account-admission-contracts',
    'account-admission-snapshot',
    'contracts',
    'data',
    'enumeration',
    'scope',
  ]),
];

describe('isolated Claude owner recovery export', () => {
  it('pins exact runtime closures with no access to provider, scheduler or write-capable modules', () => {
    const pageClosure = [
      ...common,
      ...modules('claude-owner-recovery', ['app', 'download', 'entry']),
    ].sort();
    const routeClosure = [
      ...common,
      route,
      ...modules('claude-owner-recovery', ['absence', 'prepare']),
      ...modules('slot-execution-owner', ['recovery-reader']),
    ].sort();
    expect(closure(folder + 'entry.ts')).toEqual(pageClosure);
    expect(closure(route)).toEqual(routeClosure);
    for (const file of new Set([...pageClosure, ...routeClosure])) {
      expect(read(file), file).not.toMatch(
        /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(|\.(?:createObjectStore|createIndex|deleteObjectStore|deleteDatabase|put|update)\s*\(|['"]readwrite['"]/u
      );
    }
    expect(read(reader)).toContain("database.transaction([...names], 'readonly')");
    expect(routeClosure.join(' ')).not.toContain('download');
    expect(pageClosure.join(' ')).not.toContain('claude-owner-recovery/prepare');
  });

  it('owns its exact runtime route and private metadata never has another consumer', () => {
    const worker = read('src/background/service-worker.ts');
    expect(worker.match(/\brouteClaudeOwnerRecovery\(/gu)).toHaveLength(1);
    expect(worker.indexOf('if (recovery !== undefined) return recovery;')).toBeLessThan(
      worker.indexOf('message = detachTransportGenerations')
    );
    const source = readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })
      .map(file => file.replaceAll('\\', '/'))
      .filter(file => file.endsWith('.ts'))
      .map(file => 'src/' + file);
    expect(source.filter(file => read(file).includes('prepareClaudeOwnerRecoveryCapsule'))).toEqual(
      [folder + 'contract.ts']
    );
    expect(
      source
        .filter(file => !file.startsWith(folder) && read(file).includes('claude-owner-recovery/'))
        .sort()
    ).toEqual([route]);
  });

  it('uses only private static extension navigation with the complete locale pair', () => {
    const html = read(RECOVERY_PAGE);
    expect(html).toContain("connect-src 'none'");
    expect(html).toContain("form-action 'none'");
    expect(html).not.toMatch(/<form\b|(?:src|href)=["'](?:https?:|\/\/)/u);
    expect(read('src/popup/index.html')).toMatch(
      /class="section archive-tools"[\s\S]*href="\.\.\/claude-owner-recovery\/claude-owner-recovery\.html"\s+target="_blank"\s+rel="noopener"/u
    );
    expect(read('vite.config.ts')).toContain(RECOVERY_PAGE);
    expect(read('src/manifest.json')).not.toContain('claude-owner-recovery');
    const strings = new Set([
      ...[...html.matchAll(/data-i18n="(recovery_\w+)"/gu)].map(match => match[1]),
      ...[...read(folder + 'app.ts').matchAll(/^\s*(recovery_\w+):/gmu)].map(match => match[1]),
      'recovery_linkHelp',
    ]);
    for (const locale of ['en', 'ja']) {
      const translations = JSON.parse(read(`src/_locales/${locale}/messages.json`));
      expect(
        Object.keys(translations)
          .filter(key => key.startsWith('recovery_'))
          .sort()
      ).toEqual([...strings].sort());
      for (const key of strings) expect(translations[key].message, `${locale}:${key}`).toBeTruthy();
    }
  });
});
