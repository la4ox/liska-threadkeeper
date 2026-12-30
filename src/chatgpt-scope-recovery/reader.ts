import { decodeScopeBinding } from '../chatgpt-local-scope-bindings/codec';
import { decodeLocalSlot } from '../chatgpt-local-slots/codec';
import {
  SLOT_LIMIT,
  validRevision,
  validSlotId,
  type ChatGptLocalSlot,
} from '../lib/chatgpt-local-slot-contract';
import { readonlyExisting, type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';

// Match the v1 registries without importing their create/write-capable modules.
const slots = { database: 'liska-chatgpt-local-slots-v1', store: 'slots' };
const bindings = { database: 'liska-chatgpt-local-slot-scope-bindings-v1', store: 'bindings' };
const invalidInventory = Symbol();
type InventoryResult = Uint8Array | undefined | typeof invalidInventory;

async function readInventory<Row extends { slotId: string }>(
  { database, store }: typeof slots,
  options: ReadonlyStorageOptions,
  decode: (bytes: unknown) => Row | undefined,
  select: (row: Row) => boolean
): Promise<Uint8Array | undefined> {
  const result = await readonlyExisting<InventoryResult>(database, [store], options, session => {
    const source = session.store(store);
    let count = 0;
    let selected: Uint8Array | undefined;
    session.request(source.openKeyCursor(), cursor => {
      if (!cursor) return session.finish(selected);
      const key = cursor.key;
      if (++count > SLOT_LIMIT || !validSlotId(key)) return session.finish(invalidInventory);
      session.request(source.get(key), bytes => {
        const row = decode(bytes);
        if (!row || row.slotId !== key) return session.finish(invalidInventory);
        // The canonical codec validated the byte array. Copy the stored bytes, not a re-encoding.
        if (select(row)) selected = new Uint8Array(bytes as Uint8Array);
        cursor.continue();
      });
    });
  });
  if (result?.value === invalidInventory) throw new Error('invalid-scope-recovery-inventory');
  return result?.value;
}

/** The picker reads labels and revisions only, never the association store. */
export async function readScopeRecoverySlots(options: ReadonlyStorageOptions) {
  const rows: ChatGptLocalSlot[] = [];
  await readInventory(slots, options, decodeLocalSlot, row => {
    rows.push(row);
    return false;
  });
  return rows;
}

/** Observes two readonly transactions; cross-database bracketing is the caller's job. */
export async function readScopeRecoveryPair(
  slotId: string,
  expectedRevision: number,
  options: ReadonlyStorageOptions
): Promise<{ slot: Uint8Array; binding: Uint8Array } | undefined> {
  if (!validSlotId(slotId) || !validRevision(expectedRevision))
    throw new Error('invalid-scope-recovery-arguments');
  const slot = await readInventory(
    slots,
    options,
    decodeLocalSlot,
    row => row.slotId === slotId && row.revision === expectedRevision
  );
  const binding = await readInventory(
    bindings,
    options,
    decodeScopeBinding,
    row => row.slotId === slotId
  );
  if (slot && binding) return { slot, binding };
}
