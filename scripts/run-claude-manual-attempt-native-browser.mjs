import console from 'node:console';
import process from 'node:process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { clearTimeout, setTimeout } from 'node:timers';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL, URL } from 'node:url';
import ts from 'typescript';
import { build } from 'vite';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const HARNESS = 'test/browser/claude-manual-attempt/';
const DOMAIN = 'src/claude-manual-attempt/';
const LIB = 'src/lib/';
const CSP =
  "default-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; img-src 'none'; base-uri 'none'; form-action 'none'";
const INVENTORY = Object.freeze(['index.html', 'manifest.json', 'runner.js']);
const SOURCE_CLOSURE = Object.freeze(
  [
    ...['fixture', 'runner', 'scenario'].map(name => HARNESS + name + '.ts'),
    ...['codec', 'database', 'storage'].map(name => DOMAIN + name + '.ts'),
    ...['account-slot-read-contract', 'archive-stage-contract', 'base64', 'types'].map(
      name => LIB + name + '.ts'
    ),
  ].sort()
);

function fail(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function isWithin(parent, child) {
  const path = relative(resolve(parent), resolve(child));
  return (
    path !== '' &&
    !isAbsolute(path) &&
    path !== '..' &&
    !path.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`)
  );
}

function safeOutputDirectory(directory) {
  const output = resolve(directory);
  if (!isWithin(tmpdir(), output) && !isWithin(resolve(ROOT, 'test-results'), output))
    fail('unsafe-output-directory');
  if (existsSync(output) && lstatSync(output).isSymbolicLink()) fail('unsafe-output-directory');
  return output;
}

function filesWithin(directory) {
  const output = [];
  function visit(current, prefix = '') {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name)
    )) {
      if (entry.isSymbolicLink()) fail('unexpected-output-symlink');
      const id = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(join(current, entry.name), id);
      else if (entry.isFile()) output.push(id);
      else fail('unexpected-output-entry');
    }
  }
  visit(directory);
  return output.sort();
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function manifestValue() {
  return {
    manifest_version: 3,
    name: 'Claude manual attempt native acceptance audit (test only)',
    version: '1.0.0',
    permissions: [],
    host_permissions: [],
    options_ui: { page: 'index.html', open_in_tab: true },
    content_security_policy: { extension_pages: CSP },
  };
}

function manifestBytes() {
  const bytes = readFileSync(resolve(ROOT, HARNESS, 'manifest.json'));
  if (JSON.stringify(JSON.parse(bytes.toString('utf8'))) !== JSON.stringify(manifestValue()))
    fail('unsafe-harness-manifest');
  return bytes;
}

function htmlBytes() {
  const bytes = readFileSync(resolve(ROOT, HARNESS, 'index.html'));
  const html = bytes.toString('utf8');
  if (
    /\b(?:href|action)\s*=|\bon\w+\s*=|<iframe\b|<style\b|https?:/iu.test(html) ||
    (html.match(/\bsrc\s*=/giu) ?? []).length !== 1 ||
    (html.match(/<script\b/giu) ?? []).length !== 1 ||
    !html.includes("connect-src 'none'") ||
    !html.includes('<script type="module" src="./runner.js"></script>')
  )
    fail('unsafe-harness-html');
  return bytes;
}

function inspectRunner(bundle) {
  if (/\b(?:https?|wss?):|sourceMappingURL|\bimport\s*\(/iu.test(bundle))
    fail('unexpected-runtime-authority');
  const source = ts.createSourceFile(
    'runner.js',
    bundle,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS
  );
  function visit(node) {
    if (
      ts.isImportDeclaration(node) ||
      (ts.isExportDeclaration(node) && node.moduleSpecifier) ||
      (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
    )
      fail('unexpected-runtime-import');
    ts.forEachChild(node, visit);
  }
  visit(source);
}

export function inspectClaudeManualAttemptBuild(directory) {
  const output = safeOutputDirectory(directory);
  if (JSON.stringify(filesWithin(output)) !== JSON.stringify(INVENTORY))
    fail('unexpected-build-inventory');
  for (const [file, expected] of [
    ['index.html', htmlBytes()],
    ['manifest.json', manifestBytes()],
  ]) {
    if (!readFileSync(resolve(output, file)).equals(expected)) fail('unexpected-static-output');
  }
  inspectRunner(readFileSync(resolve(output, 'runner.js'), 'utf8'));
  return {
    ok: true,
    source_modules: SOURCE_CLOSURE.length,
    files: INVENTORY.map(id => {
      const bytes = readFileSync(resolve(output, id));
      return { id, bytes: bytes.length, sha256: sha256(bytes) };
    }),
  };
}

export async function buildClaudeManualAttemptNativeBrowser(directory) {
  const output = safeOutputDirectory(directory);
  if (existsSync(output) && readdirSync(output).length) inspectClaudeManualAttemptBuild(output);
  const manifest = manifestBytes();
  const html = htmlBytes();
  mkdirSync(output, { recursive: true });
  await build({
    configFile: false,
    root: resolve(ROOT, HARNESS),
    publicDir: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'exact-claude-manual-attempt-closure',
        generateBundle(_options, bundle) {
          const actual = [...this.getModuleIds()]
            .map(file => relative(ROOT, file).replaceAll('\\', '/'))
            .sort();
          if (JSON.stringify(actual) !== JSON.stringify(SOURCE_CLOSURE))
            fail('unexpected-runtime-closure');
          const chunks = Object.values(bundle);
          const [entry] = chunks;
          if (
            chunks.length !== 1 ||
            entry.type !== 'chunk' ||
            entry.imports.length ||
            entry.dynamicImports.length
          )
            fail('unexpected-runtime-import');
        },
      },
    ],
    build: {
      lib: {
        entry: resolve(ROOT, HARNESS, 'runner.ts'),
        formats: ['es'],
        fileName: () => 'runner.js',
      },
      outDir: output,
      emptyOutDir: false,
      sourcemap: false,
      minify: false,
      target: 'es2022',
    },
  });
  const outputHtml = resolve(output, 'index.html');
  const outputManifest = resolve(output, 'manifest.json');
  writeFileSync(outputHtml, html);
  writeFileSync(outputManifest, manifest);
  return inspectClaudeManualAttemptBuild(output);
}

function delay(ms) {
  return new Promise(resolveDelay => setTimeout(resolveDelay, ms));
}

async function waitForDevTools(profile, child) {
  const activePortFile = join(profile, 'DevToolsActivePort');
  const until = Date.now() + 15000;
  while (Date.now() < until) {
    if (child.exitCode !== null || child.signalCode !== null) fail('browser-exited');
    if (existsSync(activePortFile)) {
      const [portText, browserPath] = readFileSync(activePortFile, 'utf8').trim().split(/\r?\n/u);
      const port = Number(portText);
      if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        !/^\/devtools\/browser\/[0-9a-f-]+$/u.test(browserPath)
      )
        fail('invalid-devtools-endpoint');
      return { port, browserPath };
    }
    await delay(50);
  }
  fail('browser-start-timeout');
}

class DevTools {
  #socket;
  #nextId = 0;
  #pending = new Map();

  constructor(socket) {
    this.#socket = socket;
    socket.addEventListener('message', event => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!message.id) return;
      const pending = this.#pending.get(message.id);
      if (!pending) return;
      this.#pending.delete(message.id);
      clearTimeout(pending.timer);
      if (message.error) pending.reject(new Error('devtools-command-failed'));
      else pending.resolve(message.result ?? {});
    });
    socket.addEventListener('close', () => {
      for (const pending of this.#pending.values()) {
        clearTimeout(pending.timer);
        pending.reject(new Error('devtools-closed'));
      }
      this.#pending.clear();
    });
  }

  static async connect(address) {
    const WebSocketClient = globalThis.WebSocket;
    if (typeof WebSocketClient !== 'function') fail('node-websocket-unavailable');
    const socket = new WebSocketClient(address);
    await new Promise((resolveOpen, reject) => {
      const timer = setTimeout(() => reject(new Error('devtools-connect-timeout')), 5000);
      socket.addEventListener(
        'open',
        () => {
          clearTimeout(timer);
          resolveOpen();
        },
        { once: true }
      );
      socket.addEventListener(
        'error',
        () => {
          clearTimeout(timer);
          reject(new Error('devtools-connect-failed'));
        },
        { once: true }
      );
    });
    return new DevTools(socket);
  }

  send(method, params = {}, sessionId) {
    const id = ++this.#nextId;
    return new Promise((resolveReply, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error('devtools-command-timeout'));
      }, 8000);
      this.#pending.set(id, { resolve: resolveReply, reject, timer });
      this.#socket.send(
        JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })
      );
    });
  }

  close() {
    this.#socket.close();
  }
}

async function waitForReceipt(devtools, sessionId) {
  const until = Date.now() + 30000;
  while (Date.now() < until) {
    const response = await devtools.send(
      'Runtime.evaluate',
      {
        expression: "document.querySelector('#result')?.textContent ?? ''",
        returnByValue: true,
      },
      sessionId
    );
    const value = response.result?.value;
    if (
      typeof value === 'string' &&
      value.startsWith('{"schema":"claude-manual-attempt-native-acceptance/2"')
    ) {
      let receipt;
      try {
        receipt = JSON.parse(value);
      } catch {
        fail('invalid-browser-receipt');
      }
      return receipt;
    }
    await delay(75);
  }
  fail('browser-scenario-timeout');
}

function checkReceipt(receipt) {
  const expectedKeys = [
    'schema',
    'ok',
    'control_channel',
    'control_channel_counted_as_page_network_calls',
    'page_network_calls',
    'row_ids',
    'pass_count',
    'timing_ms',
    'operation_rows',
    'lifetime_charge',
    'final_phase',
    'rejected_mutations',
    'permissions',
    'host_permissions',
    'residual_rows',
  ];
  if (JSON.stringify(Object.keys(receipt).sort()) !== JSON.stringify(expectedKeys.sort()))
    fail('receipt-field-boundary');
  if (
    receipt.schema !== 'claude-manual-attempt-native-acceptance/2' ||
    receipt.ok !== true ||
    receipt.control_channel !== 'loopback-devtools' ||
    receipt.control_channel_counted_as_page_network_calls !== false ||
    receipt.page_network_calls !== 0 ||
    JSON.stringify(receipt.row_ids) !== JSON.stringify(['claude-manual-attempt-row-001']) ||
    receipt.pass_count !== 9 ||
    !Number.isInteger(receipt.timing_ms) ||
    receipt.timing_ms < 1 ||
    receipt.operation_rows !== 1 ||
    receipt.lifetime_charge !== 1 ||
    receipt.final_phase !== 'unknown' ||
    receipt.rejected_mutations !== 6 ||
    receipt.permissions !== 0 ||
    receipt.host_permissions !== 0 ||
    receipt.residual_rows !== 0
  )
    fail('browser-scenario-failed');
}

function ensureContained(parent, target, prefix) {
  const parentReal = realpathSync(parent);
  const targetReal = realpathSync(target);
  if (
    !basename(targetReal).startsWith(prefix) ||
    !isWithin(parentReal, targetReal) ||
    lstatSync(targetReal).isSymbolicLink()
  )
    fail('unsafe-cleanup-target');
  return targetReal;
}

function cleanupDirectory(parent, directory, prefix) {
  if (!existsSync(directory)) return true;
  const target = ensureContained(parent, directory, prefix);
  rmSync(target, { recursive: true, force: false });
  if (existsSync(target)) fail('cleanup-incomplete');
  return true;
}

export async function runClaudeManualAttemptNativeBrowser() {
  const testResults = resolve(ROOT, 'test-results');
  mkdirSync(testResults, { recursive: true });
  const artifactRoot = mkdtempSync(join(testResults, 'claude-manual-attempt-native-'));
  const profile = mkdtempSync(join(tmpdir(), 'liska-claude-manual-attempt-profile-'));
  const pageBuild = join(artifactRoot, 'page');
  const browser = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  let child;
  let devtools;
  let targetId;
  let result;
  try {
    if (!existsSync(browser)) fail('chrome-binary-unavailable');
    await buildClaudeManualAttemptNativeBrowser(pageBuild);
    const pageUrl = pathToFileURL(join(pageBuild, 'index.html')).href;
    child = spawn(
      browser,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--disable-sync',
        '--disable-component-update',
        '--disable-default-apps',
        '--disable-extensions',
        '--allow-file-access-from-files',
        '--host-resolver-rules=MAP * ~NOTFOUND',
        '--remote-debugging-address=127.0.0.1',
        '--remote-debugging-port=0',
        '--remote-allow-origins=*',
        '--user-data-dir=' + profile,
        pageUrl,
      ],
      { windowsHide: true, stdio: 'ignore' }
    );
    const endpoint = await waitForDevTools(profile, child);
    devtools = await DevTools.connect(`ws://127.0.0.1:${endpoint.port}${endpoint.browserPath}`);
    const targets = await devtools.send('Target.getTargets');
    targetId = targets.targetInfos?.find(
      target => target.type === 'page' && target.url === pageUrl
    )?.targetId;
    if (!targetId) {
      const created = await devtools.send('Target.createTarget', { url: pageUrl });
      targetId = created.targetId;
    }
    const attached = await devtools.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });
    const sessionId = attached.sessionId;
    await devtools.send('Page.enable', {}, sessionId);
    await devtools.send('Runtime.enable', {}, sessionId);
    result = await waitForReceipt(devtools, sessionId);
    checkReceipt(result);
  } finally {
    if (devtools) {
      if (targetId) await devtools.send('Target.closeTarget', { targetId }).catch(() => {});
      await devtools.send('Browser.close').catch(() => {});
      devtools.close();
    }
    if (child && child.exitCode === null && child.signalCode === null) {
      await Promise.race([
        new Promise(resolveExit => child.once('exit', resolveExit)),
        delay(5000),
      ]);
      if (child.exitCode === null && child.signalCode === null) child.kill();
    }
    cleanupDirectory(tmpdir(), profile, 'liska-claude-manual-attempt-profile-');
    cleanupDirectory(testResults, artifactRoot, 'claude-manual-attempt-native-');
  }
  return result;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    console.log(JSON.stringify(await runClaudeManualAttemptNativeBrowser()));
  } catch (error) {
    console.error(
      JSON.stringify({ ok: false, failed: error?.code ?? 'native-browser-harness-failed' })
    );
    process.exitCode = 1;
  }
}
