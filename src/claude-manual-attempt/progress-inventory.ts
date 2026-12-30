import { RECORD_LIMIT } from '../claude-candidate-decision/codec';
import { isSlotId } from '../lib/account-slot-read-contract';
import { readonlyExisting, type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';
import { decodeAttempt, ownerTuple, type Attempt } from './codec';

// Match both v1 writer caps and domains without importing write-capable modules.
const MAX_ROWS = 64;
const attemptSource = {
  database: 'liska-claude-manual-attempts-v1',
  store: 'attempts',
  readUnrelatedValues: true,
};
const candidateSource = {
  database: 'liska-claude-slot-candidate-decisions-v1',
  store: 'decisions',
  readUnrelatedValues: false,
};
type ProgressOwner = Parameters<typeof ownerTuple>[0];
type RowKey = ['claude', string, string, string, string, string];
const seedPattern = /^[a-f0-9]{64}$/u;
const conversationPattern = /^liska-conversation-key\/1:[a-f0-9]{64}$/u;
const matches = (value: unknown, pattern: RegExp) =>
  typeof value === 'string' && pattern.test(value);

function validOwnerTuple(parts: readonly unknown[]) {
  const [provider, slotId, scopeKey, collectionId, seedDigest] = parts;
  return (
    provider === 'claude' &&
    isSlotId(slotId) &&
    matches(scopeKey, /^claude-list-scope\/1:[a-f0-9]{64}$/u) &&
    matches(collectionId, /^claude-account-collection\/1:[a-f0-9]{32}$/u) &&
    matches(seedDigest, seedPattern)
  );
}

function rowKey(key: IDBValidKey): RowKey {
  if (
    !Array.isArray(key) ||
    key.length !== 6 ||
    !validOwnerTuple(key) ||
    !matches(key[5], conversationPattern)
  )
    throw new Error('invalid-key');
  return key as RowKey;
}

async function readRows(
  { database, store, readUnrelatedValues }: typeof attemptSource,
  owner: readonly string[],
  options: ReadonlyStorageOptions,
  visit: (raw: unknown, key: RowKey, selected: boolean) => void
) {
  const physicalOwner = owner.slice(0, 4);
  const source = await readonlyExisting<number>(database, [store], options, tx => {
    const records = tx.store(store);
    let rows = 0;
    tx.request(records.openKeyCursor(), cursor => {
      if (!cursor) return tx.finish(rows);
      if (++rows > MAX_ROWS) throw new Error('capacity');
      const key = rowKey(cursor.primaryKey);
      const selected = physicalOwner.every((part, i) => part === key[i]);
      if (selected && key[4] !== owner[4]) throw new Error('seed-conflict');
      if (!selected && !readUnrelatedValues) return cursor.continue();
      tx.request(records.get(key), raw => {
        visit(raw, key, selected);
        cursor.continue();
      });
    });
  });
  return source?.value ?? 0;
}

function decisionBytes(raw: unknown): Uint8Array {
  if (
    !(raw instanceof Uint8Array) ||
    Object.getPrototypeOf(raw) !== Uint8Array.prototype ||
    !(raw.buffer instanceof ArrayBuffer) ||
    raw.byteLength === 0 ||
    raw.byteLength > RECORD_LIMIT ||
    raw.byteOffset !== 0 ||
    raw.byteLength !== raw.buffer.byteLength
  )
    throw new Error('corrupt-decision');
  return raw;
}

/** Observes two existing-only transactions; the caller brackets and rebinds the selected inputs. */
export async function readProgressInventory(owner: ProgressOwner, options: ReadonlyStorageOptions) {
  const tuple = ownerTuple(owner);
  if (!validOwnerTuple(tuple)) throw new Error('invalid-owner');
  const attempts: Attempt[] = [];
  const candidates: Array<{ key: string; bytes: Uint8Array }> = [];
  // The three identity namespaces are disjoint (enforced by decodeAttempt).
  const identities = new Set<string>();
  let occupied = false;
  const count = await readRows(attemptSource, tuple, options, (raw, key, selected) => {
    const a = decodeAttempt(raw, key);
    for (const id of [a.operationId, a.attemptId, a.captureId]) {
      if (identities.has(id)) throw new Error('duplicate-identity');
      identities.add(id);
    }
    if (['reserved', 'issued', 'prepared', 'writing'].includes(a.phase)) {
      if (occupied) throw new Error('multiple-outstanding-attempts');
      occupied = true;
    }
    if (selected) attempts.push(a);
  });
  await readRows(candidateSource, tuple, options, (raw, key) => {
    candidates.push({ key: key[5], bytes: decisionBytes(raw) });
  });
  return { attempts, candidates, occupied, full: count === MAX_ROWS };
}
