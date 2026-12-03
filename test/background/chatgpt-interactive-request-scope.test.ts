// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readInteractiveRequestScope,
  startInteractiveRequestScope,
} from '../../src/background/chatgpt-interactive-request-scope';
import { routeChatGptInteractiveRequestScope } from '../../src/background/chatgpt-interactive-request-scope-route';
import {
  REQUEST_SCOPE_SESSION_KEY as KEY,
  snapshotScopeRecord,
  type ScopeIdentity,
} from '../../src/background/chatgpt-interactive-request-scope-session';
import {
  closeRequestScopeTab,
  pollRequestScope,
} from '../../src/background/chatgpt-interactive-request-scope-probe';
import { startInteractiveGrammar } from '../../src/background/chatgpt-interactive-grammar';
import { INTERACTIVE_GRAMMAR_SESSION_KEY as GRAMMAR_KEY } from '../../src/background/chatgpt-interactive-grammar-session';
import { startInteractiveHeaderNames } from '../../src/background/chatgpt-interactive-header-names';
import { HEADER_NAMES_SESSION_KEY as NAMES_KEY } from '../../src/background/chatgpt-interactive-header-names-session';
import { routeChatGptRequestGrammar } from '../../src/background/chatgpt-request-grammar-route';
import type { BrowserApi } from '../../src/background/chatgpt-request-grammar-probe';
import {
  READ_REQUEST_SCOPE as READ,
  START_REQUEST_SCOPE as START,
} from '../../src/lib/chatgpt-interactive-request-scope-contract';
import {
  REQUEST_SCOPE_BIRTH,
  REQUEST_SCOPE_KIND,
  REQUEST_SCOPE_MARKER,
  REQUEST_SCOPE_SCHEMA,
  REQUEST_SCOPE_WIRE,
} from '../../src/lib/chatgpt-interactive-request-scope-wire';
import { INTERACTIVE_GRAMMAR_SCHEMA } from '../../src/lib/chatgpt-interactive-grammar-contract';
import {
  HEADER_NAMES_SCHEMA,
  headerNamesOutcome,
} from '../../src/lib/chatgpt-interactive-header-names-evidence';

const root = 'https://chatgpt.com/';
const source = { tabId: 7, windowId: 2 };
const target = { ...source, url: root + 'c/PRIVATE_SOURCE' };
const sender = { id: 'ext', url: 'chrome-extension://ext/src/popup/index.html' };
const runId = '11111111-1111-1111-1111-111111111111';
const nonce = '22222222-2222-2222-2222-222222222222';
const other = '33333333-3333-3333-3333-333333333333';
const doc = 'document-one';
const replacement = 'other-document';
const tabId = 19;
const identity: ScopeIdentity = {
  schema: REQUEST_SCOPE_SCHEMA,
  kind: REQUEST_SCOPE_KIND,
  runId,
  startedAt: 1000,
  deadlineAt: 26000,
};
const token = nonce + '.21000';
const marker = root + REQUEST_SCOPE_MARKER + token;
const birth = REQUEST_SCOPE_BIRTH + 'marker:' + token;
const digest = 'ab'.repeat(32);
const wire = (value: string) => REQUEST_SCOPE_WIRE + nonce + ':' + value;
const observed = wire('observed:init-tuples:' + digest);
const ready = wire('ready');
const owner = { nonce, tabId, windowId: source.windowId, documentId: doc, allowActive: false };
const permit = async () => true;
const view = (state: Record<string, unknown>) => ({ schema: REQUEST_SCOPE_SCHEMA, ...state });
const blocked = view({ state: 'blocked', code: 'cleanup-uncertain' });
const publicObserved = view({ state: 'final', status: 'observed', cleanup: 'closed' });
const privateObserved = {
  status: 'observed',
  cleanup: 'closed',
  digest,
  carrier: 'init-tuples',
  scopeBinding: 'unresolved',
  responseOwner: 'unresolved',
  principal: 'unresolved',
};
const entry = (result: unknown, documentId = doc, frameId = 0) => [{ result, documentId, frameId }];
const stopped = (code: string, cleanup = 'closed') =>
  view({ state: 'final', status: 'stopped', code, cleanup });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function harness(...wires: unknown[]) {
  const state = {
    sourceActive: true,
    sourceUrl: target.url,
    present: true,
    active: false,
    url: marker,
    pendingUrl: undefined as string | undefined,
    windowId: source.windowId,
    birth: birth as unknown,
    birthDocument: doc,
    mainDocument: doc,
    closedConfirmed: false,
  };
  const records = new Map<string, unknown>();
  const reads = (key: string) =>
    records.has(key) ? { [key]: structuredClone(records.get(key)) } : {};
  const events: string[] = [];
  const writes: { key: string; snapshot: unknown; confirmed: boolean }[] = [];
  const durable = () => records.get(KEY) as { phase?: string; outcome?: unknown } | undefined;
  const storage = {
    get: vi.fn(async (key: string) => reads(key)),
    set: vi.fn(async (items: Record<string, unknown>) => {
      for (const [key, item] of Object.entries(items)) {
        events.push('set:' + (item as { phase: string }).phase);
        writes.push({ key, snapshot: structuredClone(item), confirmed: state.closedConfirmed });
        records.set(key, structuredClone(item));
      }
    }),
  };
  const tab = () => ({
    id: tabId,
    active: state.active,
    windowId: state.windowId,
    url: state.url,
    pendingUrl: state.pendingUrl,
  });
  const tabs = {
    query: vi.fn(async (filter: { active?: boolean }) => {
      if (filter.active) {
        const selected = {
          id: source.tabId,
          windowId: source.windowId,
          active: state.sourceActive,
          url: state.sourceUrl,
        };
        return [selected];
      }
      events.push('global-query');
      state.closedConfirmed = !state.present;
      return state.present ? [tab()] : [];
    }),
    get: vi.fn(async () => {
      if (!state.present) throw new Error('PRIVATE_ABSENT');
      return tab();
    }),
    create: vi.fn(async (_options: { windowId: number; url: string; active: false }) => {
      events.push('create');
      return { id: tabId, windowId: source.windowId } as { id?: number; windowId?: number };
    }),
    update: vi.fn(async () => {
      events.push('activate');
      state.active = true;
      return tab();
    }),
    remove: vi.fn(async () => {
      events.push('remove');
      state.present = false;
    }),
  };
  const execute = vi.fn<BrowserApi['scripting']['executeScript']>(async injection => {
    events.push(injection.world);
    return injection.world === 'ISOLATED'
      ? entry(state.birth, state.birthDocument)
      : entry(wires.length ? wires.shift() : wire('pending'), state.mainDocument);
  });
  vi.stubGlobal('chrome', {
    runtime: { id: sender.id, getURL: () => sender.url },
    storage: { session: storage },
    tabs,
    scripting: { executeScript: execute },
  });
  return { state, records, reads, events, writes, durable, tabs, storage, execute };
}

