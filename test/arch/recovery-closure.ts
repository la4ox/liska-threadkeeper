import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const resolve = (from: string, imported: string) => {
  expect(imported.startsWith('.'), from).toBe(true);
  const file = path.posix.join(path.posix.dirname(from), imported);
  return existsSync(path.join(root, file + '.ts')) ? file + '.ts' : file + '/index.ts';
};

export function closure(entry: string) {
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

export const modules = (prefix: string, names: string[]) =>
  names.map(name => `src/${prefix}/${name}.ts`);
