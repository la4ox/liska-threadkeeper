// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { INTERACTIVE_GRAMMAR_SCHEMA } from '../../src/lib/chatgpt-interactive-grammar-contract';
import { snapshotGrammarSessionRecord } from '../../src/background/chatgpt-interactive-grammar-session';

const identity = {
  schema: INTERACTIVE_GRAMMAR_SCHEMA,
  kind: 'interactive-show-more',
  runId: '11111111-1111-1111-1111-111111111111',
  startedAt: 1_000,
  deadlineAt: 26_000,
} as const;
const owner = {
  nonce: '22222222-2222-2222-2222-222222222222',
  tabId: 12,
  windowId: 2,
  documentId: 'doc-id-12345',
  allowActive: true,
} as const;

describe('interactive grammar session record validation', () => {
  it('rejects unknown phases and invalid ownership before they become leases', () => {
    expect(() => snapshotGrammarSessionRecord(null)).toThrow('Missing grammar session record');
    expect(() => snapshotGrammarSessionRecord({ ...identity, phase: 'private-phase' })).toThrow(
      'Invalid grammar phase'
    );
    expect(() =>
      snapshotGrammarSessionRecord({
        ...identity,
        phase: 'bound',
        owner: { ...owner, nonce: 'PRIVATE', documentId: null, allowActive: false },
      })
    ).toThrow('Invalid grammar tab ownership');
    expect(() =>
      snapshotGrammarSessionRecord({
        ...identity,
        phase: 'ready',
        owner: { ...owner, allowActive: false },
      })
    ).toThrow('Inconsistent grammar lease ownership');
  });

  it('rejects inconsistent staged milestones and missing terminal evidence', () => {
    expect(() =>
      snapshotGrammarSessionRecord({
        ...identity,
        phase: 'staged',
        owner,
        evidence: {
          terminal: { status: 'stopped', code: 'page-timeout' },
          milestones: {
            birthVerified: false,
            mainReaderReached: false,
            observerReady: false,
          },
        },
      })
    ).toThrow('Inconsistent grammar observation milestones');
    expect(() =>
      snapshotGrammarSessionRecord({
        ...identity,
        phase: 'staged',
        owner,
        evidence: {
          terminal: null,
          milestones: {
            birthVerified: true,
            mainReaderReached: true,
            observerReady: true,
          },
        },
      })
    ).toThrow('Missing grammar terminal');
    expect(() =>
      snapshotGrammarSessionRecord({
        ...identity,
        phase: 'staged',
        owner,
        evidence: {
          terminal: { status: 'stopped', code: 'PRIVATE_CODE' },
          milestones: {
            birthVerified: true,
            mainReaderReached: true,
            observerReady: true,
          },
        },
      })
    ).toThrow('Invalid staged grammar receipt');
  });
});
