import {
  sameBytes,
  type AccountCatalogOwner,
  type AccountCatalogOwnerRef,
} from '../account-catalog-owner/codec';
import type { SAME_SLOT } from '../lib/slot-preview-contract';
import { deriveSlotPreview } from '../slot-preview/seed';
import {
  LIMITS,
  canonicalByteView,
  decodeRecord,
  ownerKey,
  pausedRecord,
  recordBytes,
} from './codec';
import { openOwnerDatabase, type SlotOwnerOptions } from './database';
import { SlotOwnerError } from './errors';
import { SlotOwnerConnection } from './transaction';

type Inputs = [
  source: AccountCatalogOwner,
  slotId: string,
  attestation: typeof SAME_SLOT,
  catalogText: string,
];
async function prepare(...[source, slotId, attestation, catalogText]: Inputs) {
  const { sourceOwner, seed, view } = await deriveSlotPreview(
    source,
    slotId,
    attestation,
    catalogText
  );
  const bytes = recordBytes(pausedRecord(sourceOwner, seed));
  return { key: ownerKey(seed.owner), bytes, view };
}

// No hash/crypto awaits inside the native transaction. Strictly serializable
// read/compare/add, checked against complete canonical bytes, not just a digest.
function insert(
  connection: SlotOwnerConnection,
  ready: Awaited<ReturnType<typeof prepare>>,
  signal?: AbortSignal
) {
  return connection.run<'created' | 'already-created'>(
    'readwrite',
    tx => {
      tx.request(tx.store.count(), count => {
        if (count > LIMITS.owners) throw new SlotOwnerError('capacity');
        tx.request(tx.store.openCursor(ready.key), cursor => {
          if (cursor) {
            const stored: unknown = cursor.value;
            if (!canonicalByteView(stored) || !sameBytes(stored, ready.bytes))
              throw new SlotOwnerError('conflict');
            return tx.finish('already-created');
          }
          if (count >= LIMITS.owners) throw new SlotOwnerError('capacity');
          tx.request(tx.store.add(ready.bytes, ready.key), () => tx.finish('created'));
        });
      });
    },
    signal
  );
}
async function connect(options: SlotOwnerOptions, allowCreate: boolean) {
  const { database, timeoutMs } = await openOwnerDatabase(options, allowCreate);
  return new SlotOwnerConnection(database, timeoutMs);
}

/** Sole fresh-DB creator. Re-admit the original inputs before opening storage. */
export async function savePausedBaseline(options: SlotOwnerOptions, ...inputs: Inputs) {
  const ready = await prepare(...inputs);
  const connection = await connect(options, true);
  try {
    return { kind: await insert(connection, ready), view: ready.view };
  } finally {
    await connection.close();
  }
}

/** Existing only. No general record import, patch, delete or recovery write. */
export async function openSlotOwners(options: SlotOwnerOptions = {}) {
  const connection = await connect(options, false);
  return Object.freeze({
    async insertOrReconcile(
      source: AccountCatalogOwner,
      slotId: string,
      attestation: typeof SAME_SLOT,
      catalogText: string,
      signal?: AbortSignal
    ) {
      return insert(connection, await prepare(source, slotId, attestation, catalogText), signal);
    },
    async read(ref: AccountCatalogOwnerRef) {
      const key = ownerKey(ref);
      const row = await connection.run<null | { bytes: unknown }>('readonly', tx =>
        tx.request(tx.store.openCursor(key), cursor =>
          tx.finish(cursor ? { bytes: cursor.value } : null)
        )
      );
      return row && decodeRecord(row.bytes, key);
    },
    close: () => connection.close(),
  });
}
