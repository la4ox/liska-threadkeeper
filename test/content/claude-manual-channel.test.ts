import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import type {
  ManualArmEcho,
  ManualContentMessage,
  ManualGuardRequest,
  ManualIntent,
  ManualStageRequest,
  PreparedSnapshot,
} from '../../src/lib/claude-manual-private';
import type { InlineArchiveCompanionArtifact } from '../../src/lib/types';
import { CHATGPT_INLINE_CAPTURE_MAX_BYTES } from '../../src/lib/chatgpt-capture-contract';

const id = '11111111-1111-4111-8111-111111111111';
const org = '22222222-2222-4222-8222-222222222222';
const msg = '33333333-3333-4333-8333-333333333333';
const workspace = 'private-test-workspace';
const origin = 'https://claude.ai';
const route = `${origin}/chat/${id}`;
const endpoint = `${origin}/api/organizations/${org}/chat_conversations/${id}`;
const senderOrigin = `chrome-extension://${chrome.runtime.id}`;
const sender = {
  id: chrome.runtime.id,
  origin: senderOrigin,
  url: `${senderOrigin}/service-worker-loader.js`,
};
const captureId = `capture-claude-${id}`;
const scopeKey = `claude-list-scope/1:${hash(
  JSON.stringify([
    'liska-claude-account-catalog-scope/1',
    origin,
    'anthropic-organization-id',
    org,
    'anthropic-workspace-id',
    workspace,
  ])
)}`;
const intent: ManualIntent = {
  provider: 'claude',
  conversationId: id,
  captureId,
  operationId: `operation-${id}`,
  attemptId: `attempt-${id}`,
  conversationKey: `liska-conversation-key/1:${hash(JSON.stringify(['liska-conversation-key/1', 'claude', id]))}`,
  catalogSha256: 'a'.repeat(64),
  requiredDestinations: ['obsidian'],
};
const generation = '44444444-4444-4444-8444-444444444444';
const prepare = {
  action: 'claudeManualPrepare',
  intent,
  scopeKey,
  generation,
} satisfies ManualContentMessage;
const grant = {
  operationId: intent.operationId,
  attemptId: intent.attemptId,
  captureId,
  generation,
};
const take = (kind: 'raw' | 'manifest' | 'canonical') =>
  ({ action: 'claudeManualTake', captureId, kind }) as const;
const arm = (generation: string) =>
  ({ action: 'claudeManualArm', conversationId: id, generation }) as const;
const disarm = (generation: string) => ({ action: 'claudeManualDisarm', generation }) as const;
const nextGeneration = (index: number) =>
  `44444444-4444-4444-8444-${index.toString(16).padStart(12, '0')}`;
const release = { action: 'claudeManualRelease', captureId } as const;
const stageId = `archive-stage-${'A'.repeat(32)}`;

function hash(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function detail() {
  return {
    uuid: id,
    name: 'Synthetic private fixture',
    current_leaf_message_uuid: msg,
    chat_messages: [
      {
        uuid: msg,
        sender: 'human',
        parent_message_uuid: null,
        text: 'Příliš žluťoučký ♥',
        attachments: [{ file_name: 'not-read.txt', file_size: 100 }],
      },
    ],
  };
}

function response(body: string, headers: Record<string, string> = {}, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'application/json',
      'anthropic-organization-id': org,
      'anthropic-workspace-id': workspace,
      ...headers,
    },
  });
}

type Listener = (
  message: unknown,
  sender: chrome.runtime.MessageSender,
  reply: (value: unknown) => void
) => boolean;
let listener: Listener;
let page: EventTarget & {
  top: unknown;
  navigation: EventTarget;
  document: EventTarget & { visibilityState: DocumentVisibilityState };
  location: { origin: string; href: string };
};
let fetcher: MockInstance<typeof fetch>;
const reverse = vi.fn<(request: ManualGuardRequest | ManualStageRequest) => Promise<unknown>>();
const compatibility = vi.fn<(request: ManualArmEcho) => Promise<unknown>>();

