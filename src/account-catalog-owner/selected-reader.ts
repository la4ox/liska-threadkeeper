import { existingOnly } from '../lib/existing-only-idb';
import {
  demandSlotId,
  type AccountCatalogOwner,
  type AccountCatalogOwnerLocator,
  type AccountCatalogSlot,
} from './codec';
import { openCatalogDatabase, type AccountCatalogOptions } from './database';
import { inventory, loadList, loadOwner, loadSlot } from './inventory';
import { CatalogConnection } from './transaction';

export async function openSelectedSlotReader(options: AccountCatalogOptions = {}) {
  const { database, timeoutMs } = await openCatalogDatabase({
    ...options,
    indexedDB: existingOnly(options.indexedDB ?? globalThis.indexedDB),
  });
  const connection = new CatalogConnection(database, timeoutMs);
  return Object.freeze({
    read(input: string) {
      const slotId = demandSlotId(input);
      return connection.run<null | {
        slot: AccountCatalogSlot;
        owners: readonly AccountCatalogOwner[];
      }>('readonly', tx =>
        inventory(tx, keys => {
          if (!keys.slots.includes(slotId)) return tx.finish(null);
          loadSlot(tx, slotId, slot =>
            loadList<AccountCatalogOwnerLocator, AccountCatalogOwner>(
              keys.owners.filter(key => key.slotId === slotId),
              (key, use) => loadOwner(tx, key, row => use(row.value)),
              owners => tx.finish({ slot: slot.value, owners })
            )
          );
        })
      );
    },
    close: () => connection.close(),
  });
}
