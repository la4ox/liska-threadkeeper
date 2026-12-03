// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { it, expect } from 'vitest';
const root = path.resolve(import.meta.dirname, '../../src');
const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  .map(p => p.replaceAll('\\', '/'))
  .filter(f => f.endsWith('.ts'));
const read = (f: string) => readFileSync(path.join(root, f), 'utf8');
function imports(f: string) {
  return ts
    .preProcessFile(read(f))
    .importedFiles.map(edge =>
      path.posix.normalize(path.posix.join(path.posix.dirname(f), edge.fileName))
    );
}
it('only the exact manual path consumes the new operation domain and structured producer; no historical coordinator enters it', () => {
  const callers: Record<string, string[]> = {
    'background/claude-manual-route': ['background/service-worker.ts'],
    'background/claude-manual-run': ['background/claude-manual-route.ts'],
    'background/claude-manual-writer': ['background/claude-manual-route.ts'],
    'background/claude-manual-transport': [
      'background/claude-manual-run.ts',
      'background/service-worker.ts',
    ],
    'claude-manual-attempt/storage': ['background/claude-manual-run.ts'],
    'claude-manual-attempt/database': [
      'background/claude-manual-run.ts',
      'claude-manual-attempt/storage.ts',
      'claude-manual-attempt/source.ts',
    ],
    'claude-manual-attempt/codec': [
      'background/claude-manual-run.ts',
      'claude-manual-attempt/storage.ts',
    ],
    'content/claude-manual-channel': ['content/bootstrap.ts'],
    'content/claude-manual-capture': ['content/claude-manual-channel.ts'],
  };
  const edges = files.map(f => [f, imports(f)] as const);
  for (const [target, expected] of Object.entries(callers))
    expect(
      edges
        .filter(([, references]) => references.includes(target))
        .map(([f]) => f)
        .sort(),
      target
    ).toEqual(expected.sort());
  const sensitive = files.filter(
    f => f.startsWith('claude-manual-attempt/') || f.includes('/claude-manual-')
  );
  for (const f of sensitive)
    expect(imports(f).join('\n'), f).not.toMatch(
      /resumability-journal|claude-account-baseline-owner|candidate-decision\/storage|claude-account-collector-page|capture\/claude-asset|claude-scroll|extractors\/claude$/mu
    );
  const worker = read('background/service-worker.ts');
  expect(worker).toContain('if (manualTransport !== undefined) return manualTransport;');
  expect(worker.indexOf('if (manualTransport !== undefined) return manualTransport;')).toBeLessThan(
    worker.indexOf('message = detachTransportGenerations')
  );
  expect(read('background/claude-manual-transport.ts')).not.toMatch(
    /exportOperationId|textPreviewCaptureId|export-operation-controller|fetch\(|downloads\./u
  );
  expect(read('content/claude-manual-channel.ts')).not.toMatch(
    /beginStagedArchiveArtifact|commitStagedArchiveCompanion|abortStagedArchiveArtifact|stageArchiveArtifactBytes/u
  );
  expect(worker.indexOf('if (manualRoute !== undefined) return manualRoute;')).toBeLessThan(
    worker.indexOf('message = detachTransportGenerations')
  );
  expect(read('background/claude-manual-route.ts')).toContain(
    'chrome.tabs.sendMessage(tabId, msg, { documentId })'
  );
});
