import { openSelectedSlotReader } from '../account-catalog-owner/selected-reader';
import { conversationKeyInput } from '../archive/catalog/conversation-key';
import { bound, selected, type PausedBaseline } from '../background/claude-selected-baseline';
import { sealDecision, RECORD_LIMIT } from '../claude-candidate-decision/codec';
import { sha256Hex } from '../lib/sha256';
import { openPausedReader } from '../slot-execution-owner/reader';
import { CLAUDE_LIST_MARKER_SOURCE } from '../update-discovery/claude/contracts';
import { openStore, runStore } from './database';

const enc = new TextEncoder();
// Exact physical ADR-101 input; do not import its write-capable store into this reader.
export const RETAINED_DB = 'liska-claude-slot-candidate-decisions-v1';
export const hashText = (s: string) => sha256Hex(enc.encode(s));
type SeedTarget = PausedBaseline['seed']['targets'][number];
export interface Binding {
  provider: 'claude';
  slotId: string;
  scopeKey: string;
  collectionId: string;
  seedDigest: string;
  ownerDigest: string;
  pausedDigest: string;
  selectedDigest: string;
  catalogDigest: string;
  conversationId: string;
  conversationKey: `liska-conversation-key/1:${string}`;
  basis: 'candidate' | 'unresolved';
  candidateDigest: string | null;
  observationDigest: string;
}
/** Read only the physical tuple; reconstruct the old seal rather than believing stored claims. */
async function retained(factory: IDBFactory, record: PausedBaseline, id: string, key: string) {
  const db = await openStore(factory, RETAINED_DB, 'decisions');
  if (!db) return null;
  const { slotId, scopeKey, collectionId } = record.seed.owner;
  const tuple = ['claude', slotId, scopeKey, collectionId, record.seed.seedDigest, key];
  const raw = await runStore<unknown>(db, 'decisions', 'readonly', ({ store, request, finish }) =>
    request(store.openCursor(tuple), row => finish(row ? { bytes: row.value } : null))
  );
  if (raw === null) return null;
  const bytes = (raw as { bytes: unknown }).bytes;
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
    conversationId: id,
    ...(m?.state === 'present'
      ? {
          marker: { source: CLAUDE_LIST_MARKER_SOURCE, token: m.token },
        }
      : {}),
  };
  const sealed = await sealDecision(record, observed);
  if (sealed.canonical !== text || JSON.stringify(sealed.key) !== JSON.stringify(tuple))
    throw Error('candidate-conflict');
  return { digest: sealed.digest, observation: observed };
}
async function admitted(
  factory: IDBFactory,
  record: PausedBaseline,
  target: SeedTarget | undefined,
  id: string
) {
  const key =
    `liska-conversation-key/1:${await sha256Hex(conversationKeyInput('claude', id))}` as const;
  if (target && target.conversationKey !== key) throw Error('identity-conflict');
  const candidate = await retained(factory, record, id, key);
  // Preservation is not a dispatch instruction. A conflicting second basis is not a tie-breaker.
  if (candidate && target?.disposition === 'unresolved') throw Error('eligibility-ambiguous');
  if (!candidate && target?.disposition !== 'unresolved') return;
  return {
    conversationKey: key,
    basis: candidate ? ('candidate' as const) : ('unresolved' as const),
    candidateDigest: candidate?.digest ?? null,
    observationDigest: await hashText(JSON.stringify(candidate?.observation ?? target)),
  };
}
/** Every invocation closes both immutable source readers. No candidate/operation DB initialization. */
export async function readManualSource(
  factory: IDBFactory,
  slotId: string,
  conversationId: string
) {
  const catalog = await openSelectedSlotReader({ indexedDB: factory });
  try {
    const row = await selected(catalog, slotId);
    if (!row) throw Error('owner-unavailable');
    const paused = await openPausedReader({ indexedDB: factory });
    try {
      const record = await paused.read(row.ref);
      if (!record || !bound(record, row)) throw Error('binding-conflict');
      const { owner, seedDigest, ownerDigest, catalogDigest, targets } = record.seed;
      const identity = { ...owner, seedDigest, conversationId };
      let input: Awaited<ReturnType<typeof admitted>>;
      try {
        input = await admitted(
          factory,
          record,
          targets.find(t => t.conversationId === conversationId),
          conversationId
        );
      } catch {
        // Invalid candidate evidence cannot authorize a request. The independently decoded
        // physical owner is still usable to inspect/fence facts from an already touched attempt.
        return { identity, binding: null, stopped: true };
      }
      const binding: Binding | null = input
        ? {
            ...identity,
            ...input,
            ownerDigest,
            catalogDigest,
            pausedDigest: await hashText(JSON.stringify(record)),
            selectedDigest: await hashText(row.bytes),
          }
        : null;
      return { identity, binding, stopped: false };
    } finally {
      await paused.close();
    }
  } finally {
    await catalog.close();
  }
}
