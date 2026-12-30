// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';
const root = path.resolve(import.meta.dirname, '../..'),
  read = (file: string) => readFileSync(path.join(root, 'src', file + '.ts'), 'utf8');
const all = readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })
  .map(f => f.replaceAll('\\', '/'))
  .filter(f => f.endsWith('.ts'))
  .map(f => f.slice(0, -3));
function dependencies(file: string) {
  const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const edges: string[] = [];
  function visit(node: ts.Node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      !(ts.isImportDeclaration(node) ? node.importClause?.isTypeOnly : node.isTypeOnly)
    ) {
      const name = (node.moduleSpecifier as ts.StringLiteral).text;
      edges.push(path.posix.normalize(path.posix.join(path.posix.dirname(file), name)));
    }
    if (ts.isCallExpression(node))
      expect(node.expression.getText(tree)).not.toMatch(/^(?:import|require|eval|Function)$/u);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return edges;
}
it('allows the candidate writer only behind the distinct exact popup route, and nowhere in an observation, export, capture or consumer', () => {
  const allowed: Record<string, string[]> = {
    'background/claude-candidate-route': ['background/service-worker'],
    'background/claude-candidate-save': ['background/claude-candidate-route'],
    'claude-candidate-decision/storage': ['background/claude-candidate-save'],
    'claude-candidate-decision/codec': [
      'background/claude-candidate-save',
      'claude-candidate-decision/storage',
      'claude-manual-attempt/binding',
      'claude-manual-attempt/progress-inventory',
    ],
  };
  for (const [target, consumers] of Object.entries(allowed)) {
    const matches = all.filter(f => {
      const source = read(f);
      if (!source.includes(target.split('/').at(-1)!)) return false;
      return ts
        .preProcessFile(source)
        .importedFiles.some(ref => path.posix.join(path.posix.dirname(f), ref.fileName) === target);
    });
    expect(matches.sort(), target).toEqual(consumers.sort());
  }
  const closure = new Set<string>(),
    pending = ['background/claude-candidate-route'];
  while (pending.length) {
    const f = pending.pop()!;
    if (closure.has(f)) continue;
    closure.add(f);
    for (const e of dependencies(f)) pending.push(all.includes(e) ? e : e + '/index');
  }
  const grouped: Record<string, string[]> = {
    background: [
      'catalog-popup-channel',
      'claude-candidate-route',
      'claude-candidate-save',
      'claude-candidate-witness',
      'claude-selected-baseline',
    ],
    'claude-candidate-decision': ['codec', 'storage', 'errors'],
    'slot-execution-owner': ['reader', 'database', 'codec', 'transaction', 'errors'],
    'account-catalog-owner': [
      'selected-reader',
      'database',
      'inventory',
      'codec',
      'transaction',
      'errors',
    ],
    'slot-preview': ['seed'],
    'archive/catalog': [
      'admission',
      'contracts',
      'conversation-key',
      'encode',
      'format',
      'safe-input',
    ],
    'update-discovery/claude': ['compare', 'safe-data', 'contracts'],
    'claude-baseline': [
      'account-admission-contracts',
      'account-admission-snapshot',
      'contracts',
      'data',
      'enumeration',
      'scope',
    ],
    lib: [
      'account-slot-contract',
      'account-slot-read-contract',
      'claude-account-collector-contract',
      'claude-update-check-contract',
      'claude-candidate-contract',
      'existing-only-idb',
      'sha256',
      'slot-preview-contract',
    ],
  };
  expect([...closure].sort()).toEqual(
    Object.entries(grouped)
      .flatMap(([dir, names]) => names.map(n => dir + '/' + n))
      .sort()
  );
  const worker = read('background/service-worker');
  expect(worker.indexOf('if (candidateRoute !== undefined) return candidateRoute;')).toBeLessThan(
    worker.indexOf('message = detachTransportGenerations')
  );
  const storage = read('claude-candidate-decision/storage');
  expect(storage.match(/store\.add\(/gu)).toHaveLength(1);
  expect(storage).not.toMatch(
    /\.(?:put|delete|deleteDatabase|deleteObjectStore|createIndex|clear|update|fetch|sendMessage)\(/u
  );
});
