// @vitest-environment node
import { afterEach, it, expect, vi } from 'vitest';
import { setup } from './fixture';
import { org, workspace } from '../background/claude-list-fixture';
import { deriveClaudeResponseScopeKey } from '../../src/lib/claude-response-scope';
import { routeClaudeManual } from '../../src/background/claude-manual-route';
import { routeManualTransport } from '../../src/background/claude-manual-transport';
import { type ManualReceipt, MANUAL_ACTION } from '../../src/lib/claude-manual-contract';
import type { ManualContentMessage } from '../../src/lib/claude-manual-private';
import { hashText, readManualSource } from '../../src/claude-manual-attempt/source';
import { inspectAttempt } from '../../src/claude-manual-attempt/storage';
import { IDBObjectStore } from 'fake-indexeddb';
import { terminal } from '../account-catalog-owner/fixture';
import { deferred } from '../background/claude-list-fixture';
import { ATTEMPT_STORE } from '../../src/claude-manual-attempt/database';
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Real worker, slot/candidate reads, CAS, content parser, normalizer, production writer and
 * verified readback. Only Chrome message delivery, HTTP endpoints and IndexedDB are simulated. */
it.each(['nonempty', 'empty', 'scope-mismatch', 'lost-readback', 'reserved-reopen'] as const)(
  'connected local archive: %s',
  async mode => {
    vi.resetModules();
    const scope = (await deriveClaudeResponseScopeKey(org, workspace))!;
    const t = await setup(false, 10, undefined, 0, scope);
    const { installClaudeManualChannel } = await import('../../src/content/claude-manual-channel');
    let startRoute = routeClaudeManual,
      reverseRoute = routeManualTransport;
    vi.stubGlobal('performance', { now: () => 100, getEntriesByType: () => [] });
    const page = Object.assign(new EventTarget(), {
      navigation: new EventTarget(),
      document: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
      location: { origin: 'https://claude.ai', href: t.source.url },
      top: null as unknown,
    });
    page.top = page;
    const origin = 'chrome-extension://synthetic',
      url = origin + '/service-worker-loader.js',
      sender = { id: 'synthetic', origin, url };
    let listener: (message: unknown, s: typeof sender, reply: (v: unknown) => void) => boolean;
    installClaudeManualChannel(
      page as never,
      {
        id: 'synthetic',
        sendMessage: (raw: { action: string }) =>
          new Promise(resolve =>
            reverseRoute(
              raw,
              { value: raw.action },
              {
                id: 'synthetic',
                tab: t.h.tab as chrome.tabs.Tab,
                frameId: 0,
                documentId: 'synthetic_doc_1',
                documentLifecycle: 'active',
                origin: 'https://claude.ai',
                url: t.source.url,
              },
              resolve
            )
          ),
        getManifest: () => ({ background: { service_worker: 'service-worker-loader.js' } }),
        getURL: (s: string) => origin + '/' + s,
        onMessage: {
          addListener: (l: typeof listener) => {
            listener = l;
          },
        },
      } as never
    );
    t.deps.send = async (_t, doc, m) =>
      new Promise(resolve => {
        expect(doc).toBe('synthetic_doc_1');
        if (!listener(m, sender, resolve)) resolve(undefined);
      });
    const permissions = vi.fn(
      async ({ origins }: { origins: string[] }) =>
        origins[0] === 'https://claude.ai/*' &&
        (origins.length === 1 || origins[1] === 'http://127.0.0.1/*')
    );
    vi.stubGlobal('chrome', {
      ...t.h.browser,
      runtime: {
        id: 'synthetic',
        getURL: (s: string) => origin + '/' + s,
        ContextType: { POPUP: 'POPUP' },
        getContexts: async () => [
          {
            contextType: 'POPUP',
            windowId: t.source.windowId,
            documentId: 'synthetic-popup',
            documentUrl: origin + '/src/popup/index.html',
          },
        ],
      },
      tabs: {
        ...t.h.browser.tabs,
        sendMessage: (tab: number, msg: ManualContentMessage, opts: { documentId: string }) =>
          t.deps.send(tab, opts.documentId, msg),
      },
      permissions: { contains: permissions },
      storage: {
        local: {
          get: async () => ({ secureSettings: { obsidianApiKey: t.settings.obsidianApiKey } }),
        },
        sync: {
          get: async () => ({
            settings: {
              vaultPath: t.settings.vaultPath,
              obsidianUrl: t.settings.obsidianUrl,
              outputOptions: t.settings.outputOptions,
            },
          }),
        },
      },
    });
    vi.stubGlobal('indexedDB', t.factory);
    const run = (command: 'start' | 'inspect', url = t.source.url) =>
      new Promise<ManualReceipt>(resolve => {
        startRoute(
          { ...t.request(command), source: { ...t.source, url } },
          { value: MANUAL_ACTION },
          {
            id: 'synthetic',
            documentId: 'synthetic-popup',
            origin,
            url: origin + '/src/popup/index.html',
          },
          raw => resolve(raw as ManualReceipt),
          t.deps
        );
      });
    const messageId = '11111111-1111-4111-8111-111111111115';
    const body = JSON.stringify({
      uuid: t.id,
      name: 'fixture',
      current_leaf_message_uuid: mode === 'empty' ? null : messageId,
      chat_messages:
        mode === 'empty'
          ? []
          : [{ uuid: messageId, sender: 'human', parent_message_uuid: null, text: 'exact 🦊' }],
    });
    const files = new Map<string, Uint8Array>(),
      events: string[] = [];
    vi.stubGlobal('fetch', async (address: string, init: RequestInit) => {
      if (address.startsWith('https://claude.ai/')) {
        expect(address).toBe(
          'https://claude.ai/api/organizations/' + org + '/chat_conversations/' + t.id
        );
        events.push('detail');
        return new Response(body, {
          headers: {
            'content-type': 'application/json',
            'anthropic-organization-id': org,
            'anthropic-workspace-id': mode === 'scope-mismatch' ? 'different' : workspace,
          },
        });
      }
      const p = new URL(address);
      expect(p.origin).toBe(t.settings.obsidianUrl);
      if (p.pathname === '/')
        return Response.json({
          status: 'OK',
          service: 'Obsidian Local REST API',
          authenticated: new Headers(init.headers).has('Authorization'),
          versions: { self: '5.5.0', obsidian: '1.14.4' },
        });
      if (init.method === 'PUT') {
        if (files.has(p.pathname)) throw Error('overwrite');
        files.set(p.pathname, new Uint8Array(await new Response(init.body).arrayBuffer()));
        events.push('put');
        return new Response(null, { status: 204 });
      }
      const bytes = files.get(p.pathname);
      if (!bytes) return new Response(null, { status: 404 });
      events.push('readback');
      return mode === 'lost-readback' ? new Response(null, { status: 503 }) : new Response(bytes);
    });
    let reserved: { operationId: string; attemptId: string; captureId: string } | undefined;
    if (mode === 'reserved-reopen') {
      const cut = deferred<void>(),
        add = IDBObjectStore.prototype.add;
      const spy = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
        this: IDBObjectStore,
        v,
        k
      ) {
        const req = add.call(this, v, k);
        if (this.name === ATTEMPT_STORE) {
          req.addEventListener(
            'success',
            () => {
              this.transaction.oncomplete = null;
            },
            { once: true }
          );
          void terminal(this.transaction).then(() => cut.resolve());
        }
        return req;
      });
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const lost = run('start');
        await cut.promise;
        await vi.advanceTimersByTimeAsync(10_010);
        expect(await lost).toMatchObject({ state: 'unknown', charged: 0 });
        expect(events).toEqual([]);
      } finally {
        vi.useRealTimers();
        spy.mockRestore();
      }
      const source = await readManualSource(t.factory, t.owner.slotId, t.id);
      const before = (await inspectAttempt(t.factory, source.identity))!;
      reserved = {
        operationId: before.operationId,
        attemptId: before.attemptId,
        captureId: before.captureId,
      };
      vi.resetModules(); // no active window/offer/worker grant survives; real IDB factory remains.
      startRoute = (await import('../../src/background/claude-manual-route')).routeClaudeManual;
      reverseRoute = (await import('../../src/background/claude-manual-transport'))
        .routeManualTransport;
      const other = t.source.url.replace(/a$/u, 'b');
      expect((await run('inspect', other)).state).toBe('stopped');
      expect((await run('start', other)).state).toBe('stopped');
      expect(await run('inspect')).toMatchObject({ state: 'reserved', charged: 1 });
      expect(events).toEqual([]);
    }
    const receipt = await run('start');
    expect(permissions).toHaveBeenCalledWith({
      origins: ['https://claude.ai/*', 'http://127.0.0.1/*'],
    });
    expect(receipt.state).toBe(
      {
        nonempty: 'confirmed',
        empty: 'confirmed-empty',
        'scope-mismatch': 'scope-stopped',
        'lost-readback': 'unknown',
        'reserved-reopen': 'confirmed',
      }[mode]
    );
    expect(events.filter(e => e === 'detail')).toHaveLength(1);
    const kinds =
      mode === 'nonempty' || mode === 'reserved-reopen'
        ? ['responses/conversation.json', 'manifest.json', 'canonical/liska-thread-1.json']
        : mode === 'empty'
          ? ['responses/conversation.json', 'manifest.json']
          : mode === 'lost-readback'
            ? ['responses/conversation.json']
            : [];
    const { identity } = await readManualSource(t.factory, t.owner.slotId, t.id);
    const operation = (await inspectAttempt(t.factory, identity))!;
    if (reserved) expect(operation).toMatchObject({ ...reserved, charge: 1 });
    expect([...files.keys()]).toEqual(
      kinds.map(
        k =>
          '/vault/Liska/_liska-archive/' +
          operation.prepared?.legacyRoutingDigest +
          '/' +
          operation.captureId +
          '/' +
          k
      )
    );
    if (files.size) expect(new TextDecoder().decode([...files.values()][0])).toBe(body);
    if (files.size > 1) {
      const manifest = JSON.parse(new TextDecoder().decode([...files.values()][1]));
      expect(manifest.captureId).toBe(operation.captureId);
      expect(manifest.artifacts[0].sha256).toBe(await hashText(body));
      expect(receipt.verifiedArtifacts).toBe(files.size);
    }
    const before = [...events];
    expect(await run('inspect')).toEqual(receipt);
    expect(await run('start')).toEqual(receipt);
    if (mode === 'nonempty' || mode === 'empty') {
      const folder = t.settings.vaultPath;
      t.settings.vaultPath = 'Elsewhere';
      for (const command of ['inspect', 'start'] as const) {
        expect(await run(command)).toEqual({ ...receipt, state: 'destination-unverified' });
      }
      t.settings.vaultPath = ' ' + folder + ' ';
      t.settings.obsidianUrl += '/';
      expect(await run('inspect')).toEqual(receipt);
      expect(await inspectAttempt(t.factory, identity)).toEqual(operation);
    }
    expect(events).toEqual(before);
  }
);
