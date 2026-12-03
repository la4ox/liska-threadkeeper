import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writeManualArtifact } from '../../src/background/claude-manual-writer';
import * as stages from '../../src/background/archive-stage-handlers';
import * as outputs from '../../src/background/output-handlers';
import type {
  Descriptor,
  ManualIntent,
  PreparedSnapshot,
} from '../../src/lib/claude-manual-private';
import { DEFAULT_SYNC_SETTINGS } from '../../src/lib/settings-schema';
import type {
  ExtensionSettings,
  InlineArchiveCompanionArtifact,
  MultiOutputResponse,
} from '../../src/lib/types';

const id = '11111111-1111-4111-8111-111111111111';
const capturedAt = '2026-10-30T12:34:56.789Z';
const payload = Buffer.from('  {"test":"exact content ♥"}\n');
const sha256 = hash(payload);
const legacyRoutingDigest = hash(id);
const descriptor: Descriptor = {
  kind: 'raw',
  relativePath: 'responses/conversation.json',
  byteLength: payload.length,
  sha256,
};
const artifact: InlineArchiveCompanionArtifact = {
  ...descriptor,
  transport: 'inline',
  mediaType: 'application/json',
  bodyBase64: payload.toString('base64'),
};
const destination: ExtensionSettings = Object.freeze({
  ...DEFAULT_SYNC_SETTINGS,
  obsidianApiKey: 'synthetic-key-only',
  obsidianUrl: 'http://127.0.0.1:27123',
  vaultPath: 'Manual/{platform}',
  outputOptions: Object.freeze({ file: true, clipboard: true, obsidian: true }),
});
let ordinal = 0;

function hash(value: string | Uint8Array) {
  return createHash('sha256').update(value).digest('hex');
}

function attempt() {
  const attempt = ++ordinal;
  const suffix = `11111111-1111-4111-8111-${attempt.toString(16).padStart(12, '0')}`;
  const intent: ManualIntent = {
    provider: 'claude',
    captureId: `capture-claude-${suffix}`,
    operationId: `operation-${suffix}`,
    attemptId: `attempt-${suffix}`,
    conversationId: id,
    conversationKey: `liska-conversation-key/1:${'d'.repeat(64)}`,
    catalogSha256: 'a'.repeat(64),
    requiredDestinations: ['obsidian'],
  };
  const prepared: PreparedSnapshot = {
    status: 'prepared',
    shape: 'partial',
    captureId: intent.captureId,
    capturedAt,
    legacyRoutingDigest,
    artifacts: [descriptor, { ...descriptor, kind: 'manifest', relativePath: 'manifest.json' }],
  };
  const run = () => writeManualArtifact(destination, intent, prepared, descriptor, artifact);
  return { intent, prepared, run };
}

function terminal(status: number, body: Uint8Array | string | null = null): Response {
  return new Response(body instanceof Uint8Array ? new Uint8Array(body) : body, { status });
}

function readback() {
  return { kind: 'byte-readback-sha256', byteLength: descriptor.byteLength, sha256 } as const;
}

function success(observation: unknown = readback(), destination = 'obsidian'): MultiOutputResponse {
  return {
    results: [
      {
        destination,
        success: true,
        writeOutcome: { state: 'confirmed' },
        sinkObservation: observation,
      },
    ],
    allSuccessful: true,
    anySuccessful: true,
  } as MultiOutputResponse;
}

