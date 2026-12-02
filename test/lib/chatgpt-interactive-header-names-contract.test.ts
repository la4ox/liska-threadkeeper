// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  HEADER_NAMES_SESSION_UNAVAILABLE,
  headerNamesView,
  snapshotHeaderNamesFinal,
  snapshotHeaderNamesView,
} from '../../src/lib/chatgpt-interactive-header-names-contract';
import {
  CURRENT_QUERY_CLASSES,
  HEADER_NAMES_SCHEMA,
  HEADER_NAMES_WIRE,
  headerNamesOutcome,
  parseHeaderNamesWire,
  snapshotHeaderNamesOutcome,
} from '../../src/lib/chatgpt-interactive-header-names-evidence';
import {
  INTERACTIVE_GRAMMAR_SCHEMA,
  snapshotInteractiveGrammarView,
} from '../../src/lib/chatgpt-interactive-grammar-contract';
import { stopChatGptRequestGrammar } from '../../src/lib/chatgpt-request-grammar-contract';
import {
  HEADER_NAMES_SESSION_KEY,
  HeaderNamesSession,
  snapshotHeaderNamesSessionRecord,
} from '../../src/background/chatgpt-interactive-header-names-session';
import { snapshotGrammarSessionRecord } from '../../src/background/chatgpt-interactive-grammar-session';

const runId = '11111111-1111-1111-1111-111111111111';
const nonce = '22222222-2222-2222-2222-222222222222';
const owner = { nonce, tabId: 1, windowId: 2, documentId: 'document-id-1', allowActive: true };
const success = { birthVerified: true, mainReaderReached: true, observerReady: true };
const none = { birthVerified: false, mainReaderReached: false, observerReady: false };
const identity = {
  schema: HEADER_NAMES_SCHEMA,
  kind: 'interactive-header-names',
  runId,
  startedAt: 0,
  deadlineAt: 25_000,
} as const;
const headerNames = ['content-type', 'x-safe'];
const terminal = { status: 'observed', headerNames } as const;
const outcome = headerNamesOutcome(success, 'closed', terminal);
const phase = 'final';
const record = { ...identity, phase, finishedAt: 1_000, outcome };
const final = headerNamesView({ state: 'final', record });
const legacySchema = 'liska-chatgpt-interactive-header-names/1';
const legacyKey = 'chatGptInteractiveHeaderNamesV1';
const legacyRecord = { ...record, schema: legacySchema };
const grammarFinal = {
  state: 'final',
  record: {
    ...record,
    schema: INTERACTIVE_GRAMMAR_SCHEMA,
    kind: 'interactive-show-more',
    outcome: stopChatGptRequestGrammar('worker-timeout'),
  },
};
const wire = (body: string, selected = nonce) => HEADER_NAMES_WIRE + selected + ':' + body;