function assertPrivacy(h: ReturnType<typeof harness>, success = false) {
  const leak = /PRIVATE_|https:\/\/|scopeKey|preimage|chatgpt-account-id/;
  for (const write of h.writes) {
    expect(write.key).toBe(KEY);
    expect(JSON.stringify(write.snapshot)).not.toMatch(leak);
    const snapshot = write.snapshot as { phase: string; outcome?: unknown };
    if (snapshot.phase === 'final' && success) {
      expect(write.confirmed).toBe(true);
      expect(snapshot.outcome).toEqual(privateObserved);
    } else {
      expect(JSON.stringify(snapshot)).not.toMatch(new RegExp('digest|' + digest));
      if (snapshot.phase !== 'final') expect(snapshot).not.toHaveProperty('outcome');
    }
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1000);
  vi.spyOn(crypto, 'randomUUID')
    .mockReturnValueOnce(runId)
    .mockReturnValueOnce(nonce)
    .mockReturnValue(other);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('interactive request-scope worker ownership and session privacy', () => {
  it('uses common-start marker timing, validates the ready document before activation, and publishes only after global absence', async () => {
    const h = harness(ready, ready, observed);
    const close = deferred<void>();
    h.tabs.remove.mockImplementationOnce(() => close.promise);
    const popupGone = vi.fn(() => {
      throw new Error('PRIVATE_POPUP_CLOSED');
    });
    expect(
      routeChatGptInteractiveRequestScope(
        START,
        { action: START, source },
        sender,
        popupGone,
        permit
      )
    ).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    expect(popupGone).toHaveBeenCalledExactlyOnceWith(
      view({ state: 'running', phase: 'preparing' })
    );
    expect(h.tabs.create).toHaveBeenCalledExactlyOnceWith({
      windowId: source.windowId,
      url: marker,
      active: false,
    });
    expect(h.events).toEqual([
      'set:reserved',
      'set:creating',
      'create',
      'set:bound',
      'ISOLATED',
      'set:pinned',
      'MAIN',
      'set:ready',
      'MAIN',
      'activate',
      'MAIN',
      'set:closing',
      'ISOLATED',
    ]);
    const main = h.execute.mock.calls.filter(([inject]) => inject.world === 'MAIN');
    expect(main).toHaveLength(3);
    for (const [inject] of main)
      expect(inject).toMatchObject({
        world: 'MAIN',
        target: { tabId, documentIds: [doc] },
        injectImmediately: true,
        args: [token],
      });
    expect(h.durable()?.phase).toBe('closing');
    expect(await readInteractiveRequestScope()).toEqual(
      view({ state: 'running', phase: 'finishing' })
    );
    assertPrivacy(h);
    h.state.present = false;
    close.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(h.events.slice(-2)).toEqual(['global-query', 'set:final']);
    expect(h.durable()?.outcome).toEqual(privateObserved);
    const result = deferred<unknown>();
    expect(
      routeChatGptInteractiveRequestScope(READ, { action: READ }, sender, result.resolve, permit)
    ).toBe(true);
    expect(await result.promise).toEqual(publicObserved);
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    assertPrivacy(h, true);
  });

  it('keeps the time budget across permission and tabs.create delays; late readiness never activates', async () => {
    const h = harness(ready, ready);
    const permission = deferred<boolean>();
    const creation = deferred<{ id: number; windowId: number }>();
    h.tabs.create.mockImplementationOnce(() => creation.promise);
    const start = startInteractiveRequestScope(source, () => permission.promise);
    await vi.advanceTimersByTimeAsync(10_000);
    permission.resolve(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(await start).toEqual(view({ state: 'running', phase: 'preparing' }));
    expect(h.tabs.create.mock.calls[0][0].url).toBe(marker);
    await vi.advanceTimersByTimeAsync(10_000);
    creation.resolve({ id: tabId, windowId: source.windowId });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(stopped('page-timeout'));
    expect(h.tabs.update).not.toHaveBeenCalled();
    assertPrivacy(h);
  });

  it('rechecks source selection and exact root/conversation URL internally before create', async () => {
    const h = harness(observed);
    const first = { id: source.tabId, windowId: source.windowId, active: true, url: target.url };
    h.tabs.query.mockResolvedValueOnce([first]).mockResolvedValueOnce([{ ...first, url: root }]);
    expect(await startInteractiveRequestScope(source, permit)).toMatchObject({ state: 'running' });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(stopped('source-required', 'not-created'));
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    assertPrivacy(h);
  });

  it('stops at +25 seconds if polling or cleanup exhausted the worker deadline (no digest)', async () => {
    const pending = harness(wire('pending'));
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await readInteractiveRequestScope()).toEqual(stopped('worker-timeout'));
    assertPrivacy(pending);
    vi.setSystemTime(1000);
    vi.mocked(crypto.randomUUID).mockReturnValueOnce(runId).mockReturnValueOnce(nonce);
    const closing = harness(observed);
    closing.tabs.remove.mockImplementationOnce(async () => {
      vi.setSystemTime(identity.deadlineAt);
      closing.state.present = false;
    });
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(stopped('worker-timeout'));
    assertPrivacy(closing);
  });

  it('times out a late create without polling a new document and removes only its exact ID', async () => {
    const h = harness(observed);
    const creation = deferred<{ id: number; windowId: number }>();
    h.tabs.create.mockImplementationOnce(() => creation.promise);
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(h.durable()?.phase).toBe('creating');
    expect(h.execute).not.toHaveBeenCalled();
    creation.resolve({ id: tabId, windowId: source.windowId });
    await vi.advanceTimersByTimeAsync(0);
    expect(h.execute.mock.calls.map(([call]) => call.world)).toEqual(['ISOLATED']);
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    expect(await readInteractiveRequestScope()).toEqual(stopped('worker-timeout'));
    assertPrivacy(h);
  });

  it('does not treat successful remove alone as closure and blocks without a pseudonym', async () => {
    const h = harness(observed);
    h.tabs.remove.mockImplementationOnce(async () => {
      /* Track a tab still seen elsewhere. */
    });
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.durable()?.phase).toBe('blocked');
    expect(await readInteractiveRequestScope()).toEqual(blocked);
    expect(await startInteractiveRequestScope(source, permit)).toEqual(blocked);
    expect(h.tabs.create).toHaveBeenCalledOnce();
    expect(h.tabs.remove).toHaveBeenCalledOnce();
    assertPrivacy(h);
    h.state.present = false;
    expect(await readInteractiveRequestScope()).toEqual(
      view({ state: 'final', status: 'interrupted', cleanup: 'closed' })
    );
    assertPrivacy(h);
  });

  it('never closes a moved/replaced/pending tab or the selected source', async () => {
    for (const change of ['replacement', 'pending', 'moved', 'wrong-create-id']) {
      vi.mocked(crypto.randomUUID).mockReturnValueOnce(runId).mockReturnValueOnce(nonce);
      const h = harness(observed);
      if (change === 'wrong-create-id')
        h.tabs.create.mockResolvedValueOnce({ id: source.tabId, windowId: source.windowId });
      else
        h.execute.mockImplementation(async call => {
          if (call.world === 'ISOLATED') return entry(birth, h.state.birthDocument);
          if (change === 'replacement') h.state.birthDocument = replacement;
          if (change === 'pending') h.state.pendingUrl = marker;
          if (change === 'moved') h.state.windowId += 1;
          return entry(observed);
        });
      await startInteractiveRequestScope(source, permit);
      await vi.advanceTimersByTimeAsync(0);
      expect(await readInteractiveRequestScope()).toEqual(blocked);
      expect(h.tabs.remove).not.toHaveBeenCalled();
      expect(h.tabs.update).not.toHaveBeenCalled();
      assertPrivacy(h);
    }
  });

  it('blocks a same-marker replacement made during the final navigation revalidation', async () => {
    const h = harness(observed);
    const get = h.tabs.get.getMockImplementation()!;
    let cleanupReads = 0;
    h.tabs.get.mockImplementation(async () => {
      if (h.durable()?.phase === 'closing' && ++cleanupReads === 2) {
        // A reload can have the same URL and valid nonce-bearing birth, but not the pinned ID.
        h.state.birthDocument = replacement;
      }
      return get();
    });
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(cleanupReads).toBe(2);
    expect(h.state.url).toBe(marker);
    expect(h.state.present).toBe(true);
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.durable()?.phase).toBe('blocked');
    expect(await readInteractiveRequestScope()).toEqual(blocked);
    expect(h.writes.some(({ snapshot }) => (snapshot as { phase: string }).phase === 'final')).toBe(
      false
    );
    assertPrivacy(h);
  });

  it('makes birth the last proof before Chrome’s non-atomic remove by tab ID', async () => {
    const h = harness();
    const get = h.tabs.get.getMockImplementation()!;
    h.tabs.get.mockImplementation(async () => {
      h.events.push('tab-get');
      return get();
    });
    h.tabs.remove.mockImplementationOnce(async () => {
      // Chrome may replace the document after proof, before applying the ID-only removal.
      // Absence confirms the ID is gone, not which document the browser actually closed.
      h.events.push('remove-by-id');
      h.state.birthDocument = replacement;
      h.state.present = false;
    });
    const api = { tabs: h.tabs, scripting: { executeScript: h.execute } };
    expect(
      await closeRequestScopeTab(api, identity, owner, false, async () => {
        h.events.push('lease');
      })
    ).toBe(true);
    expect(h.events).toEqual([
      'lease',
      'tab-get',
      'tab-get',
      'ISOLATED',
      'remove-by-id',
      'global-query',
    ]);
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    expect(h.state.birthDocument).toBe(replacement);
    expect(h.storage.set).not.toHaveBeenCalled();
  });

  it.each(['before-close', 'after-close'])(
    'restarts cleanup-only %s even if old memory held a success',
    async when => {
      const h = harness(observed);
      const oldBlockedAt = deferred<void>();
      if (when === 'before-close') h.tabs.remove.mockImplementationOnce(() => oldBlockedAt.promise);
      else
        h.tabs.query.mockImplementation(async filter => {
          if (filter.active)
            return [{ id: source.tabId, windowId: source.windowId, active: true, url: target.url }];
          h.state.closedConfirmed = true;
          h.storage.get.mockImplementationOnce(async key => {
            await oldBlockedAt.promise;
            return h.reads(key);
          });
          return [];
        });
      await startInteractiveRequestScope(source, permit);
      await vi.advanceTimersByTimeAsync(0);
      expect(h.durable()?.phase).toBe('closing');
      expect(h.state.present).toBe(when === 'before-close');
      expect(h.execute.mock.calls.filter(([call]) => call.world === 'MAIN')).toHaveLength(1);
      assertPrivacy(h);
      if (when === 'after-close') h.tabs.query.mockResolvedValue([]);
      vi.resetModules();
      const restarted = await import('../../src/background/chatgpt-interactive-request-scope');
      expect(await restarted.readInteractiveRequestScope()).toEqual(
        view({
          state: 'final',
          status: 'interrupted',
          cleanup: 'closed',
        })
      );
      expect(h.execute.mock.calls.filter(([call]) => call.world === 'MAIN')).toHaveLength(1);
      oldBlockedAt.resolve();
      await vi.advanceTimersByTimeAsync(0);
      expect(
        h.writes.filter(write => (write.snapshot as { phase: string }).phase === 'final')
      ).toHaveLength(1);
      assertPrivacy(h);
    }
  );

  it('stale generation after confirmed closure cannot finalize over the new lease', async () => {
    const h = harness(observed);
    h.tabs.remove.mockImplementationOnce(async () => {
      h.state.present = false;
      h.records.set(KEY, { ...identity, runId: other, phase: 'reserved' });
    });
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.records.get(KEY)).toEqual({ ...identity, runId: other, phase: 'reserved' });
    expect(h.writes.some(write => (write.snapshot as { phase: string }).phase === 'final')).toBe(
      false
    );
    assertPrivacy(h);
  });

  it.each([
    [null, 'birth-unavailable', false],
    [REQUEST_SCOPE_BIRTH + 'other', 'navigation-changed', false],
    [birth.replace(nonce, other), 'navigation-changed', false],
    [birth.replace('21000', '21001'), 'navigation-changed', false],
    [birth.replace('/1:', '/2:'), 'result-invalid', false],
    [birth + '\n', 'result-invalid', false],
    [birth, 'unused', true],
  ] as const)(
    'admits only exact birth and pinned top-frame document (%#)',
    async (witness, _stop, wrongDoc) => {
      const h = harness(observed);
      h.state.birth = witness;
      if (wrongDoc) h.state.mainDocument = replacement;
      await startInteractiveRequestScope(source, permit);
      await vi.advanceTimersByTimeAsync(0);
      expect(h.tabs.update).not.toHaveBeenCalled();
      if (wrongDoc)
        expect(await readInteractiveRequestScope()).toEqual(stopped('document-replaced'));
      else {
        expect(h.execute.mock.calls.every(([call]) => call.world === 'ISOLATED')).toBe(true);
        expect(await readInteractiveRequestScope()).toEqual(blocked);
      }
      assertPrivacy(h);
    }
  );

  it.each([
    [null, 'birth-unavailable'],
    [REQUEST_SCOPE_BIRTH + 'other', 'navigation-changed'],
    [REQUEST_SCOPE_BIRTH + 'marker:' + other + '.21000', 'navigation-changed'],
    [birth + '&extra', 'result-invalid'],
    [birth.replace('/1:', '/2:'), 'result-invalid'],
    [{ marker: birth }, 'result-invalid'],
  ])('reports the tied exact birth classification before cleanup (%#)', async (witness, code) => {
    const h = harness();
    h.state.birth = witness;
    const pin = vi.fn();
    const activate = vi.fn();
    const run = {
      api: { tabs: h.tabs, scripting: { executeScript: h.execute } },
      id: identity,
      windowId: source.windowId,
      remaining: () => identity.deadlineAt - Date.now(),
    };
    expect(
      await pollRequestScope(
        run,
        { ...owner, documentId: null },
        {
          pin,
          activate,
          allowsActive: () => false,
        }
      )
    ).toEqual({ status: 'stopped', code });
    expect(pin).not.toHaveBeenCalled();
    expect(activate).not.toHaveBeenCalled();
  });

  it.each([
    [wire('pending'), ready, 'result-invalid'],
    [wire('pending'), REQUEST_SCOPE_WIRE + 'missing', 'result-invalid'],
    [wire('pending'), wire('not-armed'), 'result-invalid'],
    [REQUEST_SCOPE_WIRE + 'missing', observed, 'observed'],
    [ready, wire('pending'), 'observed'],
  ])(
    'admits only monotone wire progress and never activates after a pending/terminal candidate (%#)',
    async (first, second, code) => {
      const h = harness(first, second, observed);
      await startInteractiveRequestScope(source, permit);
      await vi.advanceTimersByTimeAsync(200);
      expect(await readInteractiveRequestScope()).toEqual(
        code === 'observed' ? publicObserved : stopped(code)
      );
      expect(h.tabs.update).not.toHaveBeenCalled();
      assertPrivacy(h, code === 'observed');
    }
  );

  it.each(['not top-frame', 'malformed document', 'late document', 'MAIN rejection'])(
    'fails closed with fixed handling of malformed/failed MAIN results: %s',
    async scenario => {
      const h = harness(observed);
      h.execute.mockImplementation(async injection => {
        if (injection.world === 'ISOLATED') return entry(birth);
        if (scenario === 'not top-frame') return entry(observed, doc, 1);
        if (scenario === 'malformed document') return entry(observed, 'bad');
        if (scenario === 'late document') {
          vi.setSystemTime(identity.deadlineAt);
          return entry(observed);
        }
        throw 'PRIVATE_SCRIPT_EXCEPTION';
      });
      await startInteractiveRequestScope(source, permit);
      await vi.advanceTimersByTimeAsync(0);
      const code =
        scenario === 'late document'
          ? 'worker-timeout'
          : scenario === 'MAIN rejection'
            ? 'document-replaced'
            : 'result-invalid';
      expect(await readInteractiveRequestScope()).toEqual(stopped(code));
      expect(h.tabs.update).not.toHaveBeenCalled();
      assertPrivacy(h);
    }
  );

  it.each(['reject', 'worker timeout', 'invalid frame'])(
    'does not grant birth for an invalid ISOLATED call: %s',
    async scenario => {
      const h = harness(observed);
      h.execute.mockImplementationOnce(async () => {
        if (scenario === 'reject') throw 'PRIVATE_SCRIPT_EXCEPTION';
        if (scenario === 'worker timeout') return new Promise(() => {});
        return entry(birth, doc, 1);
      });
      await startInteractiveRequestScope(source, permit);
      await vi.advanceTimersByTimeAsync(scenario === 'worker timeout' ? 25_000 : 0);
      // First proof fails but cleanup can prove and close that exact newly-created tab.
      expect(h.execute.mock.calls.every(([call]) => call.world === 'ISOLATED')).toBe(true);
      expect(await readInteractiveRequestScope()).toEqual(
        stopped(
          scenario === 'reject'
            ? 'birth-unavailable'
            : scenario === 'invalid frame'
              ? 'result-invalid'
              : 'worker-timeout'
        )
      );
      assertPrivacy(h);
    }
  );

  it('never marks a bound-only recovered waiting navigation as safely owned', async () => {
    const h = harness();
    h.state.url = 'about:blank';
    h.records.set(KEY, { ...identity, phase: 'bound', owner: { ...owner, documentId: null } });
    expect(await readInteractiveRequestScope()).toEqual(blocked);
    expect(h.durable()?.phase).toBe('blocked');
    expect(h.execute).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    assertPrivacy(h);
  });

  it('reconciles a reserved-only lease and never dispatches a runtime action during reopen', async () => {
    const h = harness();
    h.records.set(KEY, { ...identity, phase: 'reserved' });
    expect(await readInteractiveRequestScope()).toEqual(
      view({ state: 'final', status: 'interrupted', cleanup: 'not-created' })
    );
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.execute).not.toHaveBeenCalled();
    expect(await startInteractiveRequestScope(source, permit)).toEqual(
      view({ state: 'error', code: 'session-unavailable' })
    );
    assertPrivacy(h);
  });

  it.each([
    'create rejection',
    'uncertain global query',
    'unusable global query',
    'source missing',
    'get rejected',
    'birth changes during cleanup',
  ])('returns bounded outcomes on Chrome or source failures: %s', async scenario => {
    const h = harness(observed);
    if (scenario === 'source missing') {
      h.state.sourceActive = false;
      expect(await startInteractiveRequestScope(source, permit)).toEqual(
        view({ state: 'error', code: 'source-required' })
      );
      expect(h.tabs.create).not.toHaveBeenCalled();
      return;
    }
    if (scenario === 'get rejected') h.tabs.get.mockRejectedValueOnce('PRIVATE_GET_FAILURE');
    if (scenario === 'create rejection')
      h.tabs.create.mockRejectedValueOnce('PRIVATE_CREATE_FAILURE');
    if (scenario === 'uncertain global query' || scenario === 'unusable global query') {
      h.tabs.query.mockImplementation(async info => {
        if (!info.active) {
          if (scenario === 'uncertain global query') throw 'PRIVATE_QUERY_FAILURE';
          return [{}] as never;
        }
        return [{ id: source.tabId, windowId: source.windowId, active: true, url: target.url }];
      });
    }
    if (scenario === 'birth changes during cleanup') {
      h.execute.mockImplementation(async injection => {
        if (injection.world === 'MAIN') {
          h.state.url = 'https://example.invalid/PRIVATE';
          return entry(observed);
        }
        return entry(birth);
      });
    }
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    const expected =
      scenario === 'create rejection'
        ? stopped('tab-unavailable', 'not-created')
        : scenario === 'get rejected'
          ? stopped('tab-unavailable')
          : blocked;
    expect(await readInteractiveRequestScope()).toEqual(expected);
    assertPrivacy(h);
  });

  it('tests live preparing/ready states while creation and activation remain pending', async () => {
    const h = harness(ready, ready, observed);
    const creating = deferred<{ id: number; windowId: number }>();
    const activating = deferred<Awaited<ReturnType<typeof h.tabs.update>>>();
    h.tabs.create.mockReturnValueOnce(creating.promise);
    h.tabs.update.mockReturnValueOnce(activating.promise);
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(
      view({ state: 'running', phase: 'preparing' })
    );
    creating.resolve({ id: tabId, windowId: source.windowId });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(view({ state: 'running', phase: 'ready' }));
    h.state.active = true;
    activating.resolve(await h.tabs.get());
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveRequestScope()).toEqual(publicObserved);
    assertPrivacy(h, true);
  });

  it('validates the exact generation both before cleanup and before final commit', async () => {
    const h = harness(observed);
    const original = h.storage.set.getMockImplementation()!;
    h.storage.set.mockImplementation(async items => {
      await original(items);
      if (h.durable()?.phase === 'closing')
        h.records.set(KEY, { ...identity, runId: other, phase: 'reserved' });
    });
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.durable()?.phase).toBe('reserved');
    assertPrivacy(h);
  });

  it('rejects malformed private and active payloads rather than reusing them as generation evidence', async () => {
    const valid = { ...identity, phase: 'final', finishedAt: 1500, outcome: privateObserved };
    expect(snapshotScopeRecord(valid)).toEqual(valid);
    const invalid = [
      undefined,
      null,
      {},
      { ...valid, kind: 'interactive-header-names' },
      { ...valid, schema: HEADER_NAMES_SCHEMA },
      { ...valid, runId: 'bad' },
      { ...valid, startedAt: -1 },
      { ...valid, startedAt: 10_000_000_000_000 },
      { ...valid, deadlineAt: 25000 },
      { ...valid, finishedAt: 999 },
      { ...valid, finishedAt: 26000 },
      { ...valid, finishedAt: '1500' },
      { ...valid, outcome: null },
      { ...valid, outcome: { ...privateObserved, responseOwner: 'resolved' } },
      { ...valid, outcome: { ...privateObserved, scopeBinding: 'resolved' } },
      { ...valid, outcome: { ...privateObserved, principal: 'resolved' } },
      { ...valid, outcome: { ...privateObserved, carrier: 'request-tuples' } },
      { ...valid, outcome: { ...privateObserved, digest: '0' } },
      { ...valid, outcome: { ...privateObserved, cleanup: 'not-created' } },
      { ...valid, outcome: { status: 'stopped', cleanup: 'closed', code: 'PRIVATE' } },
      { ...valid, outcome: { status: 'interrupted', cleanup: 'other' } },
      { ...identity, phase: 'ready', owner },
      { ...identity, phase: 'bound', owner },
      { ...identity, phase: 'pinned', owner: { ...owner, allowActive: true } },
      { ...identity, phase: 'pinned', owner: { ...owner, documentId: null } },
      { ...identity, phase: 'closing', owner: { ...owner, documentId: false } },
      { ...identity, phase: 'closing', owner: { ...owner, documentId: 'short' } },
      { ...identity, phase: 'closing', owner: { ...owner, documentId: null, allowActive: true } },
      { ...identity, phase: 'closing', owner: { ...owner, nonce: 'bad' } },
      { ...identity, phase: 'closing', owner: { ...owner, tabId: -1 } },
      { ...identity, phase: 'closing', owner: { ...owner, windowId: -1 } },
      { ...identity, phase: 'closing', owner: { ...owner, allowActive: 'yes' } },
      { ...identity, phase: 'closing', owner, digest },
    ];
    for (const record of invalid) expect(() => snapshotScopeRecord(record)).toThrow();
    const h = harness();
    h.records.set(KEY, invalid[2]);
    expect(await readInteractiveRequestScope()).toEqual(
      view({ state: 'error', code: 'session-unavailable' })
    );
    expect(await startInteractiveRequestScope(source, permit)).toEqual(
      view({ state: 'error', code: 'session-unavailable' })
    );
    expect(h.writes).toEqual([]);
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it.each([
    [wire('stopped:invalid-header-value'), 'invalid-header-value'],
    [wire('stopped:PRIVATE_PROVIDER_ERROR'), 'result-invalid'],
    [observed.replace(nonce, other), 'result-invalid'],
    [observed.replace('/1:', '/2:'), 'result-invalid'],
    [wire('observed:request-record:' + digest), 'result-invalid'],
    [wire('observed:init-record:' + digest + '\n'), 'result-invalid'],
    [REQUEST_SCOPE_WIRE + 'route-mismatch', 'navigation-changed'],
    [wire('not-armed'), 'hook-unavailable'],
  ])('strictly rejects or stops a pinned malformed/terminal wire (%#)', async (result, code) => {
    const h = harness(result);
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(stopped(code));
    expect(h.tabs.update).not.toHaveBeenCalled();
    assertPrivacy(h);
  });

  it('handles lost worker preflight and rejects invalid messages/senders without touching browser APIs', async () => {
    const h = harness();
    expect(await readInteractiveRequestScope()).toEqual(view({ state: 'idle' }));
    const callback = vi.fn();
    expect(
      routeChatGptInteractiveRequestScope(
        START,
        { action: START, source },
        { ...sender, tab: {} } as never,
        callback,
        permit
      )
    ).toBe(false);
    expect(callback).toHaveBeenLastCalledWith(view({ state: 'error', code: 'invalid-sender' }));
    for (const [action, message] of [
      [START, { action: START, source: target }],
      [READ, { action: READ, digest }],
    ] as const) {
      expect(routeChatGptInteractiveRequestScope(action, message, sender, callback, permit)).toBe(
        false
      );
      expect(callback).toHaveBeenLastCalledWith(view({ state: 'error', code: 'invalid-message' }));
    }
    expect(await startInteractiveRequestScope(source, async () => false)).toEqual(
      view({ state: 'error', code: 'permission-unavailable' })
    );
    const pending = startInteractiveRequestScope(source, () => new Promise<boolean>(() => {}));
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await pending).toEqual(view({ state: 'error', code: 'worker-timeout' }));
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.storage.set).not.toHaveBeenCalled();
  });
});

