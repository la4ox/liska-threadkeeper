// @vitest-environment node
import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { installClaudeManualChannel } from '../../src/content/claude-manual-channel';
import { writeManualArtifact } from '../../src/background/claude-manual-writer';
import { routeManualTransport } from '../../src/background/claude-manual-transport';
import { resetOffscreenStateForTesting } from '../../src/background/output-handlers';
import {
  ARCHIVE_STAGE_CHUNK_BYTES,
  type ArchiveStageDescriptor,
} from '../../src/lib/archive-stage-contract';
import { CHATGPT_INLINE_CAPTURE_MAX_BYTES } from '../../src/lib/chatgpt-capture-contract';
import { MAX_CONTENT_SIZE } from '../../src/lib/constants';
import { deriveClaudeResponseScopeKey } from '../../src/lib/claude-response-scope';
import type {
  ManualArmEcho,
  ManualContentMessage,
  ManualGuardRequest,
  ManualStageRequest,
} from '../../src/lib/claude-manual-private';
import type { OffscreenMessage } from '../../src/lib/types';
import { inspectAttempt } from '../../src/claude-manual-attempt/storage';
import { readManualSource } from '../../src/claude-manual-attempt/source';
import { setup } from '../claude-manual-attempt/fixture';
import { org, workspace } from './claude-list-fixture';

type Reverse = ManualArmEcho | ManualGuardRequest | ManualStageRequest;
type Listener = (
  message: ManualContentMessage,
  sender: chrome.runtime.MessageSender,
  reply: (value: unknown) => void
) => boolean;
type FakeStage = {
  descriptor: ArchiveStageDescriptor;
  bytes: Uint8Array;
  offset: number;
  sealed: boolean;
};
const digest = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex');

function largeDetail(id: string) {
  const text = 'synthetic archived phrase. '.repeat(77);
  const messages = Array.from({ length: 11_000 }, (_, index) => ({
    uuid: `synthetic-message-${index.toString().padStart(5, '0')}`,
    parent_message_uuid: null,
    sender: 'human',
    text,
  }));
  return JSON.stringify({
    uuid: id,
    name: 'Bounded synthetic large conversation',
    current_leaf_message_uuid: messages.at(-1)!.uuid,
    chat_messages: messages,
  });
}

/** Only the offscreen message peer and vault HTTP are faked; production stage/guard routes run unmocked. */
function fakeOffscreen(origin: string) {
  const stages = new Map<string, FakeStage>();
  const released: string[] = [];
  function send(request: OffscreenMessage) {
    if (request.action === 'archiveStageBegin') {
      expect(stages.has(request.stageId)).toBe(false);
      stages.set(request.stageId, {
        descriptor: request.descriptor,
        bytes: new Uint8Array(request.descriptor.byteLength),
        offset: 0,
        sealed: false,
      });
      return { success: true };
    }
    if (request.action === 'archiveStageAppend') {
      const stage = stages.get(request.stageId)!;
      const chunk = Buffer.from(request.chunkBase64, 'base64');
      expect(request.offset).toBe(stage.offset);
      expect(chunk.byteLength).toBeLessThanOrEqual(ARCHIVE_STAGE_CHUNK_BYTES);
      stage.bytes.set(chunk, stage.offset);
      stage.offset += chunk.byteLength;
      return { success: true };
    }
    if (request.action === 'archiveStageSeal' || request.action === 'archiveStageCreateUrl') {
      const stage = stages.get(request.stageId)!;
      expect(stage.descriptor).toEqual(request.descriptor);
      expect(stage.offset).toBe(stage.bytes.byteLength);
      if (request.action === 'archiveStageSeal') {
        expect(digest(stage.bytes)).toBe(stage.descriptor.sha256);
        stage.sealed = true;
        return { success: true };
      }
      expect(stage.sealed).toBe(true);
      return { success: true, url: `blob:${origin}/${request.stageId}` };
    }
    if (request.action === 'archiveStageRelease' || request.action === 'archiveStageAbort') {
      if (stages.delete(request.stageId)) released.push(request.stageId);
      return { success: true };
    }
    throw Error('unexpected-offscreen-route');
  }
  return { stages, released, send };
}

