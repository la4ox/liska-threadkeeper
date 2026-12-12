import {
  CREATE_LOCAL_SLOT,
  LIST_LOCAL_SLOTS,
  SLOT_LIMIT,
  localSlot,
  localSlotInventory,
  localSlotMutation,
  type LocalSlotInventory,
  type LocalSlotMutation,
  type LocalSlotMutationResult,
  type LocalSlotRequest,
} from '../lib/chatgpt-local-slot-contract';
import { encodeLocalSlot, equalBytes } from './codec';
import { LocalSlotStoreError, openLocalSlots, storageCode } from './database';
import { transactLocalSlots, type StoredSlot } from './transaction';

function canonical(slot: ReturnType<typeof localSlot>): Uint8Array {
  const bytes = encodeLocalSlot(slot);
  if (!bytes) throw new LocalSlotStoreError('invalid-message');
  return bytes;
}

function planMutation(request: LocalSlotMutation, rows: readonly StoredSlot[]) {
  const found = rows.find(row => row.slot.slotId === request.slotId);
  if (request.action === CREATE_LOCAL_SLOT) {
    const slot = localSlot(request.slotId, request.label, 0);
    const bytes = canonical(slot);
    if (found)
      return {
        result: equalBytes(found.bytes, bytes)
          ? localSlotMutation('already-created', slot)
          : localSlotMutation('conflict'),
      };
    if (rows.length === SLOT_LIMIT) return { result: localSlotMutation('full') };
    return { result: localSlotMutation('created', slot), bytes, operation: 'add' as const };
  }
  if (!found || found.slot.revision !== request.expectedRevision)
    return { result: localSlotMutation('conflict') };
  if (found.slot.label === request.label)
    return { result: localSlotMutation('unchanged', found.slot) };
  if (found.slot.revision === Number.MAX_SAFE_INTEGER)
    return { result: localSlotMutation('revision-limit') };
  const slot = localSlot(request.slotId, request.label, found.slot.revision + 1);
  return {
    result: localSlotMutation('renamed', slot),
    bytes: canonical(slot),
    operation: 'put' as const,
  };
}

const STORAGE_TIMEOUT_MS = 2500;

export function runLocalSlotRequest(
  request: Extract<LocalSlotRequest, { action: typeof LIST_LOCAL_SLOTS }>,
  factory?: IDBFactory,
  timeoutMs?: number
): Promise<LocalSlotInventory>;
export function runLocalSlotRequest(
  request: LocalSlotMutation,
  factory?: IDBFactory,
  timeoutMs?: number,
  terminal?: () => void
): Promise<LocalSlotMutationResult>;
export async function runLocalSlotRequest(
  request: LocalSlotRequest,
  factory?: IDBFactory,
  timeoutMs = STORAGE_TIMEOUT_MS,
  terminal?: () => void
): Promise<LocalSlotInventory | LocalSlotMutationResult> {
  let db: IDBDatabase | undefined;
  try {
    db = await openLocalSlots(
      factory ?? indexedDB,
      request.action === CREATE_LOCAL_SLOT,
      timeoutMs
    );
    if (request.action === LIST_LOCAL_SLOTS) {
      if (!db) return localSlotInventory('listed');
      return await transactLocalSlots(
        db,
        false,
        timeoutMs,
        rows =>
          localSlotInventory(
            'listed',
            rows.map(row => row.slot)
          ),
        code => localSlotInventory(code === 'outcome-unknown' ? 'unavailable' : code)
      );
    }
    if (!db) return localSlotMutation('conflict');
    return await transactLocalSlots<LocalSlotMutationResult>(
      db,
      true,
      timeoutMs,
      (rows, write) => {
        const plan = planMutation(request, rows);
        if (plan.operation) write(plan.operation, request.slotId, plan.bytes);
        return plan.result;
      },
      localSlotMutation,
      terminal
    );
  } catch (error) {
    const code = storageCode(error, 'unavailable');
    return request.action === LIST_LOCAL_SLOTS ? localSlotInventory(code) : localSlotMutation(code);
  } finally {
    db?.close();
  }
}
