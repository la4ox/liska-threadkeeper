/**
 * Fitness function: no vestigial message actions.
 *
 * VALID_MESSAGE_ACTIONS (src/lib/constants.ts) is the whitelist the background
 * worker accepts. Every whitelisted action must have at least one live sender
 * in the client layers (src/content/, src/popup/) — an action with handlers
 * and validation but no sender is dead surface that still carries security
 * review weight (see the saveToObsidian/getExistingFile removal, analysis
 * 2026-07-04).
 *
 * Senders are detected as `action: '<name>'` object literals, the only form
 * used with sendMessage() in this codebase.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  EXPORT_CONTROL_ACTIONS,
  EXPORT_DURABLE_ACTIONS,
  EXPORT_PREPARATION_ACTIONS,
} from '../../src/lib/export-operation-contract';
import {
  TEXT_PREVIEW_CAPTURE_ACTIONS,
  TEXT_PREVIEW_CONTENT_ACTIONS,
  TEXT_PREVIEW_CONTROL_ACTIONS,
  TEXT_PREVIEW_PAGE_ACTIONS,
  TEXT_PREVIEW_UI_ACTIONS,
} from '../../src/lib/text-preview-contract';

const root = path.resolve(import.meta.dirname, '../..');
const read = (rel: string): string => fs.readFileSync(path.join(root, rel), 'utf-8');

/** Collect all .ts sources under a directory, recursively. */
function collectSources(rel: string): string[] {
  const abs = path.join(root, rel);
  const out: string[] = [];
  for (const entry of fs.readdirSync(abs, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && entry.name.endsWith('.ts')) {
      out.push(fs.readFileSync(path.join(entry.parentPath, entry.name), 'utf-8'));
    }
  }
  return out;
}

// Extract the whitelist from constants.ts without importing chrome-flavored code.
const constantsSource = read('src/lib/constants.ts');
const whitelistMatch = constantsSource.match(/VALID_MESSAGE_ACTIONS\s*=\s*\[([^\]]+)\]/);
if (!whitelistMatch) {
  throw new Error('VALID_MESSAGE_ACTIONS not found in src/lib/constants.ts');
}
const actions = [...whitelistMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

const clientSources = [...collectSources('src/content'), ...collectSources('src/popup')];

describe('architecture: message actions have live senders', () => {
  it.each([...EXPORT_CONTROL_ACTIONS])(
    'control action "%s" has a live content/popup sender',
    action => {
      expect(clientSources.some(source => new RegExp(`action:\\s*'${action}'`).test(source))).toBe(
        true
      );
    }
  );
  it('covers every provider privileged dispatch family with operation authority', () => {
    const publicActions = new Set([
      'getSettings',
      'saveSettings',
      'updateOutputOptions',
      'testConnection',
      'probeDotsSchema',
      'probeClaudeLists',
      'collectClaudeAccountCatalog',
      'checkClaudeUpdates',
      'recordClaudeCandidateOnly',
      'adoptLegacyClaudeCatalog',
      'listAccountCatalogSlots',
      'abortStagedArchiveArtifact',
      'abortStagedBinaryAsset',
    ]);
    expect(
      actions.filter(
        action =>
          !publicActions.has(action) &&
          !EXPORT_DURABLE_ACTIONS.has(action) &&
          !EXPORT_PREPARATION_ACTIONS.has(action)
      )
    ).toEqual([]);
  });
  it('extracts a non-empty whitelist', () => {
    expect(actions.length).toBeGreaterThan(0);
  });

  it.each(actions)('action "%s" is sent by at least one client', action => {
    const sender = new RegExp(`action:\\s*'${action}'`);
    const hasSender = clientSources.some(src => sender.test(src));
    expect(
      hasSender,
      `"${action}" is whitelisted in VALID_MESSAGE_ACTIONS but no client in ` +
        `src/content/ or src/popup/ sends it — remove the action or its whitelist entry`
    ).toBe(true);
  });

  it.each([...TEXT_PREVIEW_CONTENT_ACTIONS])(
    'preview content action "%s" has a live content sender',
    action => {
      expect(
        collectSources('src/content').some(source =>
          new RegExp(`action:\\s*'${action}'`).test(source)
        )
      ).toBe(true);
    }
  );

  it('keeps the preview capability inventory disjoint from durable export actions', () => {
    expect(
      [...TEXT_PREVIEW_CAPTURE_ACTIONS].filter(action => EXPORT_DURABLE_ACTIONS.has(action))
    ).toEqual([]);
  });

  it('assigns every preview control action to an explicit sender role', () => {
    const inventoried = new Set([
      ...TEXT_PREVIEW_CONTENT_ACTIONS,
      ...TEXT_PREVIEW_UI_ACTIONS,
      ...TEXT_PREVIEW_PAGE_ACTIONS,
    ]);
    expect([...TEXT_PREVIEW_CONTROL_ACTIONS].filter(action => !inventoried.has(action))).toEqual(
      []
    );
  });
});