afterEach(() => {
  resetOffscreenStateForTesting();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('uses actual worker authority and writer across both Claude OPFS thresholds', async () => {
  const scopeKey = (await deriveClaudeResponseScopeKey(org, workspace))!;
  const t = await setup(false, 10, undefined, 0, scopeKey);
  vi.stubGlobal('performance', { now: () => 100, getEntriesByType: () => [] });
  const body = largeDetail(t.id);
  expect(Buffer.byteLength(body)).toBeGreaterThan(CHATGPT_INLINE_CAPTURE_MAX_BYTES);
  expect(Buffer.byteLength(body)).toBeLessThan(MAX_CONTENT_SIZE);
  const runtimeId = 'fixture-runtime',
    extensionOrigin = `chrome-extension://${runtimeId}`;
  const offscreen = fakeOffscreen(extensionOrigin);
  const calls: Array<{ step: string; kind?: string; offset?: number }> = [];
  let listener!: Listener;
  const page = Object.assign(new EventTarget(), {
    navigation: new EventTarget(),
    top: null as unknown,
    location: { origin: 'https://claude.ai', href: t.source.url },
    document: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
  });
  page.top = page;
  const runtime = {
    id: runtimeId,
    getURL: (path: string) => `${extensionOrigin}/${path}`,
    getManifest: () => ({ background: { service_worker: 'service-worker-loader.js' } }),
    onMessage: {
      addListener: (l: Listener) => {
        listener = l;
      },
    },
    sendMessage: (request: Reverse) =>
      new Promise(resolve => {
        if (request.action === 'claudeManualStage')
          calls.push({
            step: request.step,
            kind: request.step === 'append' ? request.kind : request.descriptor.kind,
            ...(request.step === 'append' ? { offset: request.offset } : {}),
          });
        else calls.push({ step: request.action === 'claudeManualArmEcho' ? 'arm-echo' : 'guard' });
        expect(
          routeManualTransport(
            request,
            Object.getOwnPropertyDescriptor(request, 'action'),
            t.sender,
            resolve,
            t.transport
          )
        ).toBe(true);
      }),
  };
  installClaudeManualChannel(page as never, runtime as never);
  const workerSender = {
    id: runtimeId,
    origin: extensionOrigin,
    url: runtime.getURL('service-worker-loader.js'),
  };
  t.deps.send = (_tab, documentId, message) =>
    new Promise(resolve => {
      expect(documentId).toBe(t.sender.documentId);
      if (!listener(message, workerSender, resolve)) resolve(undefined);
    });
  t.deps.write = writeManualArtifact;
  vi.stubGlobal('chrome', {
    runtime: {
      ...runtime,
      getContexts: async () => [{}],
      ContextType: { OFFSCREEN_DOCUMENT: 'OFFSCREEN_DOCUMENT' },
      sendMessage: async (request: OffscreenMessage) => offscreen.send(request),
    },
    offscreen: { closeDocument: async () => {} },
  });
  const saved = new Map<string, Uint8Array>();
  const observations: string[] = [];
  vi.stubGlobal('fetch', async (address: string, init?: RequestInit) => {
    if (address.startsWith('https://claude.ai/')) {
      observations.push('detail');
      expect(address).toBe(`https://claude.ai/api/organizations/${org}/chat_conversations/${t.id}`);
      return new Response(body, {
        headers: {
          'content-type': 'application/json',
          'anthropic-organization-id': org,
          'anthropic-workspace-id': workspace,
        },
      });
    }
    if (address.startsWith(`blob:${extensionOrigin}/`)) {
      const stage = offscreen.stages.get(address.split('/').at(-1)!)!;
      expect(stage.sealed).toBe(true);
      return new Response(stage.bytes);
    }
    const url = new URL(address);
    expect(url.origin).toBe(t.settings.obsidianUrl);
    if (url.pathname === '/')
      return Response.json({
        status: 'OK',
        service: 'Obsidian Local REST API',
        authenticated: new Headers(init?.headers).has('Authorization'),
        versions: { self: '5.5.0', obsidian: '1.14.4' },
      });
    if (init?.method === 'PUT') {
      expect(saved.has(url.pathname)).toBe(false);
      expect(new Headers(init.headers).get('Content-Type')).toBe('application/octet-stream');
      const bytes = init.body as Uint8Array;
      expect(bytes).toBeInstanceOf(Uint8Array);
      saved.set(url.pathname, bytes);
      observations.push('put');
      return new Response(null, { status: 204 });
    }
    const bytes = saved.get(url.pathname);
    if (bytes) observations.push('readback');
    return bytes ? new Response(bytes) : new Response(null, { status: 404 });
  });
  const receipt = await t.run('start');
  expect(receipt).toMatchObject({ state: 'confirmed', charged: 1, verifiedArtifacts: 3 });
  const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
  const attempt = await inspectAttempt(t.factory, identity);
  const descriptors = attempt?.prepared?.artifacts ?? [];
  expect(descriptors.map(item => item.kind)).toEqual(['raw', 'manifest', 'canonical']);
  expect(descriptors[2].byteLength).toBeGreaterThan(MAX_CONTENT_SIZE);
  expect(observations).toEqual(['detail', 'put', 'readback', 'put', 'readback', 'put', 'readback']);
  expect(calls.filter(item => item.step === 'guard')).toHaveLength(1);
  expect(calls.slice(0, 2)).toEqual([{ step: 'arm-echo' }, { step: 'guard' }]);
  expect(calls.filter(item => item.step === 'begin' || item.step === 'seal')).toEqual([
    { step: 'begin', kind: 'raw' },
    { step: 'seal', kind: 'raw' },
    { step: 'begin', kind: 'canonical' },
    { step: 'seal', kind: 'canonical' },
  ]);
  for (const [index, [path, bytes]] of [...saved].entries()) {
    expect(path.endsWith(descriptors[index].relativePath)).toBe(true);
    expect(bytes.byteLength).toBe(descriptors[index].byteLength);
    expect(digest(bytes)).toBe(descriptors[index].sha256);
  }
  expect(descriptors[0].sha256).toBe(digest(body));
  expect(offscreen.released).toHaveLength(2);
  expect(offscreen.stages.size).toBe(0);
  expect(await t.run('start')).toEqual(receipt);
  expect(saved.size).toBe(3);
}, 45_000);
