import { describe, expect, it, vi } from 'vitest';
import {
  CHATGPT_REQUEST_GRAMMAR as SCHEMA,
  CHATGPT_REQUEST_GRAMMAR_WIRE as WIRE,
  parseChatGptRequestGrammarWire,
  selectedChatGptRequestGrammarTarget,
  snapshotChatGptRequestGrammarAction,
  snapshotChatGptRequestGrammarResult,
} from '../../src/lib/chatgpt-request-grammar-contract';

const nonce = '12345678-1234-1234-1234-123456789abc';
const wire = (payload: string) =>
  parseChatGptRequestGrammarWire(`${WIRE}${nonce}:${payload}`, nonce);
const observations = {
  schema: SCHEMA,
  transport: 'fetch',
  scopeBinding: 'unresolved',
  probeDispatchCount: 0,
  birthVerified: true,
  mainReaderReached: true,
  observerReady: true,
  cleanup: 'closed',
  status: 'observed',
  candidate: {
    method: 'other',
    route: 'masked-conversations-candidate',
    knownQuery: [
      { name: 'limit', occurrences: 'multiple', valueClasses: ['empty', 'unsigned-decimal'] },
    ],
    unknownNamePresent: true,
    duplicateKnownName: true,
    ambiguousRawEncoding: false,
  },
};

