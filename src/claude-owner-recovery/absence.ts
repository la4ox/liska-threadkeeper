import { decodeOwnerKey, type AccountCatalogOwnerRef } from '../account-catalog-owner/codec';
import { readonlyExisting, type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';
import { ownerKey } from '../slot-execution-owner/codec';

const MAX_ROWS = 64;
type Observation = { presence: 'absent' | 'present'; selectedRows: number };

function physicalOwner(key: IDBValidKey) {
  if (
    !Array.isArray(key) ||
    key.length !== 6 ||
    typeof key[3] !== 'string' ||
    typeof key[4] !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(key[4]) ||
    typeof key[5] !== 'string' ||
    !/^liska-conversation-key\/1:[a-f0-9]{64}$/u.test(key[5])
  )
    throw new Error('invalid-key');
  return ownerKey({ ...decodeOwnerKey(key.slice(0, 3)), collectionId: key[3] });
}

async function observe(
  name: string,
  store: string,
  ref: AccountCatalogOwnerRef,
  options: ReadonlyStorageOptions
): Promise<Observation> {
  const expected = ownerKey(ref);
  const result = await readonlyExisting<number>(name, [store], options, tx => {
    let rows = 0;
    let selectedRows = 0;
    // Every recognized key for this physical owner disqualifies export, independent
    // of value, phase, target or seed. Other owners' values are never loaded.
    tx.request(tx.store(store).openKeyCursor(), cursor => {
      if (!cursor) return tx.finish(selectedRows);
      if (++rows > MAX_ROWS) throw new Error('capacity');
      if (physicalOwner(cursor.primaryKey).every((part, i) => part === expected[i])) selectedRows++;
      cursor.continue();
    });
  });
  return result
    ? { presence: 'present', selectedRows: result.value }
    : { presence: 'absent', selectedRows: 0 };
}

export const observeCandidateAbsence = (
  ref: AccountCatalogOwnerRef,
  options: ReadonlyStorageOptions
) => observe('liska-claude-slot-candidate-decisions-v1', 'decisions', ref, options);

export const observeAttemptAbsence = (
  ref: AccountCatalogOwnerRef,
  options: ReadonlyStorageOptions
) => observe('liska-claude-manual-attempts-v1', 'attempts', ref, options);
