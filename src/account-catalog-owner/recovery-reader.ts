import { readonlyExisting, type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';
import {
  demandSlotId,
  ownerKey,
  type decodeOwner,
  type decodeSlot,
  type AccountCatalogSlot,
} from './codec';
import { inventory, loadList, loadOwner, loadSlot } from './inventory';

const database = 'liska-account-catalog-owner-v1';
const stores = ['slots', 'owners'] as const;
type Owner = ReturnType<typeof decodeOwner> & { key: ReturnType<typeof ownerKey> };
type Snapshot = {
  slot: ReturnType<typeof decodeSlot>;
  owners: readonly Owner[];
};

/** Slot and complete matching owner set from the same bounded readonly transaction. */
export async function readRecoveryAccount(input: string, options: ReadonlyStorageOptions) {
  const slotId = demandSlotId(input);
  const result = await readonlyExisting<Snapshot | null>(database, stores, options, session => {
    const tx = { ...session, slots: session.store('slots'), owners: session.store('owners') };
    inventory(tx, keys => {
      if (!keys.slots.includes(slotId)) return tx.finish(null);
      loadSlot(tx, slotId, slot =>
        loadList(
          keys.owners.filter(key => key.slotId === slotId),
          (key, use: (owner: Owner) => void) =>
            loadOwner(tx, key, row =>
              use({ ...row, bytes: row.bytes.slice(), key: ownerKey(key) })
            ),
          owners => tx.finish({ slot: { ...slot, bytes: slot.bytes.slice() }, owners })
        )
      );
    });
  });
  return result?.value ?? null;
}

/** The page reads picker labels locally; no private picker receipt or second route. */
export async function listRecoverySlots(options: ReadonlyStorageOptions = {}) {
  const result = await readonlyExisting<readonly AccountCatalogSlot[]>(
    database,
    stores,
    options,
    session => {
      const tx = { ...session, slots: session.store('slots'), owners: session.store('owners') };
      inventory(tx, keys =>
        loadList(keys.slots, (key, use) => loadSlot(tx, key, row => use(row.value)), tx.finish)
      );
    }
  );
  return result?.value ?? [];
}