const vaultFetch = vi.fn<typeof fetch>();
beforeEach(() => {
  vaultFetch.mockReset().mockResolvedValue(terminal(500));
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options) => {
    if (url !== `${destination.obsidianUrl}/`) return vaultFetch(url, options);
    const authenticated = new Headers(options?.headers).has('Authorization');
    return terminal(
      200,
      JSON.stringify({
        status: 'OK',
        service: 'Obsidian Local REST API',
        authenticated,
        versions: { self: '5.5.0', obsidian: '1.14.4' },
      })
    );
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('manual Claude exact archive writer', () => {
  it('writes the exact opaque bytes only to the pinned Obsidian path and verifies length+hash', async () => {
    const { intent, run } = attempt();
    const fetcher = vaultFetch;
    fetcher
      .mockResolvedValueOnce(terminal(404))
      .mockResolvedValueOnce(terminal(204))
      .mockResolvedValueOnce(terminal(200, payload));
    expect(await run()).toBe('verified');
    const path = `${destination.obsidianUrl}/vault/Manual/claude/_liska-archive/${legacyRoutingDigest}/${intent.captureId}/responses/conversation.json`;
    expect(fetcher.mock.calls.map(([url, init]) => [url, init?.method])).toEqual([
      [path, 'GET'],
      [path, 'PUT'],
      [path, 'GET'],
    ]);
    const write = fetcher.mock.calls[1][1]!;
    expect((write.headers as Record<string, string>)['Content-Type']).toBe(
      'application/octet-stream'
    );
    expect(Buffer.from(write.body as Uint8Array)).toEqual(payload);
    expect(chrome.downloads.download).not.toHaveBeenCalled();
    expect(await run()).toBe('not-dispatched');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['missing readback', 404, null],
    ['short readback', 200, payload.subarray(1)],
    ['different hash', 200, new Uint8Array(payload.length).fill(35)],
    ['readback HTTP failure', 500, null],
  ])('does not report success for %s or retry the write', async (_label, status, body) => {
    const { run } = attempt();
    const fetcher = vaultFetch;
    fetcher
      .mockResolvedValueOnce(terminal(404))
      .mockResolvedValueOnce(terminal(204))
      .mockResolvedValueOnce(terminal(status, body));
    expect(await run()).toBe('unknown');
    expect(await run()).toBe('not-dispatched');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('does not overwrite a path already present or write if preflight failed', async () => {
    const fetcher = vaultFetch;
    fetcher
      .mockResolvedValueOnce(terminal(200, 'preexisting exact path'))
      .mockResolvedValueOnce(terminal(500));
    expect(await attempt().run()).toBe('not-dispatched');
    expect(await attempt().run()).toBe('not-dispatched');
    expect(fetcher.mock.calls.map(([, args]) => args?.method)).toEqual(['GET', 'GET']);
  });

  it('keeps a lost PUT acknowledgement unknown and blocks a concurrent duplicate', async () => {
    const { run } = attempt();
    let finishPut!: (error: Error) => void;
    const put = new Promise<Response>((_resolve, reject) => {
      finishPut = reject;
    });
    const fetcher = vaultFetch;
    fetcher.mockResolvedValueOnce(terminal(404)).mockReturnValueOnce(put);
    const pending = run();
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    expect(await run()).toBe('not-dispatched');
    finishPut(new Error('synthetic lost transport acknowledgement with no safe path details'));
    expect(await pending).toBe('unknown');
    expect(await run()).toBe('not-dispatched');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('rejects wrong capture, plan, commitment, bytes, action shape and disabled output before any write', async () => {
    const { intent, prepared } = attempt();
    for (const [settings, bound, snapshot, desc, data] of [
      [destination, { ...intent, provider: 'chatgpt' }, prepared, descriptor, artifact],
      [destination, { ...intent, requiredDestinations: ['file'] }, prepared, descriptor, artifact],
      [destination, { ...intent, requiredDestinations: [] }, prepared, descriptor, artifact],
      [
        destination,
        intent,
        { ...prepared, captureId: 'capture-claude-other' },
        descriptor,
        artifact,
      ],
      [
        destination,
        intent,
        { ...prepared, legacyRoutingDigest: '1'.repeat(64) },
        descriptor,
        artifact,
      ],
      [destination, intent, prepared, { ...descriptor, sha256: 'f'.repeat(64) }, artifact],
      [destination, intent, prepared, descriptor, { ...artifact, relativePath: '../../wrong' }],
      [destination, intent, prepared, descriptor, { ...artifact, mediaType: 'text/markdown' }],
      [destination, intent, prepared, descriptor, { ...artifact, bodyBase64: 'AAAA' }],
      [
        destination,
        intent,
        prepared,
        descriptor,
        { ...artifact, bodyBase64: Buffer.alloc(payload.length, 35).toString('base64') },
      ],
      [
        destination,
        intent,
        prepared,
        descriptor,
        { ...artifact, bodyBase64: '?'.repeat(artifact.bodyBase64.length) },
      ],
      [destination, intent, prepared, descriptor, { ...artifact, outputs: ['file'] }],
      [destination, intent, { ...prepared, capturedAt: 'not-a-date' }, descriptor, artifact],
      [
        { ...destination, outputOptions: { ...destination.outputOptions, obsidian: false } },
        intent,
        prepared,
        descriptor,
        artifact,
      ],
      [destination, intent, prepared, descriptor, null],
    ] as Parameters<typeof writeManualArtifact>[]) {
      expect(await writeManualArtifact(settings, bound, snapshot, desc, data)).toBe(
        'not-dispatched'
      );
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(chrome.downloads.download).not.toHaveBeenCalled();
  });

  it('routes a sealed stage by verified metadata, fixed intent and frozen settings', async () => {
    const { intent, prepared } = attempt();
    const vault = vi.spyOn(stages, 'handleArchiveStageMessage').mockResolvedValueOnce(success());
    const { bodyBase64: _inline, ...metadata } = artifact;
    const staged = { ...metadata, transport: 'staged', stageId: `archive-stage-${'a'.repeat(32)}` };
    expect(
      await writeManualArtifact(destination, intent, prepared, descriptor, {
        ...staged,
        stageId: 'bad',
      })
    ).toBe('not-dispatched');
    expect(await writeManualArtifact(destination, intent, prepared, descriptor, staged)).toBe(
      'verified'
    );
    expect(vault).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        action: 'commitStagedArchiveCompanion',
        captureId: intent.captureId,
        capturedAt,
        conversationKey: legacyRoutingDigest,
        outputs: ['obsidian'],
        artifact: staged,
        reportDurableWriteOutcome: true,
      }),
      destination
    );
  });

  it('rejects oversized commitments before a stage or vault transport begins', async () => {
    const { intent, prepared } = attempt();
    const huge = { ...descriptor, byteLength: 32 * 1024 * 1024 + 1 };
    const forged = { ...prepared, artifacts: [huge, prepared.artifacts[1]] };
    expect(
      await writeManualArtifact(destination, intent, forged, huge, { ...artifact, ...huge })
    ).toBe('not-dispatched');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('never promotes File path-only evidence, mismatched hashes or a bare success', async () => {
    const vault = vi.spyOn(outputs, 'handlePersistArchiveCompanion');
    for (const result of [
      success(
        { kind: 'browser-download-complete-path-confirmed', observedRelativePath: 'somewhere' },
        'file'
      ),
      success({
        kind: 'browser-download-complete-path-confirmed',
        observedRelativePath: 'same-name',
      }),
      success({ ...readback(), sha256: 'f'.repeat(64) }),
      success({ ...readback(), byteLength: 1 }),
      success(null),
      { results: [], allSuccessful: true, anySuccessful: true },
    ]) {
      vault.mockResolvedValueOnce(result);
      expect(await attempt().run()).toBe('unknown');
    }
    vault.mockRejectedValueOnce(new Error('test lost receipt'));
    expect(await attempt().run()).toBe('unknown');
  });
});