describe('header names contract, wire and fixed projections', () => {
  it('reconstructs the canonical bounded projection, with all eight current classes and no evidence aliases', () => {
    expect(snapshotHeaderNamesView(final)).toEqual(final);
    expect(snapshotHeaderNamesView(final)).not.toBe(final);
    const validated = snapshotHeaderNamesOutcome(outcome);
    expect(validated).toMatchObject({
      cleanup: 'closed',
      scopeBinding: 'unresolved',
      probeDispatchCount: 0,
      transport: 'fetch',
      request: {
        route: 'ordinary-candidate',
        method: 'GET',
        knownQuery: CURRENT_QUERY_CLASSES.map(([name, valueClass]) => ({
          name,
          valueClass,
          occurrences: 'one',
        })),
        unknownNamePresent: false,
        duplicateKnownName: false,
        ambiguousRawEncoding: false,
      },
      response: { redirected: false, urlMatches: true, httpStatus: 200, json: true },
      headerNames,
    });
    if (validated.status !== 'observed') throw new Error('Fixture must be observed');
    expect(validated.headerNames).not.toBe(headerNames);
  });

  it.each([
    { cleanup: 'not-created' },
    { cleanup: 'uncertain' },
    { scopeBinding: 'admitted' },
    { probeDispatchCount: 1 },
    { transport: 'xhr' },
    { mainReaderReached: false },
    { birthVerified: false },
    { observerReady: false },
    { headerNames: ['x-safe', 'content-type'] },
    { headerNames: ['x-dupe', 'x-dupe'] },
    { headerNames: ['HEADER'] },
    { headerNames: ['invalid:secret'] },
    { headerNames: ['x'.repeat(129)] },
    { headerNames: [''] },
    { headerNames: Array.from({ length: 65 }, (_, index) => 'x' + (100 + index)) },
    { headerNames: new Array(2) },
    { headerNames: Object.assign(['x-safe'], { extra: 'PRIVATE' }) },
    { request: { method: 'GET', url: 'PRIVATE' } },
    {
      response: {
        json: true,
        httpStatus: 200,
        redirected: false,
        urlMatches: true,
        contentType: 'PRIVATE',
      },
    },
    { response: { json: true, httpStatus: 204, redirected: false, urlMatches: true } },
    { exactUrl: 'PRIVATE' },
  ])('invalidates malformed or privacy-expanding receipt fields (%#)', change => {
    const raw = { ...outcome, ...change };
    expect(() => snapshotHeaderNamesOutcome(raw)).toThrow();
    expect(snapshotHeaderNamesView({ ...final, record: { ...record, outcome: raw } })).toEqual(
      HEADER_NAMES_SESSION_UNAVAILABLE
    );
  });

  it('rejects forged ambiguous and non-current request projections', () => {
    if (outcome.status !== 'observed') throw new Error('Fixture must be observed');
    for (const request of [
      { ...outcome.request, ambiguousRawEncoding: true },
      { ...outcome.request, knownQuery: outcome.request.knownQuery.slice(1) },
      {
        ...outcome.request,
        knownQuery: [
          { ...outcome.request.knownQuery[0], value: 'PRIVATE' },
          ...outcome.request.knownQuery.slice(1),
        ],
      },
    ])
      expect(() => snapshotHeaderNamesOutcome({ ...outcome, request })).toThrow();
  });

  it.each([
    [success, 'not-created', 'worker-timeout'],
    [none, 'closed', 'reader-missing'],
    [none, 'closed', 'hook-unavailable'],
    [none, 'closed', 'document-replaced'],
    [none, 'closed', 'page-timeout'],
    [none, 'closed', 'source-required'],
    [success, 'closed', 'birth-unavailable'],
    [success, 'closed', 'unknown-stop'],
    [none, 'not-created', 'fetch-rejected'],
  ])('rejects inconsistent stop and lifecycle claims (%#)', (milestones, cleanup, code) => {
    expect(() =>
      snapshotHeaderNamesOutcome({
        ...milestones,
        cleanup,
        code,
        status: 'stopped',
        scopeBinding: 'unresolved',
        transport: 'fetch',
        probeDispatchCount: 0,
      })
    ).toThrow();
  });

  it('detaches legitimate stops and interruptions without names', () => {
    for (const event of [
      headerNamesOutcome(none, 'not-created', { status: 'interrupted' }),
      headerNamesOutcome(none, 'not-created', { status: 'stopped', code: 'worker-timeout' }),
      headerNamesOutcome(success, 'closed', { status: 'interrupted' }),
      headerNamesOutcome(success, 'closed', { status: 'stopped', code: 'response-non-json' }),
    ]) {
      expect(snapshotHeaderNamesOutcome(event)).toEqual(event);
      expect(event).not.toHaveProperty('headerNames');
    }
  });

  it('validates every view label and rejects old grammar views, receipts and leases in both directions', () => {
    for (const view of [
      headerNamesView({ state: 'idle' }),
      headerNamesView({ state: 'error', code: 'invalid-message' }),
      headerNamesView({ state: 'running', runId, phase: 'ready' }),
      headerNamesView({
        state: 'interrupted',
        runId,
        code: 'cleanup-uncertain',
        cleanup: 'uncertain',
      }),
      final,
    ]) {
      expect(snapshotHeaderNamesView(view)).toEqual(view);
      expect(snapshotInteractiveGrammarView(view)).toMatchObject({
        state: 'error',
        code: 'session-unavailable',
      });
    }
    expect(snapshotHeaderNamesView(grammarFinal)).toEqual(HEADER_NAMES_SESSION_UNAVAILABLE);
    expect(() => snapshotHeaderNamesSessionRecord(grammarFinal.record)).toThrow();
    expect(() => snapshotGrammarSessionRecord(record)).toThrow();
    expect(snapshotHeaderNamesView({ state: 'idle', schema: HEADER_NAMES_SCHEMA, owner })).toEqual(
      HEADER_NAMES_SESSION_UNAVAILABLE
    );
    expect(
      snapshotHeaderNamesView({
        state: 'running',
        schema: HEADER_NAMES_SCHEMA,
        phase: 'staged',
        runId,
      })
    ).toEqual(HEADER_NAMES_SESSION_UNAVAILABLE);
    expect(
      snapshotHeaderNamesView({
        state: 'running',
        schema: HEADER_NAMES_SCHEMA,
        phase: 'ready',
        runId: 'not-uuid',
      })
    ).toEqual(HEADER_NAMES_SESSION_UNAVAILABLE);
    expect(
      snapshotHeaderNamesView({ state: 'error', schema: HEADER_NAMES_SCHEMA, code: 'unknown' })
    ).toEqual(HEADER_NAMES_SESSION_UNAVAILABLE);
    expect(snapshotHeaderNamesView({ state: 'unknown', schema: HEADER_NAMES_SCHEMA })).toEqual(
      HEADER_NAMES_SESSION_UNAVAILABLE
    );
    expect(snapshotHeaderNamesView(null)).toEqual(HEADER_NAMES_SESSION_UNAVAILABLE);
  });

  it('validates final identity and timing without accessing accessor-backed evidence', () => {
    for (const change of [
      { phase: 'running' },
      { startedAt: -1 },
      { deadlineAt: 25_001 },
      { schema: 'wrong' },
      { kind: 'interactive-show-more' },
      { runId: runId + '\n' },
      { finishedAt: -1 },
      { tabId: 42 },
    ])
      expect(() => snapshotHeaderNamesFinal({ ...record, ...change })).toThrow();
    const getter = vi.fn(() => outcome);
    const accessor = Object.defineProperty({ ...record }, 'outcome', { get: getter });
    expect(() => snapshotHeaderNamesFinal(accessor)).toThrow();
    expect(getter).not.toHaveBeenCalled();
  });

  it('binds the bounded primitive page wire to this action and nonce', () => {
    for (const [body, kind] of [
      ['ready', 'ready'],
      ['pending', 'pending'],
      ['not-armed', 'not-armed'],
      ['stopped:page-timeout', 'terminal'],
      ['observed:', 'terminal'],
    ])
      expect(parseHeaderNamesWire(wire(body), nonce)).toHaveProperty('kind', kind);
    for (const bad of [
      null,
      {},
      wire('pending', runId),
      wire('observed:a,A'),
      wire('ready:extra'),
      wire('stopped:worker-timeout'),
      wire('stopped:PRIVATE'),
      wire('observed:' + 'a'.repeat(9_000)),
      'liska-chatgpt-request-grammar-wire/1:' + nonce + ':ready',
      'liska-chatgpt-interactive-header-names-wire/1:' + nonce + ':ready',
      'liska-chatgpt-interactive-header-names-wire/1:missing',
    ])
      expect(parseHeaderNamesWire(bad, nonce)).toEqual({ kind: 'invalid' });
    const largest = Array.from({ length: 64 }, (_, index) => 100 + index + 'x'.repeat(125));
    const maxNonce = 'a'.repeat(128);
    expect(
      parseHeaderNamesWire(wire('observed:' + largest.join(','), maxNonce), maxNonce)
    ).toMatchObject({
      kind: 'terminal',
      terminal: { headerNames: largest },
    });
  });
});

