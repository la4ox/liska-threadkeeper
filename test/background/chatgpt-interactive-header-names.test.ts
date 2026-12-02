// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readInteractiveHeaderNames,
  startInteractiveHeaderNames,
} from '../../src/background/chatgpt-interactive-header-names';
import { routeChatGptInteractiveHeaderNames } from '../../src/background/chatgpt-interactive-header-names-route';
import { HEADER_NAMES_SESSION_KEY as KEY } from '../../src/background/chatgpt-interactive-header-names-session';
import { startInteractiveGrammar } from '../../src/background/chatgpt-interactive-grammar';
import { INTERACTIVE_GRAMMAR_SESSION_KEY as GRAMMAR_KEY } from '../../src/background/chatgpt-interactive-grammar-session';
import { routeChatGptRequestGrammar } from '../../src/background/chatgpt-request-grammar-route';
import type { BrowserApi } from '../../src/background/chatgpt-request-grammar-probe';
import { INTERACTIVE_GRAMMAR_SCHEMA } from '../../src/lib/chatgpt-interactive-grammar-contract';
import { stopChatGptRequestGrammar } from '../../src/lib/chatgpt-request-grammar-contract';
import {
  READ_HEADER_NAMES as READ,
  START_HEADER_NAMES as START,
} from '../../src/lib/chatgpt-interactive-header-names-contract';
import {
  HEADER_NAMES_MARKER,
  HEADER_NAMES_SCHEMA,
  HEADER_NAMES_WIRE,
  headerNamesOutcome,
} from '../../src/lib/chatgpt-interactive-header-names-evidence';

