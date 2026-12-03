import { CONVERSATION_KEY_VERSION } from '../archive/catalog/contracts';
import { conversationKeyInput } from '../archive/catalog/conversation-key';
import type { PausedBaseline } from '../background/claude-selected-baseline';
import { sha256Hex } from '../lib/sha256';
import { compareClaudeListTokens } from '../update-discovery/claude/compare';
import {
  CLAUDE_LIST_MARKER_SOURCE,
  type ClaudeListObservedRecord,
} from '../update-discovery/claude/contracts';
import { isConversationId } from '../update-discovery/claude/safe-data';
import { DecisionError } from './errors';

export const RECORD_LIMIT = 16 * 1024;
const encode = (text: string) => new TextEncoder().encode(text);
const prepared = new WeakSet<object>();
export const isSealedDecision = (value: object) => prepared.has(value);
function marker(value: ClaudeListObservedRecord['marker']) {
  if (value === undefined) return Object.freeze({ state: 'absent' as const });
  if (
    value.source !== CLAUDE_LIST_MARKER_SOURCE ||
    typeof value.token !== 'string' ||
    !value.token.length ||
    value.token.length > 256
  )
    throw new DecisionError('baseline-changed');
  return Object.freeze({ state: 'present' as const, source: value.source, token: value.token });
}
function targetEvidence(record: PausedBaseline, observed: ClaudeListObservedRecord) {
  const { owner, targets } = record.seed;
  const { conversationId } = observed;
  if (!isConversationId(conversationId)) throw new DecisionError('baseline-changed');
  const prior = targets.find(t => t.conversationId === conversationId);
  const scopeKey = owner.scopeKey;
  const compared = prior
    ? compareClaudeListTokens({ scopeKey, ...prior }, { scopeKey, ...observed })
    : undefined;
  let reason: 'new' | 'changed' | 'incomparable';
  if (!compared) reason = 'new';
  else if (compared.kind === 'different_token') reason = 'changed';
  else if (compared.kind === 'incomparable' && compared.reason === 'missing-marker')
    reason = 'incomparable';
  else throw new DecisionError('baseline-changed');
  const baseline = Object.freeze({
    disposition: prior?.disposition ?? 'not-in-seed',
    marker: marker(prior?.marker),
  });
  const observation = Object.freeze({
    marker: marker(observed.marker),
    admission: 'manual-owner-bound-terminal-list-pair/1',
    provenance: 'caller-projected',
    scopeDerivation: 'provided-header-pair-sha256',
    personalContextAssertion: 'manual-same-visible-personal-context',
  });
  return { conversationId, prior, reason, baseline, observation };
}
/** Called only with a fresh canonical reader result and one worker-admitted target. */
export async function sealDecision(record: PausedBaseline, observed: ClaudeListObservedRecord) {
  const { owner, ownerDigest, seedDigest } = record.seed;
  const { conversationId, prior, reason, baseline, observation } = targetEvidence(record, observed);
  const conversationKey =
    CONVERSATION_KEY_VERSION +
    ':' +
    (await sha256Hex(conversationKeyInput(owner.provider, conversationId)));
  if (prior && prior.conversationKey !== conversationKey)
    throw new DecisionError('baseline-changed');
  const pausedRecordSha256 = await sha256Hex(encode(JSON.stringify(record)));
  const envelope = Object.freeze({
    schema: 'liska-claude-slot-candidate-decision/1',
    revision: 0,
    phase: 'recorded',
    sourceOwner: owner,
    ownerDigest,
    seedDigest,
    pausedRecordSha256,
    conversationId,
    conversationKey,
    decision: 'retain-candidate',
    reason,
    baseline,
    observed: observation,
    accountComplete: false,
    executionAuthorized: false,
    operations: Object.freeze([]),
  });
  const canonical = JSON.stringify(envelope),
    bytes = encode(canonical);
  if (bytes.length > RECORD_LIMIT) throw new DecisionError('baseline-changed');
  const ready = Object.freeze({
    canonical,
    digest: await sha256Hex(bytes),
    key: Object.freeze([
      owner.provider,
      owner.slotId,
      owner.scopeKey,
      owner.collectionId,
      seedDigest,
      conversationKey,
    ]),
  });
  prepared.add(ready);
  return ready;
}