describe('header names lease codec and stale generation guard', () => {
  const validStage = {
    ...identity,
    phase: 'staged',
    owner,
    evidence: { terminal, milestones: success },
  };

  it('rejects the legacy schema as a current view, lease or final wrapper', async () => {
    expect(snapshotHeaderNamesView({ ...final, schema: legacySchema })).toEqual(
      HEADER_NAMES_SESSION_UNAVAILABLE
    );
    expect(snapshotHeaderNamesView({ ...final, record: legacyRecord })).toEqual(
      HEADER_NAMES_SESSION_UNAVAILABLE
    );
    expect(() =>
      snapshotHeaderNamesSessionRecord({ ...validStage, schema: legacySchema })
    ).toThrow();
    const get = vi.fn(async () => ({ [HEADER_NAMES_SESSION_KEY]: legacyRecord }));
    const set = vi.fn(async () => {});
    const store = new HeaderNamesSession({ get, set });
    await expect(store.read()).rejects.toThrow('Invalid header names identity');
    expect(set).not.toHaveBeenCalled();
  });

  it('fails closed on inaccessible or non-exact legacy storage and never invokes an accessor', async () => {
    const outcomeGetter = vi.fn(() => outcome);
    const accessor = Object.defineProperty({ ...legacyRecord }, 'outcome', { get: outcomeGetter });
    const get = vi
      .fn<(_key: string) => Promise<Record<string, unknown>>>()
      .mockRejectedValueOnce(new Error('PRIVATE_SESSION_UNAVAILABLE'))
      .mockResolvedValueOnce(Object.create({ [legacyKey]: legacyRecord }))
      .mockResolvedValueOnce({ [legacyKey]: legacyRecord, extra: true })
      .mockResolvedValueOnce({ [legacyKey]: accessor });
    const set = vi.fn(async () => {});
    const store = new HeaderNamesSession({ get, set });
    for (let index = 0; index < 4; index += 1)
      await expect(store.legacyLeaseClear()).resolves.toBe(false);
    expect(outcomeGetter).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });

  it('accepts only consistent checkpoint ownership and rejects malformed stages, cross-action identities and extras', () => {
    expect(snapshotHeaderNamesSessionRecord(validStage)).toEqual(validStage);
    for (const bad of [
      null,
      { ...identity, phase: 'unknown' },
      { ...identity, phase: 'creating', owner },
      { ...identity, phase: 'bound', owner },
      { ...identity, phase: 'pinned', owner },
      { ...identity, phase: 'ready', owner: { ...owner, allowActive: false } },
      { ...identity, phase: 'blocked', owner: { ...owner, documentId: null } },
      { ...identity, phase: 'blocked', owner: { ...owner, nonce: 'SHORT' } },
      { ...identity, phase: 'blocked', owner: { ...owner, tabId: Infinity } },
      { ...identity, phase: 'blocked', owner: { ...owner, windowId: -2 } },
      { ...identity, phase: 'blocked', owner: { ...owner, documentId: 'SHORT' } },
      { ...validStage, evidence: { terminal, milestones: none } },
      { ...validStage, evidence: { terminal, milestones: { ...success, observerReady: false } } },
      {
        ...validStage,
        evidence: { terminal: { status: 'observed', candidate: {} }, milestones: success },
      },
      { ...validStage, evidence: { terminal: { status: 'interrupted' }, milestones: success } },
      { ...validStage, schema: INTERACTIVE_GRAMMAR_SCHEMA },
    ])
      expect(() => snapshotHeaderNamesSessionRecord(bad)).toThrow();
  });

  it('rejects a current record with the same generation and phase but different exact owner', async () => {
    let before: unknown = { ...validStage, owner: { ...owner, documentId: 'different-doc' } };
    const set = vi.fn(async () => {});
    const store = new HeaderNamesSession({
      set,
      get: vi.fn(async () => (before === undefined ? {} : { [HEADER_NAMES_SESSION_KEY]: before })),
    });
    await expect(
      store.replace(snapshotHeaderNamesSessionRecord(validStage), snapshotHeaderNamesFinal(record))
    ).rejects.toThrow('Superseded');
    expect(set).not.toHaveBeenCalled();
    before = undefined;
    await expect(store.read()).resolves.toBeUndefined();
    await store.replace(
      undefined,
      snapshotHeaderNamesSessionRecord({ ...identity, phase: 'reserved' })
    );
    expect(set).toHaveBeenCalledExactlyOnceWith({
      [HEADER_NAMES_SESSION_KEY]: { ...identity, phase: 'reserved' },
    });
  });
});
