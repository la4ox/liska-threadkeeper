// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, it, expect } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
function runtimeClosure(entry: string) {
  const visited = new Set<string>(),
    pending = [entry];
  while (pending.length) {
    const file = pending.pop()!;
    if (visited.has(file)) continue;
    visited.add(file);
    const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node))
        expect(node.expression.getText(tree), file).not.toMatch(
          /^(?:import|require|eval|Function)$/u
        );
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        !(ts.isImportDeclaration(node) ? node.importClause?.isTypeOnly : node.isTypeOnly)
      ) {
        expect(ts.isStringLiteral(node.moduleSpecifier)).toBe(true);
        const reference = (node.moduleSpecifier as ts.StringLiteral).text;
        expect(reference.startsWith('.'), file).toBe(true);
        const base = path.posix.join(path.posix.dirname(file), reference);
        pending.push(existsSync(path.join(root, base + '.ts')) ? base + '.ts' : base + '/index.ts');
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
  }
  return [...visited].sort();
}
describe('slot-bound preview production boundary', () => {
  it('admits only the storage owner and pure catalog/identity validation, never owner/2 or execution', () => {
    const modules = (prefix: string, names: string[]) =>
      names.map(name => 'src/' + prefix + '/' + name + '.ts');
    expect(runtimeClosure('src/background/slot-preview-route.ts')).toEqual(
      [
        'src/background/slot-preview-route.ts',
        'src/slot-preview/seed.ts',
        ...modules('lib', [
          'account-slot-read-contract',
          'slot-preview-contract',
          'slot-save-contract',
          'sha256',
          'existing-only-idb',
        ]),
        ...modules('slot-execution-owner', [
          'codec',
          'errors',
          'database',
          'transaction',
          'index',
          'reader',
        ]),
        ...modules('account-catalog-owner', [
          'index',
          'codec',
          'database',
          'inventory',
          'errors',
          'transaction',
        ]),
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
      ].sort()
    );
    expect(runtimeClosure('src/snapshot-catalog/slot-preview.ts')).toEqual(
      [
        'src/snapshot-catalog/slot-preview.ts',
        'src/snapshot-catalog/text.ts',
        ...modules('lib', [
          'account-slot-read-contract',
          'slot-preview-contract',
          'slot-save-contract',
        ]),
      ].sort()
    );
    const route = read('src/background/slot-preview-route.ts');
    expect([...route.matchAll(/\bdb\.(\w+)\(/gu)].map(m => m[1]).sort()).toEqual([
      'close',
      'listOwners',
      'listSlots',
    ]);
    expect(route).toContain('db.listOwners(request.slotId)');
    expect(route).toMatch(/finally\s*\{\s*await db\.close\(\)/u);
    expect(route + read('src/slot-preview/seed.ts')).not.toMatch(
      /\b(?:createObjectStore|createPausedClaude|fetch|dispatch|reserve|deleteDatabase|downloads|tabs|alarms|scripting|readwrite|scheduler)\b/u
    );
    const worker = read('src/background/service-worker.ts');
    expect(worker).toContain('if (slotPreview !== undefined) return slotPreview;');
    expect(worker.indexOf('const slotPreview = routeSlotPreview')).toBeLessThan(
      worker.indexOf('message = detachTransportGenerations')
    );
  });
  it('allows only the private route to enter the isolated insert-only domain', () => {
    const files = readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })
      .map(f => f.replaceAll('\\', '/'))
      .filter(f => f.endsWith('.ts'));
    const consumers = files.filter(
      f =>
        !f.startsWith('slot-execution-owner/') &&
        /(?:from |import\()[^\n]*['"][^'"]*slot-execution-owner/u.test(read('src/' + f))
    );
    expect(consumers.sort()).toEqual([
      'background/claude-candidate-save.ts',
      'background/claude-selected-baseline.ts',
      'background/claude-update-check.ts',
      'background/slot-preview-route.ts',
      'claude-manual-attempt/progress.ts',
      'claude-manual-attempt/source.ts',
      'claude-owner-recovery/absence.ts',
      'claude-owner-recovery/capsule.ts',
      'claude-owner-recovery/prepare.ts',
    ]);
    for (const name of ['absence', 'capsule', 'prepare'])
      expect(
        read('src/claude-owner-recovery/' + name + '.ts').match(
          /from '[^']*slot-execution-owner[^']*'/gu
        )
      ).toEqual([
        `from '../slot-execution-owner/${name === 'prepare' ? 'recovery-reader' : 'codec'}'`,
      ]);
    expect(
      read('src/claude-manual-attempt/source.ts').match(/from '[^']*slot-execution-owner[^']*'/gu)
    ).toEqual(["from '../slot-execution-owner/reader'"]);
    expect(
      read('src/claude-manual-attempt/progress.ts').match(/from '[^']*slot-execution-owner[^']*'/gu)
    ).toEqual(["from '../slot-execution-owner/recovery-reader'"]);
    for (const name of ['claude-update-check', 'claude-selected-baseline', 'claude-candidate-save'])
      expect(
        read('src/background/' + name + '.ts').match(/from '[^']*slot-execution-owner[^']*'/gu)
      ).toEqual(["from '../slot-execution-owner/reader'"]);
    const storage = files
      .filter(f => f.startsWith('slot-execution-owner/'))
      .map(f => read('src/' + f))
      .join('\n');
    expect(storage.match(/\.add\(/gu)).toHaveLength(1);
    expect(storage.match(/\.delete\(/gu)).toHaveLength(1);
    expect(storage).toContain('this.pending.delete(session.outcome)');
    expect(storage).not.toMatch(
      /\.(?:put|update|clear|deleteDatabase|deleteObjectStore|createIndex|fetch|sendMessage|dispatch|reserve)\s*\(/u
    );
    const route = read('src/background/slot-preview-route.ts');
    expect(route.match(/savePausedBaseline\(/gu)).toHaveLength(1);
    expect(route).toMatch(
      /if \(request\.action === SAVE_PAUSED_SLOT\) \{\s*const \{\s*kind,\s*view\s*\} = await savePausedBaseline\(/u
    );
  });
});
