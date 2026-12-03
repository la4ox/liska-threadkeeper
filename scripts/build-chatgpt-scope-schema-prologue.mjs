/** Prepend the bounded marker observers to the existing classic loader. */
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import { resolve } from 'node:path';
import { Script } from 'node:vm';
import ts from 'typescript';
import { build as viteBuild } from 'vite';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = resolve(ROOT, 'dist');
const SOURCE = resolve(ROOT, 'src/content/capture/chatgpt-scope-schema-observer.ts');
const GRAMMAR = resolve(ROOT, 'src/content/capture/chatgpt-request-grammar-observer.ts');
const HEADER_NAMES = resolve(
  ROOT,
  'src/content/capture/chatgpt-interactive-header-names-observer.ts'
);
const REQUEST_SCOPE = resolve(
  ROOT,
  'src/content/capture/chatgpt-interactive-request-scope-observer.ts'
);
const ASSET = /^assets\/chatgpt-document-start\.ts-loader-[A-Za-z0-9_-]+\.js$/;
const MODULE = /^\.\/chatgpt-document-start\.ts-[A-Za-z0-9_-]+\.js$/;
const DOTS = 'dots-schema-document-start.js';
export const CHATGPT_SCOPE_BIRTH_CLASSIC = 'src/content/capture/chatgpt-scope-schema-birth.iife.js';
const PREFIX = '/* liska-chatgpt-scope-schema-prologue/1 */\n';

class PrologueBuildError extends Error {}

function fail(code) {
  throw new PrologueBuildError(code);
}

function importsIn(code) {
  const source = ts.createSourceFile(
    'entry.js',
    code,
    ts.ScriptTarget.ESNext,
    true,
    ts.ScriptKind.JS
  );
  if (source.parseDiagnostics.length || ts.isExternalModule(source)) fail('not-classic-script');
  const imports = [];
  const visit = node => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      imports.push(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return imports;
}

async function compileMarker(sourcePath, name, entryPoint) {
  const output = await viteBuild({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      target: 'chrome111',
      minify: true,
      oxc: { keepNames: false },
      lib: {
        entry: sourcePath,
        formats: ['iife'],
        name,
        fileName: () => 'chatgpt-archive-tool-prologue.js',
      },
    },
  });
  const parts = (Array.isArray(output) ? output : [output]).flatMap(value => value.output);
  const part = parts[0];
  if (
    parts.length !== 1 ||
    part?.type !== 'chunk' ||
    !part.isEntry ||
    part.exports.length !== 1 ||
    part.exports[0] !== entryPoint
  ) {
    fail('unexpected-prologue-bundle');
  }
  if (importsIn(part.code).length) fail('async-prologue');
  return `${part.code}\nif (typeof window !== 'undefined' && ${name}.${entryPoint}(window).kind !== 'inert') return;\n`;
}

export async function compileChatGptScopeSchemaPrologue(sourcePath = SOURCE) {
  const scope = await compileMarker(
    sourcePath,
    'LiskaChatGptScopeSchemaPrologue',
    'startChatGptScopeSchemaProbe'
  );
  const grammar = await compileMarker(
    GRAMMAR,
    'LiskaChatGptRequestGrammarPrologue',
    'startChatGptRequestGrammarProbe'
  );
  const headerNames = await compileMarker(
    HEADER_NAMES,
    'LiskaChatGptInteractiveHeaderNamesPrologue',
    'startChatGptInteractiveHeaderNames'
  );
  const requestScope = await compileMarker(
    REQUEST_SCOPE,
    'LiskaChatGptInteractiveRequestScopePrologue',
    'startChatGptInteractiveRequestScope'
  );
  const start = `${PREFIX}(function () {\n'use strict';\n${scope}${grammar}${headerNames}${requestScope}`;
  new Script(`${start}})();\n`);
  return start;
}

