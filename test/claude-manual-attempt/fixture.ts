import { IDBFactory } from 'fake-indexeddb';
import { vi } from 'vitest';
import { openAccountCatalog, type AccountCatalogOwner } from '../../src/account-catalog-owner';
import { sealDecision } from '../../src/claude-candidate-decision/codec';
import { appendCandidate } from '../../src/claude-candidate-decision/storage';
import { savePausedBaseline } from '../../src/slot-execution-owner';
import { openPausedReader } from '../../src/slot-execution-owner/reader';
import {
  MANUAL_ACTION,
  MANUAL_ASSERTION,
  type ManualRequest,
} from '../../src/lib/claude-manual-contract';
import { SAME_SLOT } from '../../src/lib/slot-preview-contract';
import { ARCHIVE_COMPANION_RELATIVE_PATHS } from '../../src/lib/types';
import type { ManualContentMessage, PreparedSnapshot } from '../../src/lib/claude-manual-private';
import { runManualBaseline, type ManualServices } from '../../src/background/claude-manual-run';
import { hashText } from '../../src/claude-manual-attempt/source';
import { ManualAuthority } from '../../src/background/claude-manual-transport';
import { CLAUDE_LIST_MARKER_SOURCE } from '../../src/update-discovery/claude/contracts';
import { makeInput } from '../account-catalog-owner/fixture';
import { conversationId } from '../browser/claude-account-baseline-owner/fixture';
import { asText, evidence, twelveHolds } from '../slot-preview/fixture';
import { harness } from '../background/claude-list-fixture';
export async function setup(
  held = false,
  index = 10,
  db?: IDBFactory,
  slot = 0,
  scope: number | string = 0,
  collection?: string,
  targetCount = 12
) {
  const h = harness(),
    factory = db ?? new IDBFactory();
  const input = makeInput(slot, typeof scope === 'string' ? 0 : scope, targetCount);
  if (typeof scope === 'string') input.admission.catalog.scopeKey = scope;
  if (collection) input.collectionId = collection;
  const catalog = await openAccountCatalog({ indexedDB: factory });
  const { owner } = await catalog.createPausedClaudeSingleScope(input);
  await catalog.close();
  const text = asText(held ? await twelveHolds() : await evidence());
  await savePausedBaseline({ indexedDB: factory }, owner, input.slotId, SAME_SLOT, text);
  return openManualContext(factory, owner, index, h);
}

/** Reopen the caller and worker dependencies without reseeding either local owner. */
export async function openManualContext(
  factory: IDBFactory,
  owner: AccountCatalogOwner,
  index: number,
  h = harness()
) {
  const id = conversationId(index),
    url = 'https://claude.ai/chat/' + id;
  Object.assign(h.tab, { active: true, url });
  window.location.href = url;
  const source = { ...h.deps.source, url },
    request = (command: ManualRequest['command']): ManualRequest => ({
      action: MANUAL_ACTION,
      command,
      slotId: owner.slotId,
      source,
      ...(command === 'start' ? { assertion: MANUAL_ASSERTION } : {}),
    });
  const digest = await hashText(id);
  function prep(
    captureId: string,
    shape: PreparedSnapshot['shape'] = 'nonempty'
  ): PreparedSnapshot {
    const kinds =
      shape === 'empty'
        ? (['raw', 'manifest'] as const)
        : (['raw', 'manifest', 'canonical'] as const);
    return {
      status: 'prepared',
      captureId,
      shape,
      legacyRoutingDigest: digest,
      capturedAt: '2026-01-01T00:00:00.000Z',
      artifacts: kinds.map((kind, i) => ({
        kind,
        relativePath: ARCHIVE_COMPANION_RELATIVE_PATHS[kind],
        byteLength: 42 + i,
        sha256: String(i).repeat(64),
      })),
    };
  }
  const send = vi.fn(
    async (_tab: number, _doc: string, msg: ManualContentMessage): Promise<unknown> =>
      msg.action === 'claudeManualPrepare'
        ? prep(msg.intent.captureId)
        : msg.action === 'claudeManualTake'
          ? { artifact: { kind: msg.kind, transport: 'inline' } }
          : true
  );
  const settings = {
    obsidianUrl: 'http://127.0.0.1:27123',
    vaultPath: 'Liska',
    obsidianApiKey: 'synthetic',
    outputOptions: { obsidian: true },
  };
  const write = vi.fn<ManualServices['write']>(async () => 'verified');
  const transport = new ManualAuthority(),
    arm = vi.fn(async () => ({ armed: true })),
    disarm = vi.fn(async () => ({ disarmed: true }));
  vi.stubGlobal('chrome', { runtime: { id: 'fixture-runtime' } });
  const sender = {
    id: 'fixture-runtime',
    tab: h.tab as chrome.tabs.Tab,
    frameId: 0,
    documentId: 'synthetic_doc_1',
    documentLifecycle: 'active',
    origin: 'https://claude.ai',
    url,
  };
  const deps: ManualServices = {
    ...h.deps,
    factory,
    hosts: vi.fn(async () => true),
    transport,
    popupActive: vi.fn(async () => true),
    send: async (tab, doc, m) => {
      if (m.action === 'claudeManualArm') {
        const ack = await arm();
        if (ack?.armed !== true) return ack;
        const compatibility = await transport.echo(
          { action: 'claudeManualArmEcho', generation: m.generation },
          sender
        );
        return { armed: compatibility.compatible };
      }
      if (m.action === 'claudeManualDisarm') return disarm();
      if (m.action === 'claudeManualPrepare') {
        const { operationId, attemptId, captureId } = m.intent;
        const granted = await transport.handle(
          true,
          {
            action: 'claudeManualBeforeDetail',
            grant: { operationId, attemptId, captureId, generation: m.generation },
          },
          sender
        );
        if (!('allowed' in granted) || !granted.allowed) return { status: 'unavailable' };
      }
      return send(tab, doc, m);
    },
    write,
    settings: vi.fn(async () => settings as never),
  };
  const run = (command: ManualRequest['command']) => runManualBaseline(request(command), deps);
  async function candidate() {
    const c = await openPausedReader({ indexedDB: factory });
    const { provider, slotId, scopeKey, collectionId } = owner;
    const paused = (await c.read({ provider, slotId, scopeKey, collectionId }))!;
    await c.close();
    const sealed = await sealDecision(paused, {
      conversationId: id,
      marker: { source: CLAUDE_LIST_MARKER_SOURCE, token: 'new-token' },
    });
    await appendCandidate(sealed, new AbortController().signal, factory);
    return sealed;
  }
  return {
    transport,
    arm,
    disarm,
    sender,
    h,
    factory,
    id,
    owner,
    source,
    request,
    run,
    send,
    write,
    deps,
    prep,
    candidate,
    settings,
  };
}
