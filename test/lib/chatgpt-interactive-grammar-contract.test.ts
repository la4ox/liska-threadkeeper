import { describe, expect, it } from 'vitest';
import {
  INTERACTIVE_GRAMMAR_SCHEMA,
  SESSION_UNAVAILABLE,
  isReadInteractiveGrammarMessage,
  parseInteractiveIdentity,
  safeGrammarInteger,
  snapshotInteractiveFinal,
  snapshotInteractiveGrammarView,
} from '../../src/lib/chatgpt-interactive-grammar-contract';
import {
  chatGptRequestGrammarReceipt,
  stopChatGptRequestGrammar,
} from '../../src/lib/chatgpt-request-grammar-contract';

const runId = '11111111-1111-1111-1111-111111111111';
const identity = {
  schema: INTERACTIVE_GRAMMAR_SCHEMA,
  kind: 'interactive-show-more',
  runId,
  startedAt: 1_000,
  deadlineAt: 26_000,
} as const;
const candidate = {
  route: 'ordinary-candidate',
  method: 'GET',
  knownQuery: [],
  unknownNamePresent: false,
  duplicateKnownName: false,
  ambiguousRawEncoding: false,
} as const;
const observed = chatGptRequestGrammarReceipt(
  { status: 'observed', candidate },
  { birthVerified: true, mainReaderReached: true, observerReady: true },
  'closed'
);
const final = {
  ...identity,
  phase: 'final',
  finishedAt: 2_000,
  outcome: observed,
} as const;

describe('interactive grammar public contract', () => {
  it('accepts exact identity, receipt and interrupted final records', () => {
    expect(safeGrammarInteger(0)).toBe(true);
    expect(safeGrammarInteger(-1)).toBe(false);
    expect(safeGrammarInteger(1.5)).toBe(false);
    expect(parseInteractiveIdentity(Object.values(identity))).toEqual(identity);
    expect(snapshotInteractiveFinal(final)).toEqual(final);
    for (const cleanup of ['not-created', 'closed'] as const) {
      const interrupted = {
        ...identity,
        phase: 'final',
        finishedAt: identity.startedAt,
        outcome: { status: 'interrupted', cleanup },
      } as const;
      expect(snapshotInteractiveFinal(interrupted)).toEqual(interrupted);
    }
    const stopped = {
      ...identity,
      phase: 'final',
      finishedAt: 2_000,
      outcome: stopChatGptRequestGrammar('worker-timeout'),
    } as const;
    expect(snapshotInteractiveFinal(stopped)).toEqual(stopped);
  });

  it('rejects malformed identity, timing and final outcomes atomically', () => {
    for (const bad of [
      { ...identity, schema: 'other' },
      { ...identity, kind: 'passive' },
      { ...identity, runId: 'UPPERCASE' },
      { ...identity, startedAt: -1, deadlineAt: 24_999 },
      { ...identity, deadlineAt: 25_999 },
    ]) {
      expect(() => parseInteractiveIdentity(Object.values(bad))).toThrow(
        'Invalid interactive grammar identity'
      );
    }
    expect(() => snapshotInteractiveFinal({ ...final, phase: 'staged' })).toThrow(
      'Invalid interactive grammar timing'
    );
    expect(() => snapshotInteractiveFinal({ ...final, finishedAt: 999 })).toThrow(
      'Invalid interactive grammar timing'
    );
    expect(() =>
      snapshotInteractiveFinal({
        ...final,
        outcome: { status: 'interrupted', cleanup: 'uncertain' },
      })
    ).toThrow('Invalid interactive grammar outcome');
  });

  it('validates every public view state and fails closed on malformed shapes', () => {
    expect(snapshotInteractiveGrammarView({ state: 'idle' })).toEqual({ state: 'idle' });
    expect(
      snapshotInteractiveGrammarView({ state: 'error', code: 'permission-unavailable' })
    ).toEqual({ state: 'error', code: 'permission-unavailable' });
    expect(snapshotInteractiveGrammarView({ state: 'error', code: 'PRIVATE' })).toEqual(
      SESSION_UNAVAILABLE
    );
    for (const phase of ['preparing', 'ready', 'finishing'] as const) {
      expect(snapshotInteractiveGrammarView({ state: 'running', runId, phase })).toEqual({
        state: 'running',
        runId,
        phase,
      });
    }
    expect(snapshotInteractiveGrammarView({ state: 'running', runId, phase: 'other' })).toEqual(
      SESSION_UNAVAILABLE
    );
    expect(
      snapshotInteractiveGrammarView({ state: 'interrupted', runId, cleanup: 'uncertain' })
    ).toEqual({ state: 'interrupted', runId, cleanup: 'uncertain' });
    expect(
      snapshotInteractiveGrammarView({ state: 'interrupted', runId, cleanup: 'closed' })
    ).toEqual(SESSION_UNAVAILABLE);
    expect(snapshotInteractiveGrammarView({ state: 'final', record: final })).toEqual({
      state: 'final',
      record: final,
    });
    expect(snapshotInteractiveGrammarView(null)).toEqual(SESSION_UNAVAILABLE);
    expect(snapshotInteractiveGrammarView({ state: 'idle', extra: 'PRIVATE' })).toEqual(
      SESSION_UNAVAILABLE
    );
  });

  it('admits only the exact read envelope without throwing', () => {
    expect(isReadInteractiveGrammarMessage({ action: 'readChatGptInteractiveGrammar' })).toBe(true);
    expect(isReadInteractiveGrammarMessage({ action: 'startChatGptInteractiveGrammar' })).toBe(
      false
    );
    expect(
      isReadInteractiveGrammarMessage({ action: 'readChatGptInteractiveGrammar', extra: true })
    ).toBe(false);
    expect(isReadInteractiveGrammarMessage(null)).toBe(false);
  });
});
