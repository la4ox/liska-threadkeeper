import type { AccountCatalogOwnerRef } from '../account-catalog-owner/codec';
import { decodeRecord, ownerKey } from './codec';
import { openOwnerDatabase, type SlotOwnerOptions } from './database';
import { SlotOwnerConnection } from './transaction';

export async function readPausedRecord(
  connection: SlotOwnerConnection,
  ref: AccountCatalogOwnerRef
) {
  const key = ownerKey(ref);
  const row = await connection.run<null | { bytes: unknown }>('readonly', tx =>
    tx.request(tx.store.openCursor(key), cursor =>
      tx.finish(cursor ? { bytes: cursor.value } : null)
    )
  );
  return row && decodeRecord(row.bytes, key);
}

export async function openPausedReader(options: SlotOwnerOptions = {}) {
  const { database, timeoutMs } = await openOwnerDatabase(options, false);
  const connection = new SlotOwnerConnection(database, timeoutMs);
  return Object.freeze({
    read: (ref: AccountCatalogOwnerRef) => readPausedRecord(connection, ref),
    close: () => connection.close(),
  });
}