const runId = '11111111-1111-1111-1111-111111111111';
const nonce = '22222222-2222-2222-2222-222222222222';
const other = '33333333-3333-3333-3333-333333333333';
const doc = 'doc-id-12345';
const root = 'https://chatgpt.com/';
const marker = root + HEADER_NAMES_MARKER + nonce;
const legacyKey = 'chatGptInteractiveHeaderNamesV1';
const legacySchema = 'liska-chatgpt-interactive-header-names/1';
const source = { tabId: 7, windowId: 2, url: root + 'c/PRIVATE_SOURCE' };
const tabId = 12;
const sender = { id: 'ext', url: 'chrome-extension://ext/src/popup/index.html' };
const birth = `liska-chatgpt-interactive-header-names-birth/2:marker:${nonce}`;
const wire = (value: string) => HEADER_NAMES_WIRE + nonce + ':' + value;
const ready = wire('ready');
const pending = wire('pending');
const observed = wire('observed:content-type,x-ready');
const entry = (result: unknown, documentId = doc) => [{ frameId: 0, documentId, result }];
const identity = {
  schema: HEADER_NAMES_SCHEMA,
  kind: 'interactive-header-names',
  runId,
  startedAt: 1_000,
  deadlineAt: 26_000,
};
const grammarIdentity = {
  ...identity,
  schema: INTERACTIVE_GRAMMAR_SCHEMA,
  kind: 'interactive-show-more',
};
const legacyIdentity = { ...identity, schema: legacySchema };
const legacyFinal = {
  ...legacyIdentity,
  phase: 'final',
  finishedAt: 1_000,
  outcome: headerNamesOutcome(
    { birthVerified: true, mainReaderReached: true, observerReady: true },
    'closed',
    { status: 'observed', headerNames: ['content-type', 'x-legacy-only'] }
  ),
};
const permit = async () => true;
const owner = { nonce, tabId, windowId: source.windowId, documentId: doc, allowActive: true };
const bound = { ...owner, documentId: null, allowActive: false };
const pinned = { ...owner, allowActive: false };
const stage = {
  ...identity,
  phase: 'staged',
  owner,
  evidence: {
    terminal: { status: 'observed', headerNames: ['content-type', 'x-ready'] },
    milestones: { birthVerified: true, mainReaderReached: true, observerReady: true },
  },
};
const uncertain = {
  schema: HEADER_NAMES_SCHEMA,
  state: 'interrupted',
  code: 'cleanup-uncertain',
  runId,
  cleanup: 'uncertain',
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function harness(...wires: unknown[]) {
  const state = {
    present: true,
    active: false,
    url: marker,
    pendingUrl: undefined as string | undefined,
    sourceUrl: source.url,
    birth: birth as unknown,
    mainDocument: doc,
  };
  const records = new Map<string, unknown>();
  const events: string[] = [];
  const tab = () => ({
    id: tabId,
    windowId: source.windowId,
    active: state.active,
    url: state.url,
    pendingUrl: state.pendingUrl,
  });
  const storage = {
    get: vi.fn(async (key: string) =>
      records.has(key) ? { [key]: structuredClone(records.get(key)) } : {}
    ),
    set: vi.fn(async (items: Record<string, unknown>) => {
      for (const [key, item] of Object.entries(items)) {
        events.push(`store:${(item as { phase: string }).phase}`);
        records.set(key, structuredClone(item));
      }
    }),
    remove: vi.fn(async (key: string) => void records.delete(key)),
    clear: vi.fn(async () => records.clear()),
  };
  const tabs = {
    query: vi.fn(async (query: { active?: boolean }) =>
      query.active
        ? [{ id: source.tabId, windowId: source.windowId, active: true, url: state.sourceUrl }]
        : state.present
          ? [tab()]
          : []
    ),
    get: vi.fn(async () => {
      if (!state.present) throw new Error('PRIVATE_ABSENT');
      return tab();
    }),
    create: vi.fn(async () => {
      events.push('create');
      return { id: tabId, windowId: source.windowId };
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
      ? entry(state.birth)
      : entry(wires.length ? wires.shift() : ready, state.mainDocument);
  });
  vi.stubGlobal('chrome', {
    runtime: { id: sender.id, getURL: () => sender.url },
    storage: { session: storage },
    tabs,
    scripting: { executeScript: execute },
  });
  return { state, records, events, tabs, storage, execute };
}

function passive(permitted = permit): Promise<unknown> {
  const result = deferred<unknown>();
  expect(
    routeChatGptRequestGrammar(
      { action: 'probeChatGptRequestGrammar', target: source },
      sender,
      result.resolve,
      permitted
    )
  ).toBe(true);
  return result.promise;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000);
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

describe('interactive header names session-owned lifecycle', () => {
  it('reserves before create, validates immediately before activation and survives popup closure', async () => {
    const h = harness(ready, ready, observed);
    const reply = vi.fn(() => {
      throw new Error('Popup closed');
    });
    expect(
      routeChatGptInteractiveHeaderNames(
        START,
        { action: START, target: source },
        sender,
        reply,
        permit
      )
    ).toBe(true);
    await vi.advanceTimersByTimeAsync(200);
    expect(reply).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ state: 'running', phase: 'preparing', runId })
    );
    expect(h.events).toEqual([
      'store:reserved',
      'store:creating',
      'create',
      'store:bound',
      'ISOLATED',
      'store:pinned',
      'MAIN',
      'store:ready',
      'MAIN',
      'activate',
      'MAIN',
      'store:staged',
      'ISOLATED',
      'remove',
      'store:final',
    ]);
    expect(h.tabs.create).toHaveBeenCalledExactlyOnceWith({
      windowId: 2,
      url: marker,
      active: false,
    });
    expect(h.tabs.update).toHaveBeenCalledExactlyOnceWith(tabId, { active: true });
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    expect(
      h.execute.mock.calls
        .filter(([call]) => call.world === 'MAIN')
        .every(
          ([call]) =>
            call.target.tabId === tabId &&
            call.target.documentIds[0] === doc &&
            call.args[0] === nonce
        )
    ).toBe(true);
    const read = deferred<unknown>();
    expect(
      routeChatGptInteractiveHeaderNames(READ, { action: READ }, sender, read.resolve, permit)
    ).toBe(true);
    const response = await read.promise;
    expect(response).toMatchObject({
      state: 'final',
      record: {
        outcome: {
          status: 'observed',
          cleanup: 'closed',
          scopeBinding: 'unresolved',
          probeDispatchCount: 0,
          birthVerified: true,
          mainReaderReached: true,
          observerReady: true,
          response: { redirected: false, urlMatches: true, httpStatus: 200, json: true },
          headerNames: ['content-type', 'x-ready'],
        },
      },
    });
    expect(JSON.stringify(response)).not.toMatch(
      /PRIVATE|https?:|documentId|tabId|windowId|nonce|allowActive/i
    );
    expect(h.tabs.create).toHaveBeenCalledOnce();
  });

  it.each([
    [observed],
    [pending, pending, observed],
    [ready, pending, observed],
    [ready, observed],
  ])(
    'lets an immediate or pending startup candidate win without activation (%#)',
    async (...wires) => {
      const h = harness(...wires);
      expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({ state: 'running' });
      await vi.advanceTimersByTimeAsync(300);
      expect(await readInteractiveHeaderNames()).toMatchObject({
        state: 'final',
        record: { outcome: { status: 'observed', cleanup: 'closed' } },
      });
      expect(h.tabs.update).not.toHaveBeenCalled();
      expect(h.tabs.create).toHaveBeenCalledOnce();
    }
  );

  it.each([
    ['fetch-rejected', wire('stopped:fetch-rejected')],
    ['page-timeout', wire('stopped:page-timeout')],
    ['hook-unavailable', wire('not-armed')],
    ['result-invalid', wire('observed:x,x')],
    ['result-invalid', `liska-chatgpt-interactive-header-names-wire/1:${nonce}:observed:x-old`],
    ['navigation-changed', HEADER_NAMES_WIRE + 'route-mismatch'],
  ])('stages and publishes only the fixed stop %s after exact cleanup', async (code, terminal) => {
    const h = harness(terminal);
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code, cleanup: 'closed' } },
    });
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
  });

  it('times out original pending candidate without activation, a retry, or deadline extension', async () => {
    const h = harness();
    h.execute.mockImplementation(async injection =>
      entry(injection.world === 'ISOLATED' ? birth : pending)
    );
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(24_999);
    expect(await readInteractiveHeaderNames()).toMatchObject({ state: 'running' });
    await vi.advanceTimersByTimeAsync(1);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'worker-timeout', cleanup: 'closed' } },
    });
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.create).toHaveBeenCalledOnce();
    expect(h.tabs.remove).toHaveBeenCalledOnce();
  });

  it.each([
    [null, 'birth-unavailable'],
    ['liska-chatgpt-interactive-header-names-birth/2:other', 'navigation-changed'],
    [`liska-chatgpt-interactive-header-names-birth/1:marker:${nonce}`, 'result-invalid'],
    [birth.replace(nonce, other), 'navigation-changed'],
    ['liska-chatgpt-request-grammar-birth/1:marker:' + nonce, 'result-invalid'],
    [{ leaked: 'PRIVATE' }, 'result-invalid'],
  ])('stops on bad action-specific birth before any MAIN read (%#)', async (witness, code) => {
    const h = harness(observed);
    h.execute.mockResolvedValueOnce(entry(witness));
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code, cleanup: 'closed' } },
    });
    expect(h.execute.mock.calls.map(([call]) => call.world)).toEqual(['ISOLATED', 'ISOLATED']);
    expect(h.tabs.update).not.toHaveBeenCalled();
  });

  it('maps rejection of the birth injection to a fixed witness failure', async () => {
    const h = harness(observed);
    h.execute.mockRejectedValueOnce(new Error('PRIVATE_FAILED_WITNESS'));
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'birth-unavailable' } },
    });
    expect(h.execute.mock.calls.map(([call]) => call.world)).toEqual(['ISOLATED', 'ISOLATED']);
  });

  it.each([
    'wrong-document',
    'empty',
    'rejected',
    'reader-disappeared',
    'pending-regressed',
  ] as const)('does not accept a prior or replacement MAIN wire (%s)', async kind => {
    const h = harness();
    let mainReads = 0;
    h.execute.mockImplementation(async injection => {
      if (injection.world === 'ISOLATED') return entry(birth);
      mainReads += 1;
      switch (kind) {
        case 'wrong-document':
          return entry(observed, 'other-document');
        case 'empty':
          return [];
        case 'rejected':
          throw new Error('PRIVATE_REPLACED');
        case 'reader-disappeared':
          return entry(mainReads === 1 ? ready : HEADER_NAMES_WIRE + 'missing');
        case 'pending-regressed':
          return entry(mainReads === 1 ? pending : ready);
      }
    });
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: {
        outcome: {
          status: 'stopped',
          code:
            kind === 'wrong-document' || kind === 'rejected'
              ? 'document-replaced'
              : 'result-invalid',
          cleanup: 'closed',
        },
      },
    });
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.remove).toHaveBeenCalledOnce();
  });

  it('treats a persistently missing MAIN reader as unready and times out without activation', async () => {
    const h = harness();
    h.execute.mockImplementation(async injection =>
      entry(injection.world === 'ISOLATED' ? birth : HEADER_NAMES_WIRE + 'missing')
    );
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: {
        outcome: {
          status: 'stopped',
          code: 'reader-missing',
          mainReaderReached: true,
          observerReady: false,
        },
      },
    });
    expect(h.tabs.update).not.toHaveBeenCalled();
  });

  it('revalidates the source after reservation and publishes no-create evidence if selection changed', async () => {
    const h = harness(observed);
    const sourceQuery = h.tabs.query.getMockImplementation()!;
    h.tabs.query.mockImplementationOnce(sourceQuery).mockImplementationOnce(async () => []);
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'source-required', cleanup: 'not-created' } },
    });
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('separates rejected creation from an unusable returned tab identity', async () => {
    const h = harness();
    h.tabs.create.mockRejectedValueOnce(new Error('PRIVATE_CREATE_REJECTION'));
    expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({ state: 'running' });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'tab-unavailable', cleanup: 'not-created' } },
    });
    vi.mocked(crypto.randomUUID).mockReturnValueOnce('44444444-4444-4444-4444-444444444444');
    h.tabs.create.mockResolvedValueOnce({ id: source.tabId, windowId: source.windowId });
    expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({ state: 'running' });
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'interrupted',
      code: 'cleanup-uncertain',
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.tabs.update).not.toHaveBeenCalled();
  });

  it('does not create when permission or selection preflight expires', async () => {
    const h = harness(observed);
    const permission = deferred<boolean>();
    const result = startInteractiveHeaderNames(source, () => permission.promise);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(await result).toMatchObject({ state: 'error', code: 'worker-timeout' });
    permission.resolve(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.tabs.create).not.toHaveBeenCalled();
    h.state.sourceUrl = root + 'c/CHANGED';
    expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({
      code: 'source-required',
    });
    expect(h.storage.set).not.toHaveBeenCalled();
  });

  it('rejects a prior run-identity collision without replacing its final receipt', async () => {
    const h = harness();
    const final = {
      ...identity,
      phase: 'final',
      finishedAt: 1_000,
      outcome: headerNamesOutcome(
        { birthVerified: false, mainReaderReached: false, observerReady: false },
        'not-created',
        { status: 'interrupted' }
      ),
    };
    h.records.set(KEY, final);
    expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({
      state: 'error',
      code: 'session-unavailable',
    });
    expect(h.records.get(KEY)).toEqual(final);
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
  });

  it('uses an explicit start on an unresolved own lease only to reconcile it', async () => {
    const h = harness();
    h.records.set(KEY, { ...identity, phase: 'creating' });
    const permitted = vi.fn(permit);
    expect(await startInteractiveHeaderNames(source, permitted)).toEqual(uncertain);
    expect(permitted).not.toHaveBeenCalled();
    expect(h.tabs.create).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('retains the creating lease through the deadline until the exact late create settles', async () => {
    const h = harness();
    const creation = deferred<{ id: number; windowId: number }>();
    h.tabs.create.mockImplementation(() => creation.promise);
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(h.records.get(KEY)).toMatchObject({ phase: 'creating' });
    expect(await startInteractiveGrammar(source, permit)).toMatchObject({
      code: 'operation-in-progress',
    });
    expect(h.execute).not.toHaveBeenCalled();
    creation.resolve({ id: tabId, windowId: source.windowId });
    await vi.advanceTimersByTimeAsync(0);
    expect(h.execute.mock.calls.map(([call]) => call.world)).toEqual(['ISOLATED']);
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'worker-timeout', cleanup: 'closed' } },
    });
    expect(h.tabs.create).toHaveBeenCalledOnce();
  });

  it('rejects a pending replacement on the committed root without activation or guessed cleanup', async () => {
    const h = harness(ready);
    const get = h.tabs.get.getMockImplementation()!;
    h.tabs.get.mockImplementationOnce(get).mockImplementationOnce(async () => {
      h.state.url = root;
      h.state.pendingUrl = root;
      return get();
    });
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    expect(h.records.get(KEY)).toMatchObject({ phase: 'blocked' });
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('recognizes a user-closed tab without removing a replacement', async () => {
    const h = harness(pending);
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    h.state.present = false;
    await vi.advanceTimersByTimeAsync(100);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'tab-unavailable', cleanup: 'closed' } },
    });
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('drops staged names on uncertain cleanup and never changes a foreign tab or lease', async () => {
    const h = harness(observed);
    h.tabs.remove.mockRejectedValue(new Error('PRIVATE_CLEANUP'));
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    expect(h.records.get(KEY)).toMatchObject({ phase: 'blocked' });
    expect(JSON.stringify(h.records.get(KEY))).not.toMatch(/headerNames|x-ready/);
    expect(await startInteractiveGrammar(source, permit)).toMatchObject({
      code: 'operation-in-progress',
    });
    expect(await passive()).toMatchObject({ code: 'operation-in-progress' });
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
  });

  it('never overwrites a superseding lease or removes its differently born tab', async () => {
    const h = harness(pending, observed);
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    const replacement = { ...identity, runId: other, phase: 'creating' };
    h.records.set(KEY, replacement);
    h.state.birth = birth.replace(nonce, other);
    await vi.advanceTimersByTimeAsync(100);
    expect(h.records.get(KEY)).toEqual(replacement);
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'interrupted',
      runId: other,
    });
  });

  it('never publishes an unstaged observation even when exact cleanup succeeds', async () => {
    const h = harness(observed);
    const set = h.storage.set.getMockImplementation()!;
    h.storage.set.mockImplementation(async items => {
      if ((items[KEY] as { phase: string }).phase === 'staged')
        throw new Error('PRIVATE_WRITE_FAILURE');
      await set(items);
    });
    await startInteractiveHeaderNames(source, permit);
    await vi.advanceTimersByTimeAsync(0);
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'stopped', code: 'stale-completion', cleanup: 'closed' } },
    });
    expect(h.tabs.remove).toHaveBeenCalledExactlyOnceWith(tabId);
  });
});