describe('symmetric admission of grammar and names leases', () => {
  const legacy = 'chatGptInteractiveHeaderNamesV1';
  const grammar = {
    ...identity,
    schema: INTERACTIVE_GRAMMAR_SCHEMA,
    kind: 'interactive-show-more',
  };
  const names = { ...identity, schema: HEADER_NAMES_SCHEMA, kind: 'interactive-header-names' };

  function startPassive() {
    const result = deferred<unknown>();
    expect(
      routeChatGptRequestGrammar(
        { action: 'probeChatGptRequestGrammar', target },
        sender,
        result.resolve,
        permit
      )
    ).toBe(true);
    return result.promise;
  }

  it.each([
    [GRAMMAR_KEY, { ...grammar, phase: 'reserved' }],
    [GRAMMAR_KEY, { tampered: true }],
    [NAMES_KEY, { ...names, phase: 'creating' }],
    [NAMES_KEY, { ...names, phase: 'final', junk: true }],
    [legacy, { ...names, schema: 'liska-chatgpt-interactive-header-names/1', phase: 'reserved' }],
    [legacy, null],
  ])('treats foreign %s records as read-only admission evidence (%#)', async (key, value) => {
    const h = harness();
    h.records.set(key, value);
    expect(await startInteractiveRequestScope(source, permit)).toEqual(
      view({ state: 'error', code: 'operation-in-progress' })
    );
    expect(h.records.get(key)).toEqual(value);
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it.each([
    { ...identity, phase: 'closing', owner },
    { phase: 'final', outcome: { digest } },
  ])(
    'scope lease blocks each grammar/header-names start without foreign reconciliation (%#)',
    async lease => {
      const h = harness();
      h.records.set(KEY, lease);
      expect(await startPassive()).toMatchObject({
        status: 'stopped',
        code: 'operation-in-progress',
      });
      expect(await startInteractiveGrammar(target, permit)).toMatchObject({
        state: 'error',
        code: 'operation-in-progress',
      });
      expect(await startInteractiveHeaderNames(target, permit)).toMatchObject({
        state: 'error',
        code: 'operation-in-progress',
      });
      expect(h.records.get(KEY)).toEqual(lease);
      expect(h.storage.set).not.toHaveBeenCalled();
      expect(h.tabs.create).not.toHaveBeenCalled();
      expect(h.tabs.remove).not.toHaveBeenCalled();
    }
  );

  it('permits valid foreign finals without changing their contents, including legacy names', async () => {
    const h = harness(observed);
    const namesOutcome = headerNamesOutcome(
      { birthVerified: true, mainReaderReached: true, observerReady: true },
      'closed',
      { status: 'observed', headerNames: ['content-type', 'x-unused'] }
    );
    for (const [key, schema] of [
      [NAMES_KEY, HEADER_NAMES_SCHEMA],
      [legacy, 'liska-chatgpt-interactive-header-names/1'],
    ]) {
      h.records.set(key, {
        ...names,
        schema,
        phase: 'final',
        finishedAt: 1002,
        outcome: namesOutcome,
      });
    }
    await startInteractiveRequestScope(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveRequestScope()).toEqual(publicObserved);
    for (const key of [NAMES_KEY, legacy])
      expect(h.records.get(key)).toMatchObject({ outcome: namesOutcome });
    assertPrivacy(h, true);
  });

  it('passive grammar owns the live flight first; scope owns it conversely across passive/interactive attempts', async () => {
    const h = harness(observed);
    const permission = deferred<boolean>();
    const passive = deferred<unknown>();
    routeChatGptRequestGrammar(
      { action: 'probeChatGptRequestGrammar', target },
      sender,
      passive.resolve,
      () => permission.promise
    );
    expect(await startInteractiveRequestScope(source, permit)).toEqual(
      view({ state: 'error', code: 'operation-in-progress' })
    );
    permission.resolve(false);
    expect(await passive.promise).toMatchObject({ code: 'permission-unavailable' });
    const create = deferred<{ id: number; windowId: number }>();
    h.tabs.create.mockImplementationOnce(() => create.promise);
    await startInteractiveRequestScope(source, permit);
    expect(await startPassive()).toMatchObject({ code: 'operation-in-progress' });
    expect(await startInteractiveGrammar(target, permit)).toMatchObject({
      code: 'operation-in-progress',
    });
    expect(await startInteractiveHeaderNames(target, permit)).toMatchObject({
      code: 'operation-in-progress',
    });
    create.resolve({ id: tabId, windowId: source.windowId });
    await vi.advanceTimersByTimeAsync(0);
    assertPrivacy(h, true);
  });
});