function send(value: unknown, from = sender): Promise<unknown> {
  return new Promise(resolve => {
    if (!listener(value, from, resolve)) resolve(undefined);
  });
}

async function inline(kind: 'raw' | 'manifest' | 'canonical') {
  const { artifact } = (await send(take(kind))) as { artifact: InlineArchiveCompanionArtifact };
  expect(artifact.transport).toBe('inline');
  const bytes = Buffer.from(artifact.bodyBase64, 'base64');
  expect(artifact.sha256).toBe(hash(bytes));
  expect(artifact.byteLength).toBe(bytes.length);
  return { artifact, bytes, body: JSON.parse(bytes.toString('utf8')) };
}

beforeEach(async () => {
  vi.resetModules();
  reverse.mockReset().mockResolvedValue({ allowed: true });
  compatibility.mockReset().mockResolvedValue({ compatible: true });
  localStorage.setItem('ccd-sync-org', org);
  fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(JSON.stringify(detail())));
  page = Object.assign(new EventTarget(), {
    top: null as unknown,
    navigation: new EventTarget(),
    document: Object.assign(new EventTarget(), {
      visibilityState: 'visible' as DocumentVisibilityState,
    }),
    location: { origin, href: route },
  });
  page.top = page;
  const runtime = {
    id: chrome.runtime.id,
    getURL: chrome.runtime.getURL,
    getManifest: () => ({ background: { service_worker: 'service-worker-loader.js' } }),
    sendMessage: (request: ManualArmEcho | ManualGuardRequest | ManualStageRequest) =>
      request.action === 'claudeManualArmEcho' ? compatibility(request) : reverse(request),
    onMessage: {
      addListener: (value: Listener) => {
        listener = value;
      },
    },
  } as unknown as typeof chrome.runtime;
  const { installClaudeManualChannel } = await import('../../src/content/claude-manual-channel');
  installClaudeManualChannel(page as unknown as Window, runtime);
  installClaudeManualChannel(page as unknown as Window, runtime);
  expect(await send(arm(generation))).toEqual({ armed: true });
});