function exactEntry(manifest) {
  if (!Array.isArray(manifest?.content_scripts)) fail('invalid-manifest');
  const entries = manifest.content_scripts.filter(
    entry =>
      entry.run_at === 'document_start' &&
      entry.world === 'MAIN' &&
      Array.isArray(entry.matches) &&
      entry.matches.includes('https://chatgpt.com/*')
  );
  const entry = entries[0];
  if (
    entries.length !== 1 ||
    JSON.stringify(entry.matches) !== '["https://chatgpt.com/*"]' ||
    !Array.isArray(entry.js) ||
    entry.js.length !== 2 ||
    !ASSET.test(entry.js[0]) ||
    entry.js[1] !== DOTS ||
    (entry.all_frames !== undefined && entry.all_frames !== false)
  ) {
    fail('unexpected-main-entry');
  }
  return entry;
}

function requireBuildFile(path) {
  if (!lstatSync(path).isFile()) fail('not-regular-build-file');
  return path;
}

function requireClassicBirthWitness(dist, manifest, main) {
  const candidates = manifest.content_scripts.filter(
    entry =>
      Array.isArray(entry.js) &&
      entry.js.some(path => typeof path === 'string' && path.includes('chatgpt-scope-schema-birth'))
  );
  const entry = candidates[0];
  if (
    candidates.length !== 1 ||
    JSON.stringify(entry.js) !== JSON.stringify([CHATGPT_SCOPE_BIRTH_CLASSIC]) ||
    entry.run_at !== 'document_start' ||
    entry.world !== 'ISOLATED' ||
    entry.all_frames !== false ||
    JSON.stringify(entry.matches) !== '["https://chatgpt.com/*"]' ||
    manifest.content_scripts.indexOf(entry) > manifest.content_scripts.indexOf(main)
  ) {
    fail('unexpected-birth-witness-entry');
  }
  const accessible = (manifest.web_accessible_resources ?? []).flatMap(
    entry => entry.resources ?? []
  );
  if (accessible.includes(CHATGPT_SCOPE_BIRTH_CLASSIC)) fail('birth-witness-public-resource');
  const code = readFileSync(requireBuildFile(resolve(dist, CHATGPT_SCOPE_BIRTH_CLASSIC)), 'utf8');
  if (
    importsIn(code).length ||
    /\b(?:async|await|Promise|setTimeout|queueMicrotask)\b/.test(code)
  ) {
    fail('async-birth-witness');
  }
  new Script(code, { filename: CHATGPT_SCOPE_BIRTH_CLASSIC });
}

export async function buildChatGptScopeSchemaPrologue(dist = DIST) {
  const manifest = JSON.parse(
    readFileSync(requireBuildFile(resolve(dist, 'manifest.json')), 'utf8')
  );
  const main = exactEntry(manifest);
  requireClassicBirthWitness(dist, manifest, main);
  const entry = main.js[0];
  requireBuildFile(resolve(dist, DOTS));
  if (!lstatSync(resolve(dist, 'assets')).isDirectory()) fail('not-regular-assets-directory');
  const path = requireBuildFile(resolve(dist, entry));
  const original = readFileSync(path, 'utf8');
  const start = await compileChatGptScopeSchemaPrologue();
  const end = '\n})();\n';
  const alreadyInstalled = original.startsWith(start) && original.endsWith(end);
  if (!alreadyInstalled && original.startsWith(PREFIX)) fail('prologue-version-conflict');
  const legacy = alreadyInstalled ? original.slice(start.length, -end.length) : original;
  const imports = importsIn(legacy);
  if (
    imports.length !== 1 ||
    !ts.isStringLiteralLike(imports[0]) ||
    !MODULE.test(imports[0].text)
  ) {
    fail('unexpected-legacy-loader');
  }
  requireBuildFile(resolve(dist, 'assets', imports[0].text));
  const next = `${start}${legacy}${end}`;
  new Script(next, { filename: entry });
  if (!alreadyInstalled) writeFileSync(path, next, 'utf8');
  return { ok: true, entry, addedBytes: Buffer.byteLength(start + end), alreadyInstalled };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  try {
    console.log(JSON.stringify(await buildChatGptScopeSchemaPrologue(process.argv[2])));
  } catch (error) {
    console.error(
      JSON.stringify({
        ok: false,
        code: error instanceof PrologueBuildError ? error.message : 'build-failed',
      })
    );
    process.exitCode = 1;
  }
}
