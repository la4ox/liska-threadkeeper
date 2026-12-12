// @vitest-environment node
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import manifest from '../../src/manifest.json';
import en from '../../src/_locales/en/messages.json';
import ja from '../../src/_locales/ja/messages.json';

const read = (file: string) => readFileSync(file, 'utf8');
const index = 'src/backup-center/index.html';
const launcher = 'src/popup/backup-center-launcher.ts';
const route = 'src/background/backup-center-route.ts';
const custody = 'src/background/backup-center-custody.ts';
const entry = 'src/backup-center/index.ts';
const controller = 'src/backup-center/controller.ts';
const lifetime = 'src/backup-center/lifetime.ts';

describe('Backup Center build and privilege boundary', () => {
  it('ships a standalone, CSP-closed page, not a manifest page or web-accessible resource', () => {
    const { document } = new JSDOM(read(index)).window;
    const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')!;
    expect(csp.getAttribute('content')?.split('; ')).toEqual([
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "connect-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "object-src 'none'",
      "frame-src 'none'",
    ]);
    expect(document.querySelectorAll('script')).toHaveLength(1);
    expect(document.querySelector('script')?.getAttribute('src')).toBe('./index.ts');
    expect(document.querySelector('script')?.textContent?.trim()).toBe('');
    expect(document.querySelectorAll('form, iframe, style, a, [onclick]')).toHaveLength(0);
    expect(
      document.querySelectorAll('button:disabled, input:disabled, select:disabled')
    ).toHaveLength(6);
    expect(document.querySelector('input')?.checked).toBe(false);
    expect(document.querySelector('[role=status]')?.getAttribute('aria-live')).toBe('polite');
    expect(read('vite.config.ts')).toContain(
      `backupCenter: resolve(import.meta.dirname, '${index}')`
    );
    expect(JSON.stringify(manifest)).not.toMatch(/backup-center|BackupCenter/u);
  });

  it('ships the trusted popup launcher and removes the launch URL before runtime calls', () => {
    const d = new JSDOM(read('src/popup/index.html')).window.document;
    expect(
      d.querySelector<HTMLButtonElement>('#chatgptLocalSlots #openBackupCenter')?.disabled
    ).toBe(true);
    expect(read('src/popup/app.ts')).toContain('setupBackupCenterLauncher(');
    expect(read(launcher)).toMatch(/if \(!event\.isTrusted \|\| busy\) return/u);
    expect(read(launcher)).toMatch(
      /url: chrome\.runtime\.getURL\(BACKUP_CENTER_PATH\) \+ backupLaunchFragment\(source\)/u
    );
    const raw = read(entry);
    expect(raw).toContain("history.replaceState(null, '', canonical)");
    expect(raw).toContain('void init(consumeLaunch());');
    expect(raw).toContain('wasDiscarded');
  });

  it('projects only fixed status and labels to the DOM, with no generic transport or persistent page custody', () => {
    for (const file of [index, entry, launcher, controller, lifetime]) {
      expect(read(file), file).not.toMatch(
        /\bdigest\b|\bscopeKey\b|\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|chrome\.(?:storage|downloads|cookies|alarms)|localStorage|sessionStorage|indexedDB|clipboard|\.innerHTML\b|\.connect\s*\(|console\.|lib\/messaging/u
      );
    }
    expect(read(controller)).toContain('#capsule?: BackupCapsule');
    expect(read(entry)).not.toMatch(/BackupCapsule|\.capsule|\.nonce|\.runId|\.documentId/u);
    const worker = read('src/background/service-worker.ts');
    const dispatch = worker.indexOf('const backupCenter = routeBackupCenter(');
    expect(dispatch).toBeGreaterThan(
      worker.indexOf("readOwnPropertyDescriptor(message, 'action')")
    );
    expect(dispatch).toBeLessThan(worker.indexOf('message = detachTransportGenerations('));
    for (const file of [route, custody]) {
      expect(read(file), file).not.toMatch(
        /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(|chrome\.(?:scripting|alarms|downloads|cookies|storage\.(?:local|sync))|localStorage|sessionStorage|console\.|from .*scheduler|from .*update-check|from .*export/u
      );
    }
    for (const file of [
      'src/background/chatgpt-interactive-request-scope-route.ts',
      'src/background/chatgpt-local-scope-binding-route.ts',
      'src/popup/chatgpt-interactive-request-scope-tool.ts',
      'src/lib/messaging.ts',
    ])
      expect(read(file), file).not.toMatch(
        /BackupCapsule|backup-center-contract|backup-center-custody/u
      );
  });

  it('keeps exact localization parity and all privacy disclosures visible', () => {
    const localized = (locale: typeof en | typeof ja) =>
      Object.keys(locale)
        .filter(key => key.startsWith('backupCenter_'))
        .sort();
    expect(localized(en)).toEqual(localized(ja));
    for (const key of localized(ja))
      expect(ja[key as keyof typeof ja].message).toMatch(
        /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u
      );
    const { document } = new JSDOM(read(index)).window;
    for (const node of document.querySelectorAll('[data-i18n]')) {
      const key = node.getAttribute('data-i18n') as keyof typeof en;
      expect(node.textContent?.trim().replace(/\s+/gu, ' ')).toBe(en[key].message);
    }
    for (const phrase of [
      'in memory',
      'durable local pseudonym',
      'across runs and installations',
      'guesses offline',
      'raw header is not retained',
      'identity and response owner remain unresolved',
      'does not authorize backup, updates, export or sync',
    ])
      expect(en.backupCenter_disclosure.message).toContain(phrase);
  });
});