describe('request grammar closed primitives', () => {
  it('accepts only the matching nonce-bound terminal and derives duplicate state', () => {
    expect(
      wire(
        'observed:masked-conversations-candidate:other:1:0:limit/multiple/empty+unsigned-decimal'
      )
    ).toEqual({
      kind: 'terminal',
      terminal: { status: 'observed', candidate: observations.candidate },
    });
    expect(wire('ready')).toEqual({ kind: 'ready' });
    expect(wire('not-armed')).toEqual({ kind: 'not-armed' });
    expect(wire('stopped:page-timeout')).toEqual({
      kind: 'terminal',
      terminal: { status: 'stopped', code: 'page-timeout' },
    });
    expect(parseChatGptRequestGrammarWire(`${WIRE}other:ready`, nonce)).toEqual({
      kind: 'invalid',
    });
  });

  it.each([
    'ready:extra',
    'stopped:cleanup-failed',
    'stopped:sentinel',
    'observed:/private/conversations:GET:0:0:',
    'observed:ordinary-candidate:POST:0:0:',
    'observed:ordinary-candidate:GET:0\n:0:',
    'observed:ordinary-candidate:GET:0:0:sentinel/one/empty',
    'observed:ordinary-candidate:GET:0:0:%6cimit/one/empty',
    'observed:ordinary-candidate:GET:0:0:limit/one/empty+other',
    'observed:ordinary-candidate:GET:0:0:limit/multiple/other+empty',
    'observed:ordinary-candidate:GET:0:0:limit/multiple/empty+empty',
    'observed:ordinary-candidate:GET:0:0:limit/one/empty,limit/one/other',
    'observed:ordinary-candidate:GET:0:0:offset/one/empty,limit/one/other',
    'observed:ordinary-candidate:GET:1:0:expand/multiple/boolean-token+empty+other+unsigned-decimal,is_archived/multiple/boolean-token+empty+other+unsigned-decimal,is_starred/multiple/boolean-token+empty+other+unsigned-decimal,limit/multiple/boolean-token+empty+other+unsigned-decimal',
    'x'.repeat(2049),
  ])('rejects a noncanonical or excessive wire %#', payload => {
    expect(wire(payload)).toEqual({ kind: 'invalid' });
  });

  it('does not inspect boxed strings or any page object', () => {
    const get = vi.fn(() => {
      throw new Error('private');
    });
    expect(parseChatGptRequestGrammarWire(new Proxy({}, { get }), nonce)).toEqual({
      kind: 'invalid',
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('detaches exact own-data receipts and rejects aliasing, extras and impossible stage/cleanup pairs', () => {
    const snapshot = snapshotChatGptRequestGrammarResult(observations);
    expect(snapshot).toEqual(observations);
    expect(snapshot).not.toBe(observations);
    expect(snapshot?.status === 'observed' && snapshot.candidate.knownQuery).not.toBe(
      observations.candidate.knownQuery
    );
    for (const raw of [
      { ...observations, scopeBinding: 'admitted' },
      { ...observations, transport: 'xhr' },
      { ...observations, mainReaderReached: false },
      { ...observations, observerReady: false },
      { ...observations, cleanup: 'late-pending' },
      { ...observations, documentId: 'PRIVATE' },
      { ...observations, candidate: { ...observations.candidate, duplicateKnownName: false } },
      { ...observations, candidate: { ...observations.candidate, rawUrl: 'PRIVATE' } },
    ])
      expect(snapshotChatGptRequestGrammarResult(raw)).toBeUndefined();
    const getter = vi.fn(() => 'PRIVATE');
    const candidate = Object.defineProperty({ ...observations.candidate }, 'knownQuery', {
      get: getter,
    });
    expect(snapshotChatGptRequestGrammarResult({ ...observations, candidate })).toBeUndefined();
    expect(getter).not.toHaveBeenCalled();
  });

  it('rejects sparse query arrays and cleanup states inconsistent with a stop code', () => {
    const sparse = new Array(1);
    expect(
      snapshotChatGptRequestGrammarResult({
        ...observations,
        candidate: { ...observations.candidate, knownQuery: sparse },
      })
    ).toBeUndefined();

    const { candidate: _candidate, ...base } = observations;
    expect(
      snapshotChatGptRequestGrammarResult({
        ...base,
        status: 'stopped',
        code: 'page-timeout',
        cleanup: 'failed',
      })
    ).toBeUndefined();
  });

  it('validates birth and document-replacement milestones in both directions', () => {
    const { candidate: _candidate, ...base } = observations;
    const stopped = (code: string, overrides: Record<string, unknown> = {}) =>
      snapshotChatGptRequestGrammarResult({
        ...base,
        birthVerified: false,
        mainReaderReached: false,
        observerReady: false,
        cleanup: 'closed',
        status: 'stopped',
        code,
        ...overrides,
      });

    expect(stopped('birth-unavailable')).toMatchObject({ code: 'birth-unavailable' });
    expect(
      stopped('birth-unavailable', { birthVerified: true, mainReaderReached: false })
    ).toBeUndefined();
    expect(stopped('birth-unavailable', { cleanup: 'not-created' })).toBeUndefined();
    expect(stopped('document-replaced')).toBeUndefined();
    expect(stopped('document-replaced', { birthVerified: true })).toMatchObject({
      code: 'document-replaced',
      birthVerified: true,
    });
  });

  it('freezes only the selected exact ChatGPT target and admits its action envelope by value', () => {
    const tab = { id: 1, windowId: 9, active: true, url: 'https://chatgpt.com/c/PRIVATE' };
    const active = selectedChatGptRequestGrammarTarget([tab]);
    expect(active).toEqual({ tabId: 1, windowId: 9, url: tab.url });
    expect(Object.isFrozen(active)).toBe(true);
    const envelope = { action: 'probeChatGptRequestGrammar', target: active };
    expect(snapshotChatGptRequestGrammarAction(envelope)).toEqual(active);
    const get = vi.fn(() => active);
    expect(
      snapshotChatGptRequestGrammarAction(
        Object.defineProperty({ action: envelope.action }, 'target', { get, enumerable: true })
      )
    ).toBeUndefined();
    expect(get).not.toHaveBeenCalled();
    expect(
      snapshotChatGptRequestGrammarAction(
        new Proxy(envelope, {
          ownKeys() {
            throw new Error('sentinel');
          },
        })
      )
    ).toBeUndefined();
    expect(snapshotChatGptRequestGrammarAction({ ...envelope, extra: true })).toBeUndefined();
    expect(
      snapshotChatGptRequestGrammarAction({ ...envelope, action: 'probeChatGptScopeSchema' })
    ).toBeUndefined();
    expect(
      selectedChatGptRequestGrammarTarget([{ ...tab, pendingUrl: 'https://chatgpt.com/' }])
    ).toBeUndefined();
    expect(
      selectedChatGptRequestGrammarTarget([{ ...tab, url: 'https://chatgpt.com.invalid/' }])
    ).toBeUndefined();
    for (const target of [
      { ...active, tabId: '1' },
      { ...active, windowId: '9' },
      { ...active, url: 9 },
    ])
      expect(
        snapshotChatGptRequestGrammarAction({ action: envelope.action, target })
      ).toBeUndefined();
  });
});