afterEach(() => {
  page.dispatchEvent(new Event('pagehide'));
  localStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('manual Claude document channel', () => {
  it('does not acquire detail or stage authority before the exact active compatibility echo', async () => {
    expect(await send(disarm(generation))).toEqual({ disarmed: true });
    const fresh = nextGeneration(1);
    const echo = Promise.withResolvers<unknown>();
    compatibility.mockReturnValueOnce(echo.promise);
    const pending = send(arm(fresh));
    await vi.waitFor(() =>
      expect(compatibility).toHaveBeenLastCalledWith({
        action: 'claudeManualArmEcho',
        generation: fresh,
      })
    );
    expect(await send({ ...prepare, generation: fresh })).toEqual({ status: 'unavailable' });
    page.document.dispatchEvent(new Event('visibilitychange'));
    echo.resolve({ compatible: true });
    expect(await pending).toEqual({ armed: false });
    expect(await send(arm(fresh))).toEqual({ armed: false });
    expect(reverse).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('denies a non-exact or lost compatibility echo before Prepare', async () => {
    expect(await send(disarm(generation))).toEqual({ disarmed: true });
    compatibility
      .mockResolvedValueOnce({ compatible: true, extra: true })
      .mockRejectedValueOnce(Error('lost-echo'));
    expect(await send(arm(nextGeneration(1)))).toEqual({ armed: false });
    expect(await send(arm(nextGeneration(2)))).toEqual({ armed: false });
    expect(await send({ ...prepare, generation: nextGeneration(2) })).toEqual({
      status: 'unavailable',
    });
    expect(reverse).not.toHaveBeenCalled();
  });
  it('requires an exact fresh compatibility arm and disarms only the matching generation', async () => {
    const fresh = nextGeneration(1);
    expect(await send({ ...prepare, generation: fresh })).toEqual({ status: 'unavailable' });
    expect(await send(arm(fresh))).toEqual({ armed: false });
    expect(await send(disarm(fresh))).toEqual({ disarmed: false });
    expect(await send(disarm(generation))).toEqual({ disarmed: true });
    expect(await send(disarm(generation))).toEqual({ disarmed: false });
    expect(await send(arm(generation))).toEqual({ armed: false });
    expect(await send({ ...arm(fresh), conversationId: msg })).toEqual({ armed: false });
    expect(await send(arm(fresh), { ...sender, origin: 'https://claude.ai' })).toBeUndefined();
    expect(await send(arm(fresh))).toEqual({ armed: true });
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(reverse).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('revokes a pre-Prepare arm on visibility loss; a new hidden arm is never issued', async () => {
    page.document.visibilityState = 'hidden';
    page.document.dispatchEvent(new Event('visibilitychange'));
    expect(await send(arm(nextGeneration(1)))).toEqual({ armed: false });
    page.document.visibilityState = 'visible';
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(await send(arm(generation))).toEqual({ armed: false });
    expect(await send(arm(nextGeneration(1)))).toEqual({ armed: false });
    expect(reverse).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('silently drops a private reply when its message port closes', async () => {
    const log = vi.spyOn(console, 'error');
    const disconnected = vi.fn(() => {
      throw new Error('synthetic disconnected port');
    });
    expect(listener(take('raw'), sender, disconnected)).toBe(true);
    await vi.waitFor(() =>
      expect(disconnected).toHaveBeenCalledExactlyOnceWith({ artifact: null })
    );
    expect(log).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('authenticates the exact MV3 worker and a closed action envelope without touching provider data', async () => {
    for (const impostor of [
      { id: 'another-extension' },
      { origin: undefined },
      { url: undefined },
      { origin: 'https://claude.ai' },
      { url: `${senderOrigin}/src/popup/index.html` },
      { url: `${sender.url}?lookalike` },
      { tab: { id: 1 } },
      { frameId: 0 },
      { documentId: 'other-document' },
      { documentLifecycle: 'active' },
      { nativeApplication: 'not-the-worker' },
    ])
      expect(await send(prepare, { ...sender, ...impostor } as typeof sender)).toBeUndefined();
    for (const malformed of [
      null,
      [],
      { action: 'other' },
      { ...prepare, documentId: 'claimed-doc' },
      { ...prepare, scopeKey: 'raw-header' },
      { ...prepare, generation: 'wrong-generation' },
      { ...prepare, intent: { ...intent, requiredDestinations: ['file'] } },
      { ...prepare, intent: { ...intent, captureId: '../new' } },
      { ...prepare, intent: { ...intent, conversationId: 'wrong' } },
      { ...prepare, intent: { ...intent, operationId: undefined } },
      { ...take('raw'), kind: 'reading' },
      { ...release, kind: 'raw' },
    ])
      expect(await send(malformed)).toBeUndefined();
    expect(fetcher).not.toHaveBeenCalled();
    expect(reverse).not.toHaveBeenCalled();
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('rejects the wrong conversation or an Artifact route; only a fresh exact lease works', async () => {
    for (const href of [route + '?artifact=' + msg, route + '#', route.replace(id, msg)]) {
      page.location.href = href;
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
    }
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(await send(release)).toEqual({ released: false });
    expect(fetcher).not.toHaveBeenCalled();
    page.location.href = route;
    const fresh = nextGeneration(1);
    expect(await send(arm(fresh))).toEqual({ armed: true });
    expect(await send({ ...prepare, generation: fresh })).toMatchObject({ status: 'prepared' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('loads Claude capture only after admission and does not fetch if the route changes while loading', async () => {
    let finishLoad!: () => void;
    const loading = new Promise<void>(resolve => {
      finishLoad = resolve;
    });
    const runCapture = vi.fn();
    const load = vi.fn(async () => {
      await loading;
      return { prepareClaudeManualCapture: runCapture };
    });
    vi.doMock('../../src/content/claude-manual-capture', load);
    try {
      expect(
        await send(prepare, { ...sender, url: `${sender.url}?not-the-worker` })
      ).toBeUndefined();
      expect(await send(take('raw'))).toEqual({ artifact: null });
      page.location.href = route.replace(id, msg);
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
      expect(load).not.toHaveBeenCalled();

      page.location.href = route;
      const fresh = nextGeneration(1);
      expect(await send(arm(fresh))).toEqual({ armed: true });
      const pending = send({ ...prepare, generation: fresh });
      await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
      page.location.href = route.replace(id, msg);
      page.navigation.dispatchEvent(new Event('currententrychange'));
      page.location.href = route;
      finishLoad();
      expect(await pending).toEqual({ status: 'unavailable' });
      expect(await send({ ...prepare, generation: fresh })).toEqual({ status: 'unavailable' });
      expect(runCapture).not.toHaveBeenCalled();
      expect(fetcher).not.toHaveBeenCalled();
      expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    } finally {
      finishLoad();
      vi.doUnmock('../../src/content/claude-manual-capture');
    }
  });

  it('stops a failed lazy load without retaining bytes or retrying the attempt', async () => {
    const load = vi.fn(() => {
      throw new Error('synthetic unavailable chunk');
    });
    vi.doMock('../../src/content/claude-manual-capture', load);
    try {
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
      expect(await send(release)).toEqual({ released: false });
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
      expect(load).toHaveBeenCalledTimes(1);
      expect(fetcher).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('../../src/content/claude-manual-capture');
    }
  });

  it('revokes the lazy capture permanently on a hide/show even if visibility is already restored at notification', async () => {
    const loading = Promise.withResolvers<void>();
    const runCapture = vi.fn();
    const load = vi.fn(async () => {
      await loading.promise;
      return { prepareClaudeManualCapture: runCapture };
    });
    vi.doMock('../../src/content/claude-manual-capture', load);
    try {
      const pending = send(prepare);
      await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
      page.document.visibilityState = 'hidden';
      page.document.visibilityState = 'visible';
      page.document.dispatchEvent(new Event('visibilitychange'));
      loading.resolve();
      expect(await pending).toEqual({ status: 'unavailable' });
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
      expect(await send(take('raw'))).toEqual({ artifact: null });
      expect(runCapture).not.toHaveBeenCalled();
      expect(reverse).not.toHaveBeenCalled();
      expect(fetcher).not.toHaveBeenCalled();
      expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    } finally {
      loading.resolve();
      vi.doUnmock('../../src/content/claude-manual-capture');
    }
  });

  it('does not revive an attempt rejected when it arrived hidden', async () => {
    page.document.visibilityState = 'hidden';
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    page.document.visibilityState = 'visible';
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(reverse).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('requires exact fresh worker permission and visibility at the provider boundary', async () => {
    const guard = Promise.withResolvers<unknown>();
    reverse.mockReturnValueOnce(guard.promise);
    const pending = send(prepare);
    await vi.waitFor(() =>
      expect(reverse).toHaveBeenCalledExactlyOnceWith({ action: 'claudeManualBeforeDetail', grant })
    );
    page.document.visibilityState = 'hidden';
    page.document.dispatchEvent(new Event('visibilitychange'));
    page.document.visibilityState = 'visible';
    guard.resolve({ allowed: true });
    expect(await pending).toEqual({ status: 'unavailable' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([undefined, { allowed: false }, { allowed: true, extra: true }])(
    'does not fetch after a denied or malformed guard reply: %j',
    async reply => {
      reverse.mockResolvedValueOnce(reply);
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
      expect(await send(prepare)).toEqual({ status: 'unavailable' });
      expect(reverse).toHaveBeenCalledTimes(1);
      expect(fetcher).not.toHaveBeenCalled();
    }
  );

  it('charges one exact structured GET, exposes only commitments, and takes exact bytes raw first', async () => {
    const source = `\n ${JSON.stringify(detail(), null, 2)}\n`;
    fetcher.mockResolvedValue(response(source));
    const dom = vi.spyOn(document, 'querySelector');
    const logging = vi.spyOn(console, 'error');
    const got = (await send(prepare)) as PreparedSnapshot;
    expect(got).toEqual({
      status: 'prepared',
      shape: 'nonempty',
      captureId,
      legacyRoutingDigest: hash(id),
      capturedAt: expect.any(String),
      artifacts: [
        {
          kind: 'raw',
          relativePath: 'responses/conversation.json',
          byteLength: Buffer.byteLength(source),
          sha256: hash(source),
        },
        {
          kind: 'manifest',
          relativePath: 'manifest.json',
          byteLength: expect.any(Number),
          sha256: expect.any(String),
        },
        {
          kind: 'canonical',
          relativePath: 'canonical/liska-thread-1.json',
          byteLength: expect.any(Number),
          sha256: expect.any(String),
        },
      ],
    });
    expect(JSON.stringify(got)).not.toMatch(
      /Příliš|workspace|fixture.*private|bodyBase64|stageId/u
    );
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(
      endpoint,
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        redirect: 'error',
        headers: { Accept: 'application/json' },
      })
    );
    expect(dom).not.toHaveBeenCalled();
    expect(reverse).toHaveBeenCalledExactlyOnceWith({ action: 'claudeManualBeforeDetail', grant });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    expect(await send(take('canonical'))).toEqual({ artifact: null });
    expect(await send({ ...take('raw'), captureId: `capture-claude-${msg}` })).toEqual({
      artifact: null,
    });
    const raw = await inline('raw');
    expect(raw.bytes.toString()).toBe(source);
    expect(await send(take('raw'))).toEqual({ artifact: null });
    const manifest = await inline('manifest');
    expect(manifest.body).toMatchObject({
      captureId,
      conversationId: id,
      capturedAt: got.capturedAt,
      artifacts: [{ sha256: hash(source) }],
      assets: [{ state: 'not-attempted', attemptedAt: null, byteLength: null }],
      completeness: {
        graph: 'unknown',
        messages: 'unknown',
        branches: 'unknown',
        assets: 'not-attempted',
      },
    });
    const canonical = await inline('canonical');
    expect(canonical.body).toMatchObject({
      schema: 'liska-thread/1',
      inputs: [{ captureId, manifestSha256: manifest.artifact.sha256 }],
    });
    expect(await send(release)).toEqual({ released: true });
    expect(await send(release)).toEqual({ released: false });
    for (const [index, boundId] of ['operationId', 'attemptId', 'captureId'].entries()) {
      const fresh = nextGeneration(index + 1);
      expect(await send(arm(fresh))).toEqual({ armed: true });
      const next = {
        ...intent,
        operationId: `operation-${msg}`,
        attemptId: `attempt-${msg}`,
        captureId: `capture-claude-${msg}`,
        [boundId]: intent[boundId],
      };
      expect(await send({ ...prepare, generation: fresh, intent: next })).toEqual({
        status: 'unavailable',
      });
      expect(await send(disarm(fresh))).toEqual({ disarmed: true });
    }
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(logging).not.toHaveBeenCalled();
  });

  it.each([
    ['missing org', 'anthropic-organization-id', null],
    ['missing workspace', 'anthropic-workspace-id', null],
    ['wrong org', 'anthropic-organization-id', id],
    ['wrong workspace', 'anthropic-workspace-id', 'other'],
    ['ambiguous org', 'anthropic-organization-id', `${org}, ${org}`],
    ['ambiguous workspace', 'anthropic-workspace-id', `${workspace}, ${workspace}`],
  ])('stops on %s before any body read or stage', async (_label, key, value) => {
    const res = response(JSON.stringify(detail()));
    if (value === null) res.headers.delete(key);
    else res.headers.set(key, value);
    fetcher.mockResolvedValue(res);
    const read = vi.spyOn(res.body!, 'getReader');
    const arrayBuffer = vi.spyOn(res, 'arrayBuffer');
    const cancel = vi.spyOn(res.body!, 'cancel');
    expect(await send(prepare)).toEqual({ status: 'scope-stopped' });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(read).not.toHaveBeenCalled();
    expect(arrayBuffer).not.toHaveBeenCalled();
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('records explicit empty evidence in raw and manifest but neither canonical nor fabricated text', async () => {
    fetcher.mockResolvedValue(
      response(JSON.stringify({ uuid: id, chat_messages: [], current_leaf_message_uuid: null }))
    );
    expect(await send(prepare)).toMatchObject({
      status: 'prepared',
      shape: 'empty',
      artifacts: [{ kind: 'raw' }, { kind: 'manifest' }],
    });
    expect((await inline('raw')).body).toEqual({
      uuid: id,
      chat_messages: [],
      current_leaf_message_uuid: null,
    });
    const manifest = (await inline('manifest')).body;
    expect(manifest.warnings).toContainEqual(
      expect.stringContaining('empty chat_messages array and a null current leaf')
    );
    expect(manifest.completeness.messages).toBe('unknown');
    expect(await send(take('canonical'))).toEqual({ artifact: null });
  });

  it.each([
    ['no chat_messages', { uuid: id, current_leaf_message_uuid: null }, 2],
    ['missing empty leaf evidence', { uuid: id, chat_messages: [] }, 2],
    [
      'malformed canonical graph',
      { ...detail(), chat_messages: [{ uuid: msg, text: 'evidence preserved' }] },
      2,
    ],
    [
      'explicit truncation',
      { ...detail(), chat_messages: [{ ...detail().chat_messages[0], truncated: true }] },
      3,
    ],
  ])('retains honest partial evidence: %s', async (_label, data, count) => {
    fetcher.mockResolvedValue(response(JSON.stringify(data)));
    const got = (await send(prepare)) as PreparedSnapshot;
    expect(got).toMatchObject({ status: 'prepared', shape: 'partial' });
    expect(got.artifacts).toHaveLength(count);
    await inline('raw');
    expect((await inline('manifest')).body.warnings).not.toContainEqual(
      expect.stringContaining('empty chat_messages array')
    );
  });

  it.each([
    ['wrong UUID', JSON.stringify({ ...detail(), uuid: msg })],
    [
      'ambiguous identity',
      `{"uuid":"${msg}","\\u0075uid":"${id}","chat_messages":[],"current_leaf_message_uuid":null}`,
    ],
    [
      'ambiguous empty evidence',
      `{"uuid":"${id}","chat_messages":[1],"chat_messages":[],"current_leaf_message_uuid":null}`,
    ],
    ['malformed JSON', '{invalid'],
  ])('does not keep artifacts for %s', async (_label, body) => {
    fetcher.mockResolvedValue(response(body));
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('fails closed on the declared response byte limit without reading or staging', async () => {
    const res = response('{}', { 'content-length': String(32 * 1024 * 1024 + 1) });
    const read = vi.spyOn(res.body!, 'getReader');
    fetcher.mockResolvedValue(res);
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(read).not.toHaveBeenCalled();
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('does not exceed the existing provider occurrence budget', async () => {
    fetcher.mockResolvedValue(
      response(JSON.stringify({ ...detail(), chat_messages: Array(250_001).fill(null) }))
    );
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('does not keep artifacts if attachment metadata exceeds the work traversal budget', async () => {
    const message = { ...detail().chat_messages[0], attachments: Array(250_001).fill(null) };
    fetcher.mockResolvedValue(response(JSON.stringify({ ...detail(), chat_messages: [message] })));
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('cannot return prepared bytes when document ownership changes at a preparation checkpoint', async () => {
    const { prepareClaudeManualCapture } = await import('../../src/content/claude-manual-capture');
    for (const lostAt of [1, 3, 4, 5, 6, 7]) {
      fetcher.mockResolvedValue(response(JSON.stringify(detail())));
      const stillCurrent = vi.fn(() => true);
      let checkpoints = 0;
      stillCurrent.mockImplementation(() => ++checkpoints < lostAt);
      expect(await prepareClaudeManualCapture(intent, scopeKey, stillCurrent)).toEqual({
        status: 'unavailable',
      });
      expect(stillCurrent).toHaveBeenCalledTimes(lostAt);
    }
    expect(fetcher).toHaveBeenCalledTimes(5);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('retains only raw and manifest if the metadata inventory cap prevents canonical evidence', async () => {
    const message = { ...detail().chat_messages[0], attachments: Array(50_001).fill({}) };
    fetcher.mockResolvedValue(response(JSON.stringify({ ...detail(), chat_messages: [message] })));
    expect(await send(prepare)).toMatchObject({
      status: 'prepared',
      shape: 'partial',
      artifacts: [{ kind: 'raw' }, { kind: 'manifest' }],
    });
    await inline('raw');
    const { body: manifest } = await inline('manifest');
    expect(manifest.assets).toEqual([]);
    expect(manifest.completeness.assets).toBe('unknown');
    expect(manifest.warnings).toContainEqual(
      expect.stringContaining('metadata inventory could not be completed')
    );
    expect(await send(take('canonical'))).toEqual({ artifact: null });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('does not begin without a route hint and never retries a rejected fetch', async () => {
    localStorage.clear();
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(fetcher).not.toHaveBeenCalled();
    localStorage.setItem('ccd-sync-org', org);
    fetcher.mockRejectedValue(new Error('private provider error'));
    const fresh = nextGeneration(1);
    expect(await send(arm(fresh))).toEqual({ armed: true });
    expect(
      await send({
        ...prepare,
        generation: fresh,
        intent: {
          ...intent,
          operationId: `operation-${msg}`,
          attemptId: `attempt-${msg}`,
          captureId: `capture-claude-${msg}`,
        },
      })
    ).toEqual({ status: 'unavailable' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('rejects duplicate prepare during fetch and revokes a pending operation across route replacement', async () => {
    let returnResponse!: (value: Response) => void;
    fetcher.mockReturnValue(
      new Promise(resolve => {
        returnResponse = resolve;
      })
    );
    const pending = send(prepare);
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    page.location.href = route.replace(id, msg);
    page.navigation.dispatchEvent(new Event('currententrychange'));
    page.location.href = route;
    const res = response(JSON.stringify(detail()));
    const read = vi.spyOn(res.body!, 'getReader');
    returnResponse(res);
    expect(await pending).toEqual({ status: 'unavailable' });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(await send(prepare)).toEqual({ status: 'unavailable' });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(read).not.toHaveBeenCalled();
  });

  it('expires bytes without reviving the admission after a worker restart or page restore', async () => {
    expect(await send(disarm(generation))).toEqual({ disarmed: true });
    vi.useFakeTimers();
    const fresh = nextGeneration(1);
    const active = { ...prepare, generation: fresh };
    expect(await send(arm(fresh))).toEqual({ armed: true });
    expect(await send(active)).toMatchObject({ status: 'prepared' });
    await vi.advanceTimersByTimeAsync(120_001);
    expect(await send(take('raw'))).toEqual({ artifact: null });
    page.dispatchEvent(new Event('pagehide'));
    expect(await send(active)).toEqual({ status: 'unavailable' });
    page.dispatchEvent(new Event('pageshow'));
    expect(await send(active)).toEqual({ status: 'unavailable' });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('rechecks the exact document route at Take even if a navigation event is not delivered', async () => {
    expect(await send(prepare)).toMatchObject({ status: 'prepared' });
    page.location.href = route.replace(id, msg);
    expect(await send(take('raw'))).toEqual({ artifact: null });
    page.location.href = route;
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('stages a single exact artifact on Take only under the bound manual grant', async () => {
    const body = ' '.repeat(CHATGPT_INLINE_CAPTURE_MAX_BYTES) + JSON.stringify(detail());
    fetcher.mockResolvedValue(response(body));
    reverse.mockImplementation(async message => {
      if (message.action === 'claudeManualBeforeDetail') return { allowed: true };
      return message.step === 'begin' ? { success: true, stageId } : { success: true };
    });
    const got = (await send(prepare)) as PreparedSnapshot;
    expect(got.artifacts[0]).toMatchObject({
      kind: 'raw',
      sha256: hash(body),
      byteLength: Buffer.byteLength(body),
    });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    expect(reverse).toHaveBeenCalledExactlyOnceWith({ action: 'claudeManualBeforeDetail', grant });
    const pending = send(take('raw'));
    expect(await send(take('manifest'))).toEqual({ artifact: null });
    expect(await pending).toEqual({
      artifact: {
        ...got.artifacts[0],
        transport: 'staged',
        stageId,
        mediaType: 'application/json',
      },
    });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    expect(await send(release)).toEqual({ released: true });
    const staged = reverse.mock.calls
      .map(([message]) => message)
      .filter(message => message.action === 'claudeManualStage');
    expect(staged[0]).toEqual({
      action: 'claudeManualStage',
      step: 'begin',
      grant,
      descriptor: got.artifacts[0],
    });
    expect(staged.at(-1)).toEqual({
      action: 'claudeManualStage',
      step: 'seal',
      grant,
      descriptor: got.artifacts[0],
      stageId,
    });
    expect(staged.every(message => message.grant === staged[0].grant)).toBe(true);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('stops a stage revoked mid-Take and leaves cleanup to the worker', async () => {
    const body = ' '.repeat(CHATGPT_INLINE_CAPTURE_MAX_BYTES) + JSON.stringify(detail());
    fetcher.mockResolvedValue(response(body));
    reverse.mockImplementation(async message => {
      if (message.action === 'claudeManualBeforeDetail') return { allowed: true };
      if (message.step === 'append') page.document.dispatchEvent(new Event('visibilitychange'));
      return message.step === 'begin' ? { success: true, stageId } : { success: true };
    });
    expect(await send(prepare)).toMatchObject({ status: 'prepared' });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    const actions = reverse.mock.calls.map(([message]) =>
      message.action === 'claudeManualStage' ? message.step : message.action
    );
    expect(actions).toEqual(['claudeManualBeforeDetail', 'begin', 'append']);
    expect(await send(take('manifest'))).toEqual({ artifact: null });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('does not hand off a stage whose seal completed after revocation', async () => {
    const body = ' '.repeat(CHATGPT_INLINE_CAPTURE_MAX_BYTES) + JSON.stringify(detail());
    fetcher.mockResolvedValue(response(body));
    reverse.mockImplementation(async message => {
      if (message.action === 'claudeManualBeforeDetail') return { allowed: true };
      if (message.step === 'seal') page.dispatchEvent(new Event('pagehide'));
      return message.step === 'begin' ? { success: true, stageId } : { success: true };
    });
    expect(await send(prepare)).toMatchObject({ status: 'prepared' });
    expect(await send(take('raw'))).toEqual({ artifact: null });
    const last = reverse.mock.calls.at(-1)?.[0];
    expect(last).toMatchObject({ action: 'claudeManualStage', step: 'seal' });
    expect(await send(take('manifest'))).toEqual({ artifact: null });
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });
});
