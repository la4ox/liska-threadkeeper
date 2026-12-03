import type { Binding } from '../../../src/claude-manual-attempt/source';

/** Fixed, synthetic input matching the current public Binding contract. */
export const binding: Binding = Object.freeze({
  provider: 'claude',
  slotId: 'account-slot/1:11111111111111111111111111111111',
  scopeKey: `claude-list-scope/1:${'2'.repeat(64)}`,
  collectionId: 'claude-account-collection/1:33333333333333333333333333333333',
  seedDigest: '4'.repeat(64),
  ownerDigest: '5'.repeat(64),
  pausedDigest: '6'.repeat(64),
  selectedDigest: '7'.repeat(64),
  catalogDigest: '8'.repeat(64),
  conversationId: '00000000-0000-4000-8000-000000000010',
  conversationKey: `liska-conversation-key/1:${'9'.repeat(64)}`,
  basis: 'unresolved',
  candidateDigest: null,
  observationDigest: 'a'.repeat(64),
});

export const destinationPlanDigest = 'b'.repeat(64);

export const fixedAttemptIds = Object.freeze([
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
]);
