import type { AccountCatalogOwnerRef } from '../account-catalog-owner/codec';
import { readonlyExisting, type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';
import { decodeRecordSnapshot, ownerKey } from './codec';

const database = 'liska-claude-slot-execution-owner-v1';
const store = 'owners';

export async function readRecoveryExecution(
  ref: AccountCatalogOwnerRef,
  options: ReadonlyStorageOptions
) {
  const key = ownerKey(ref);
  const row = await readonlyExisting(database, [store], options, tx => {
    tx.request(tx.store(store).get(key), value => tx.finish(value));
  });
  if (row?.value === undefined) return null;
  return { ...(await decodeRecordSnapshot(row.value, key)), key };
}
