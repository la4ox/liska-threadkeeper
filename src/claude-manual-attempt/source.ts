import { openSelectedSlotReader } from '../account-catalog-owner/selected-reader';
import { bound, selected, type PausedBaseline } from '../background/claude-selected-baseline';
import { openPausedReader } from '../slot-execution-owner/reader';
import { hashText, manualBasis, manualBinding, manualKey, replayCandidate } from './binding';
import { openStore, runStore } from './database';

export { hashText };
// Exact physical ADR-101 input; do not import its write-capable store into this reader.
export const RETAINED_DB = 'liska-claude-slot-candidate-decisions-v1';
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
async function retained(factory: IDBFactory, record: PausedBaseline, key: string) {
  const db = await openStore(factory, RETAINED_DB, 'decisions');
  if (!db) return null;
  const { slotId, scopeKey, collectionId } = record.seed.owner;
  const tuple = ['claude', slotId, scopeKey, collectionId, record.seed.seedDigest, key];
  const raw = await runStore<unknown>(db, 'decisions', 'readonly', ({ store, request, finish }) =>
    request(store.openCursor(tuple), row => finish(row ? { bytes: row.value } : null))
  );
  if (raw === null) return null;
  return replayCandidate(record, key, (raw as { bytes: unknown }).bytes);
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
      const { owner, seedDigest } = record.seed;
      const identity = { ...owner, seedDigest, conversationId };
      let input: Awaited<ReturnType<typeof manualBasis>>;
      try {
        const key = await manualKey(conversationId);
        input = await manualBasis(
          record,
          conversationId,
          key,
          await retained(factory, record, key)
        );
      } catch {
        // Invalid candidate evidence cannot authorize a request. The independently decoded
        // physical owner is still usable to inspect/fence facts from an already touched attempt.
        return { identity, binding: null, stopped: true };
      }
      const binding: Binding | null = input
        ? manualBinding(
            record,
            conversationId,
            input,
            await hashText(JSON.stringify(record)),
            await hashText(row.bytes)
          )
        : null;
      return { identity, binding, stopped: false };
    } finally {
      await paused.close();
    }
  } finally {
    await catalog.close();
  }
}