describe('interactive header restart and cross-action admission', () => {
  it.each([
    { phase: 'reserved', outcome: 'interrupted', cleanup: 'not-created', remove: false },
    { phase: 'bound', owner: bound, outcome: 'interrupted', cleanup: 'closed', remove: true },
    { phase: 'pinned', owner: pinned, outcome: 'interrupted', cleanup: 'closed', remove: true },
    { phase: 'ready', owner, outcome: 'interrupted', cleanup: 'closed', remove: true },
    {
      phase: 'staged',
      owner,
      evidence: stage.evidence,
      outcome: 'observed',
      cleanup: 'closed',
      remove: true,
    },
  ])(
    'recovers $phase by cleanup only, never activating or repinning',
    async ({ outcome, cleanup, remove, ...stored }) => {
      const h = harness();
      h.records.set(KEY, { ...identity, ...stored });
      expect(await readInteractiveHeaderNames()).toMatchObject({
        state: 'final',
        record: { outcome: { status: outcome, cleanup } },
      });
      expect(h.execute.mock.calls.map(([call]) => call.world)).toEqual(remove ? ['ISOLATED'] : []);
      expect(h.tabs.remove).toHaveBeenCalledTimes(Number(remove));
      expect(h.tabs.create).not.toHaveBeenCalled();
      expect(h.tabs.update).not.toHaveBeenCalled();
    }
  );

  it('never guesses a creating tab, nor removes a blocked tab; only confirmed absence resolves blocked', async () => {
    const h = harness();
    h.records.set(KEY, { ...identity, phase: 'creating' });
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    expect(h.tabs.query).not.toHaveBeenCalled();
    h.records.set(KEY, { ...identity, phase: 'blocked', owner });
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    h.state.present = false;
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: { outcome: { status: 'interrupted', cleanup: 'closed' } },
    });
    expect(h.tabs.get).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.execute).not.toHaveBeenCalled();
  });

  it('keeps a blocked lease when the browser cannot confirm exact tab absence', async () => {
    const h = harness();
    h.records.set(KEY, { ...identity, phase: 'blocked', owner });
    h.tabs.query.mockRejectedValueOnce(new Error('PRIVATE_QUERY'));
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
  });

  it('does not recover a bound tab while the original navigation has not committed', async () => {
    const h = harness();
    h.records.set(KEY, { ...identity, phase: 'bound', owner: bound });
    h.state.url = 'about:blank';
    h.state.pendingUrl = marker;
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    expect(h.execute).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.records.get(KEY)).toMatchObject({ phase: 'blocked' });
  });

  it('never closes an identically numbered tab with the other action birth, even after marker removal', async () => {
    const h = harness();
    h.records.set(KEY, stage);
    h.state.url = root;
    h.state.birth = 'liska-chatgpt-request-grammar-birth/1:marker:' + nonce;
    expect(await readInteractiveHeaderNames()).toEqual(uncertain);
    expect(h.execute.mock.calls.map(([call]) => call.world)).toEqual(['ISOLATED']);
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.tabs.update).not.toHaveBeenCalled();
    expect(h.records.has(GRAMMAR_KEY)).toBe(false);
  });

  it('allows a verified final foreign record without modifying it', async () => {
    const h = harness(observed);
    const grammar = {
      ...grammarIdentity,
      phase: 'final',
      finishedAt: 1_000,
      outcome: stopChatGptRequestGrammar('worker-timeout'),
    };
    h.records.set(GRAMMAR_KEY, grammar);
    expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({ state: 'running' });
    await vi.advanceTimersByTimeAsync(0);
    expect(h.records.get(GRAMMAR_KEY)).toEqual(grammar);
    const headers = h.records.get(KEY);
    expect(headers).toMatchObject({ phase: 'final', outcome: { cleanup: 'closed' } });
    h.records.set(KEY, {
      ...identity,
      phase: 'final',
      finishedAt: 1_000,
      outcome: headerNamesOutcome(
        { birthVerified: false, mainReaderReached: false, observerReady: false },
        'not-created',
        { status: 'interrupted' }
      ),
    });
    const completedHeaders = h.records.get(KEY);
    h.state.present = true;
    h.state.url = root + '#liska-chatgpt-request-grammar=' + other;
    h.state.birth = 'liska-chatgpt-request-grammar-birth/1:marker:' + other;
    h.execute.mockImplementation(async injection =>
      entry(
        injection.world === 'ISOLATED'
          ? h.state.birth
          : 'liska-chatgpt-request-grammar-wire/1:' +
              other +
              ':observed:ordinary-candidate:GET:0:0:'
      )
    );
    expect(await startInteractiveGrammar(source, permit)).toMatchObject({ state: 'running' });
    await vi.advanceTimersByTimeAsync(0);
    expect(h.records.get(GRAMMAR_KEY)).toMatchObject({
      phase: 'final',
      outcome: { status: 'observed', cleanup: 'closed' },
    });
    expect(h.records.get(KEY)).toEqual(completedHeaders);
  });

  it.each(['absent', 'strict-final'])(
    'admits all three starts with V1 %s, without displaying or writing V1',
    async state => {
      const h = harness(observed);
      const hasLegacy = state === 'strict-final';
      if (hasLegacy) h.records.set(legacyKey, legacyFinal);
      expect(await readInteractiveHeaderNames()).toEqual({
        schema: HEADER_NAMES_SCHEMA,
        state: 'idle',
      });
      expect(h.storage.get).toHaveBeenCalledExactlyOnceWith(KEY);

      expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({ state: 'running' });
      await vi.advanceTimersByTimeAsync(0);
      expect(KEY).toBe('chatGptInteractiveHeaderNamesV2');
      expect(h.records.get(KEY)).toMatchObject({
        schema: 'liska-chatgpt-interactive-header-names/2',
        phase: 'final',
      });
      expect(JSON.stringify(await readInteractiveHeaderNames())).not.toContain('x-legacy-only');

      // Reach checkpoints after the lease gate in both older actions.
      h.tabs.create.mockRejectedValueOnce(new Error('FIXTURE_NO_TAB'));
      expect(await startInteractiveGrammar(source, permit)).toMatchObject({ state: 'running' });
      await vi.advanceTimersByTimeAsync(0);
      expect(h.records.get(GRAMMAR_KEY)).toMatchObject({
        phase: 'final',
        outcome: { status: 'stopped', code: 'tab-unavailable' },
      });
      h.state.sourceUrl = root + 'c/other-source';
      expect(await passive()).toMatchObject({ code: 'source-required' });
      expect(h.tabs.create).toHaveBeenCalledTimes(2);

      expect(h.records.get(legacyKey)).toBe(hasLegacy ? legacyFinal : undefined);
      expect(h.storage.set.mock.calls.flatMap(([items]) => Object.keys(items))).not.toContain(
        legacyKey
      );
      expect(h.storage.remove).not.toHaveBeenCalled();
      expect(h.storage.clear).not.toHaveBeenCalled();
    }
  );

  it.each([
    { label: 'reserved', value: { ...legacyIdentity, phase: 'reserved' } },
    { label: 'creating', value: { ...legacyIdentity, phase: 'creating' } },
    { label: 'bound', value: { ...legacyIdentity, phase: 'bound', owner: bound } },
    { label: 'pinned', value: { ...legacyIdentity, phase: 'pinned', owner: pinned } },
    { label: 'ready', value: { ...legacyIdentity, phase: 'ready', owner } },
    { label: 'blocked', value: { ...legacyIdentity, phase: 'blocked', owner } },
    { label: 'staged', value: { ...stage, ...legacyIdentity } },
    { label: 'fake final', value: { phase: 'final' } },
    { label: 'V2 schema', value: { ...legacyFinal, schema: HEADER_NAMES_SCHEMA } },
    { label: 'wrong deadline', value: { ...legacyFinal, deadlineAt: 25_999 } },
    { label: 'invalid finish', value: { ...legacyFinal, finishedAt: 999 } },
    {
      label: 'invalid outcome',
      value: { ...legacyFinal, outcome: { ...legacyFinal.outcome, cleanup: 'uncertain' } },
    },
    { label: 'extra field', value: { ...legacyFinal, extra: true } },
    { label: 'null', value: null },
    { label: 'undefined', value: undefined },
  ])(
    'blocks all starts on $label V1 without read-side reconciliation or display',
    async ({ value }) => {
      const h = harness();
      h.records.set(legacyKey, value);
      const permitted = vi.fn(permit);
      expect(await startInteractiveHeaderNames(source, permitted)).toMatchObject({
        code: 'operation-in-progress',
      });
      expect(permitted).not.toHaveBeenCalled();
      expect(await startInteractiveGrammar(source, permitted)).toMatchObject({
        code: 'operation-in-progress',
      });
      expect(await passive(permitted)).toMatchObject({ code: 'operation-in-progress' });
      expect(await readInteractiveHeaderNames()).toMatchObject({ state: 'idle' });
      expect(h.records.has(legacyKey)).toBe(true);
      expect(h.records.get(legacyKey)).toBe(value);
      expect(h.storage.set).not.toHaveBeenCalled();
      expect(h.storage.remove).not.toHaveBeenCalled();
      expect(h.storage.clear).not.toHaveBeenCalled();
      expect(h.tabs.create).not.toHaveBeenCalled();
      expect(h.tabs.get).not.toHaveBeenCalled();
      expect(h.tabs.remove).not.toHaveBeenCalled();
      expect(h.execute).not.toHaveBeenCalled();
    }
  );

  it('does not let a current final mask an expired active V1 lease', async () => {
    vi.setSystemTime(50_000);
    const h = harness();
    const oldLease = { ...legacyIdentity, phase: 'ready', owner };
    const currentFinal = {
      ...legacyFinal,
      ...identity,
      outcome: headerNamesOutcome(
        { birthVerified: false, mainReaderReached: false, observerReady: false },
        'not-created',
        { status: 'interrupted' }
      ),
    };
    h.records.set(legacyKey, oldLease);
    h.records.set(KEY, currentFinal);
    expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({
      code: 'operation-in-progress',
    });
    expect(await startInteractiveGrammar(source, permit)).toMatchObject({
      code: 'operation-in-progress',
    });
    expect(await passive()).toMatchObject({ code: 'operation-in-progress' });
    expect(await readInteractiveHeaderNames()).toMatchObject({
      state: 'final',
      record: currentFinal,
    });
    expect(h.records.get(legacyKey)).toBe(oldLease);
    expect(h.storage.set).not.toHaveBeenCalled();
    expect(h.storage.remove).not.toHaveBeenCalled();
    expect(h.storage.clear).not.toHaveBeenCalled();
    expect(h.tabs.remove).not.toHaveBeenCalled();
    expect(h.execute).not.toHaveBeenCalled();
  });

  it.each([
    { phase: 'reserved' },
    { phase: 'creating' },
    { phase: 'bound', owner: bound },
    { phase: 'pinned', owner: pinned },
    { phase: 'ready', owner },
    { phase: 'blocked', owner },
    { phase: 'staged', owner, evidence: stage.evidence },
    { phase: 'invalid' },
    { phase: 'reserved', leaked: source.url },
  ])(
    'blocks grammar/passive on foreign header phase $phase without reconciling it',
    async lease => {
      const h = harness();
      h.records.set(KEY, { ...identity, ...lease });
      expect(await startInteractiveGrammar(source, permit)).toMatchObject({
        code: 'operation-in-progress',
      });
      expect(await passive()).toMatchObject({ code: 'operation-in-progress' });
      expect(h.storage.set).not.toHaveBeenCalled();
      expect(h.tabs.create).not.toHaveBeenCalled();
      expect(h.tabs.get).not.toHaveBeenCalled();
      expect(h.tabs.remove).not.toHaveBeenCalled();
    }
  );

  it.each([
    { phase: 'reserved' },
    { phase: 'creating' },
    { phase: 'bound', owner: bound },
    { phase: 'pinned', owner: pinned },
    { phase: 'ready', owner },
    { phase: 'blocked', owner },
    {
      phase: 'staged',
      owner,
      evidence: {
        ...stage.evidence,
        terminal: { status: 'stopped', code: 'page-timeout' },
      },
    },
    { phase: 'invalid' },
  ])(
    'blocks header/passive on foreign grammar phase $phase without reconciling it',
    async lease => {
      const h = harness();
      h.records.set(GRAMMAR_KEY, { ...grammarIdentity, ...lease });
      expect(await startInteractiveHeaderNames(source, permit)).toMatchObject({
        code: 'operation-in-progress',
      });
      expect(await passive()).toMatchObject({ code: 'operation-in-progress' });
      expect(h.storage.set).not.toHaveBeenCalled();
      expect(h.tabs.create).not.toHaveBeenCalled();
      expect(h.tabs.get).not.toHaveBeenCalled();
      expect(h.tabs.remove).not.toHaveBeenCalled();
    }
  );

  it.each(['header', 'grammar', 'passive'] as const)(
    'all other starts lose the shared in-worker flight to %s',
    async first => {
      const h = harness();
      const permission = deferred<boolean>();
      const held = () => permission.promise;
      const action = {
        header: (permitted: typeof permit) => startInteractiveHeaderNames(source, permitted),
        grammar: (permitted: typeof permit) => startInteractiveGrammar(source, permitted),
        passive,
      };
      const winner = action[first](held);
      for (const name of ['header', 'grammar', 'passive'] as const)
        expect(await action[name](permit)).toMatchObject({ code: 'operation-in-progress' });
      permission.resolve(false);
      expect(await winner).toMatchObject({ code: 'permission-unavailable' });
      expect(h.tabs.create).not.toHaveBeenCalled();
    }
  );

  it('rejects wrong senders, own-data violations and a cross-action envelope before any admission', () => {
    const h = harness();
    const reply = vi.fn();
    expect(
      routeChatGptInteractiveHeaderNames(
        READ,
        { action: READ },
        { ...sender, tab: {} as chrome.tabs.Tab },
        reply,
        permit
      )
    ).toBe(false);
    expect(reply).toHaveBeenLastCalledWith(expect.objectContaining({ code: 'invalid-sender' }));
    expect(
      routeChatGptInteractiveHeaderNames(READ, { action: READ, extra: true }, sender, reply, permit)
    ).toBe(false);
    const getter = vi.fn(() => source);
    expect(
      routeChatGptInteractiveHeaderNames(
        START,
        Object.defineProperty({ action: START }, 'target', { enumerable: true, get: getter }),
        sender,
        reply,
        permit
      )
    ).toBe(false);
    expect(
      routeChatGptInteractiveHeaderNames(
        START,
        { action: 'startChatGptInteractiveGrammar', target: source },
        sender,
        reply,
        permit
      )
    ).toBe(false);
    expect(reply).toHaveBeenLastCalledWith(expect.objectContaining({ code: 'invalid-message' }));
    expect(getter).not.toHaveBeenCalled();
    expect(h.storage.get).not.toHaveBeenCalled();
    expect(h.tabs.query).not.toHaveBeenCalled();
  });
});
