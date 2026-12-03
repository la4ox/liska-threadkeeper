// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildClaudeManualAttemptNativeBrowser,
  inspectClaudeManualAttemptBuild,
} from '../../scripts/run-claude-manual-attempt-native-browser.mjs';
import { rejectedMutationIds } from '../browser/claude-manual-attempt/scenario';

describe('Claude manual attempt native browser acceptance package', () => {
  it('builds the same exact zero-permission, network-denied source closure twice', async () => {
    const output = mkdtempSync(join(tmpdir(), 'liska-claude-manual-build-'));
    try {
      const first = await buildClaudeManualAttemptNativeBrowser(output);
      const second = await buildClaudeManualAttemptNativeBrowser(output);
      expect(second).toEqual(first);
      expect(inspectClaudeManualAttemptBuild(output)).toEqual(first);
      expect(first.source_modules).toBe(10);
      expect(first.files.map((file: { id: string }) => file.id)).toEqual([
        'index.html',
        'manifest.json',
        'runner.js',
      ]);
      const manifest = JSON.parse(readFileSync(join(output, 'manifest.json'), 'utf8'));
      expect(manifest.permissions).toEqual([]);
      expect(manifest.host_permissions).toEqual([]);
      expect(manifest.content_security_policy.extension_pages).toContain("connect-src 'none'");
      expect(manifest.background).toBeUndefined();
      expect(manifest.content_scripts).toBeUndefined();
      const bundle = readFileSync(join(output, 'runner.js'), 'utf8');
      expect(bundle).toContain('network-denied');
      expect(bundle).toContain('claude-manual-attempt-row-001');
      expect(bundle).toContain('claude-manual-attempt-native-acceptance/2');
      expect(bundle).toContain('page_network_calls');
      expect(bundle).toContain('control_channel_counted_as_page_network_calls');
      expect(bundle).not.toMatch(/\bnetwork_calls\s*:/u);
      expect(rejectedMutationIds).toEqual([
        'duplicate-reservation',
        'stale-cas',
        'pre-aborted-transition',
        'in-flight-reservation',
        'replayed-transition',
        'unknown-reservation',
      ]);
      expect(rejectedMutationIds).toHaveLength(6);
      expect(bundle).not.toMatch(/src\/(?:background|content|popup)\//u);
      expect(
        first.files.every((file: { sha256: string }) => /^[a-f0-9]{64}$/u.test(file.sha256))
      ).toBe(true);
    } finally {
      rmSync(output, { recursive: true });
    }
  });
});
