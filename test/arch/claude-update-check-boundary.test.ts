// @vitest-environment node
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';
const root = path.resolve(import.meta.dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const allowed: Record<string, string[]> = {
  background: [
    'claude-update-route',
    'catalog-popup-channel',
    'claude-update-check',
    'claude-candidate-witness',
    'claude-selected-baseline',
    'claude-account-collector-lifecycle',
    'claude-account-collector-projection',
    'claude-account-collector-page',
    'claude-list-probe',
  ],
  lib: [
    'account-slot-contract',
    'account-slot-read-contract',
    'claude-update-check-contract',
    'claude-candidate-contract',
    'claude-account-collector-contract',
    'claude-list-probe-contract',
    'existing-only-idb',
    'sha256',
    'slot-preview-contract',
  ],
  'account-catalog-owner': [
    'selected-reader',
    'codec',
    'inventory',
    'transaction',
    'database',
    'errors',
  ],
  'slot-execution-owner': ['reader', 'codec', 'transaction', 'database', 'errors'],
  'slot-preview': ['seed'],
  'archive/catalog': [
    'admission',
    'contracts',
    'conversation-key',
    'encode',
    'format',
    'safe-input',
  ],
  'update-discovery/claude': ['index', 'admission', 'contracts', 'compare', 'safe-data'],
  'claude-baseline': [
    'account-admission',
    'account-admission-contracts',
    'account-admission-snapshot',
    'contracts',
    'data',
    'enumeration',
    'scope',
  ],
};
describe('read-only sibling production boundary', () => {
  it('closes all imports at readers, existing /6 observation and pure comparison; no creator, scheduler, writer or export bridge', () => {
    const remaining = new Set(
      Object.entries(allowed).flatMap(([dir, names]) =>
        names.map(n => 'src/' + dir + '/' + n + '.ts')
      )
    );
    const visited = new Set<string>(),
      pending = ['src/background/claude-update-route.ts'];
    while (pending.length) {
      const file = pending.pop()!;
      if (visited.has(file)) continue;
      visited.add(file);
      expect(remaining.delete(file), file).toBe(true);
      const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
      function visit(node: ts.Node) {
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
          if (node.moduleSpecifier) {
            expect(ts.isStringLiteral(node.moduleSpecifier)).toBe(true);
            const ref = (node.moduleSpecifier as ts.StringLiteral).text;
            // The existing catalog codec shares only two erased capture types.
            if (
              ref === '../capture' &&
              ['src/archive/catalog/contracts.ts', 'src/archive/catalog/encode.ts'].includes(file)
            ) {
              expect(ts.isImportDeclaration(node) && node.importClause?.isTypeOnly).toBe(true);
              expect(node.getText(tree)).toContain('CaptureCompleteness, CaptureMethod');
              return;
            }
            expect(ref.startsWith('.'), file).toBe(true);
            const base = path.posix.join(path.posix.dirname(file), ref);
            pending.push(
              existsSync(path.join(root, base + '.ts')) ? base + '.ts' : base + '/index.ts'
            );
          }
        }
        if (ts.isCallExpression(node))
          expect(node.expression.getText(tree), file).not.toMatch(
            /^(?:import|require|eval|Function)$/u
          );
        ts.forEachChild(node, visit);
      }
      visit(tree);
    }
    expect([...remaining]).toEqual([]);
    const control = read('src/background/claude-update-check.ts');
    expect(control).toContain('session.pinned(collectClaudeAccountPages');
    expect(control).toContain('snapshotCollectorProjection(');
    expect(control).toContain('observeClaudeTerminalListPage(');
    expect(control).toContain('compareClaudeListTokens(');
    const readers = ['account-catalog-owner/selected-reader', 'slot-execution-owner/reader']
      .map(p => read('src/' + p + '.ts'))
      .join('\n');
    expect(control + readers).not.toMatch(
      /\b(?:savePausedBaseline|insertOrReconcile|createPausedClaude(?:SingleScope)?|collectClaudeAccountCatalog|captureClaudeDetail|exportConversation|fetch|readwrite|scheduler|alarms|reserve|appendDecision)\b|\.add\(|\.put\(|\.delete\(/u
    );
    const worker = read('src/background/service-worker.ts');
    expect(worker.indexOf('if (updateRoute !== undefined) return updateRoute;')).toBeLessThan(
      worker.indexOf('message = detachTransportGenerations')
    );
    expect(worker).toMatch(
      /routeClaudeUpdateCheck\(\s*message,\s*entryAction,\s*sender,\s*sendResponse,\s*catalogServices\s*\)/u
    );
  });
});
