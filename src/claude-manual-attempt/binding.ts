import { conversationKeyInput } from '../archive/catalog/conversation-key';
import type { PausedBaseline } from '../background/claude-selected-baseline';
import { sealDecision, RECORD_LIMIT } from '../claude-candidate-decision/codec';
import { sha256Hex } from '../lib/sha256';
import { CLAUDE_LIST_MARKER_SOURCE } from '../update-discovery/claude/contracts';

const enc = new TextEncoder();
export const hashText = (s: string) => sha256Hex(enc.encode(s));
export const manualKey = async (id: string) =>
  `liska-conversation-key/1:${await sha256Hex(conversationKeyInput('claude', id))}` as const;

/** Rebuild the complete fixed-order decision, including marker, baseline and physical key. */
export async function replayCandidate(record: PausedBaseline, key: string, bytes: unknown) {
  if (
    !(bytes instanceof Uint8Array) ||
    bytes.byteLength === 0 ||
    bytes.byteLength > RECORD_LIMIT ||
    bytes.byteOffset !== 0 ||
    bytes.buffer.byteLength !== bytes.byteLength
  )
    throw Error('corrupt');
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const d = JSON.parse(text);
  const m = d.observed?.marker;
  const observed = {
    conversationId: d.conversationId as string,
    ...(m?.state === 'present'
      ? { marker: { source: CLAUDE_LIST_MARKER_SOURCE, token: m.token } }
      : {}),
  };
  const sealed = await sealDecision(record, observed);
  const { slotId, scopeKey, collectionId } = record.seed.owner;
  const tuple = ['claude', slotId, scopeKey, collectionId, record.seed.seedDigest, key];
  if (sealed.canonical !== text || JSON.stringify(sealed.key) !== JSON.stringify(tuple))
    throw Error('candidate-conflict');
  return { digest: sealed.digest, observation: observed };
}

export type RetainedCandidate = Awaited<ReturnType<typeof replayCandidate>>;

/** Shared by one-target admission and read-only inventory. A hold alone is not work. */
export async function manualBasis(
  record: PausedBaseline,
  id: string,
  key: Awaited<ReturnType<typeof manualKey>>,
  candidate: RetainedCandidate | null
) {
  const target = record.seed.targets.find(t => t.conversationId === id);
  if (target && target.conversationKey !== key) throw Error('identity-conflict');
  const unresolved = target?.disposition === 'unresolved';
  if (candidate) {
    if (candidate.observation.conversationId !== id) throw Error('candidate-conflict');
    if (unresolved) throw Error('eligibility-ambiguous');
  } else if (!unresolved) return;
  return {
    conversationKey: key,
    basis: candidate ? ('candidate' as const) : ('unresolved' as const),
    candidateDigest: candidate?.digest ?? null,
    observationDigest: await hashText(JSON.stringify(candidate?.observation ?? target)),
  };
}

/** Match the byte order of the original ADR-104 record in both consumers. */
export function manualBinding(
  record: PausedBaseline,
  conversationId: string,
  basis: NonNullable<Awaited<ReturnType<typeof manualBasis>>>,
  pausedDigest: string,
  selectedDigest: string
) {
  const { owner, seedDigest, ownerDigest, catalogDigest } = record.seed;
  return {
    ...owner,
    seedDigest,
    conversationId,
    ...basis,
    ownerDigest,
    catalogDigest,
    pausedDigest,
    selectedDigest,
  };
}
