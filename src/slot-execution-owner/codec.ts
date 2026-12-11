import {
  decodeOwner,
  demandLocator,
  sameBytes,
  type AccountCatalogOwner,
  type AccountCatalogOwnerRef,
} from '../account-catalog-owner/codec';
import { CONVERSATION_KEY_VERSION } from '../archive/catalog/contracts';
import { conversationKeyInput } from '../archive/catalog/conversation-key';
import { sha256Hex } from '../lib/sha256';
import { collectorFields } from '../lib/account-slot-read-contract';
import { sealSlotSeed } from '../slot-preview/seed';
import { SlotOwnerError } from './errors';

export const SLOT_OWNER_SCHEMA = 'liska-claude-slot-execution-owner/1';
export const LIMITS = Object.freeze({
  owners: 64,
  initialBytes: 128 * 1024,
  recordBytes: 256 * 1024,
  decisions: 64,
  operations: 64,
});
type Seed = Awaited<ReturnType<typeof sealSlotSeed>>;
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

export function ownerKey(input: AccountCatalogOwnerRef): [string, string, string, string] {
  try {
    const data = collectorFields(input, ['provider', 'slotId', 'scopeKey', 'collectionId']);
    if (!data) throw new Error();
    const { provider, slotId, scopeKey } = demandLocator({
      provider: data.provider,
      slotId: data.slotId,
      scopeKey: data.scopeKey,
    });
    const { collectionId } = data;
    if (
      typeof collectionId !== 'string' ||
      !/^claude-account-collection\/1:[a-f0-9]{32}$/u.test(collectionId)
    )
      throw new Error();
    return [provider, slotId, scopeKey, collectionId];
  } catch {
    throw new SlotOwnerError('invalid-input');
  }
}

// Source is the detached canonical snapshot used by the seed builder, not page data.
export function pausedRecord(sourceOwner: AccountCatalogOwner, seed: Seed) {
  return Object.freeze({
    schema: SLOT_OWNER_SCHEMA,
    sourceOwner,
    seed,
    phase: 'paused' as const,
    revision: 0 as const,
    accountComplete: false as const,
    executionAuthorized: false as const,
    decisions: Object.freeze([] as const),
    operations: Object.freeze([] as const),
  });
}
export function recordBytes(record: ReturnType<typeof pausedRecord>) {
  const bytes = encode(record);
  if (bytes.length > LIMITS.initialBytes) throw new SlotOwnerError('limit-exceeded');
  return bytes;
}

export function canonicalByteView(raw: unknown): raw is Uint8Array {
  return (
    raw instanceof Uint8Array &&
    ArrayBuffer.isView(raw) &&
    Object.getPrototypeOf(raw) === Uint8Array.prototype &&
    raw.buffer instanceof ArrayBuffer &&
    raw.length > 0 &&
    raw.length <= LIMITS.initialBytes &&
    raw.byteOffset === 0 &&
    raw.length === raw.buffer.byteLength
  );
}

/** Reconstruct every field against the physical key and canonical source owner.
 * A disposition is preserved evidence, not re-attestation of the old archive.
 * We retain no archive report or out-of-slot identities. */
export async function decodeRecordSnapshot(raw: unknown, key: ReturnType<typeof ownerKey>) {
  try {
    if (!canonicalByteView(raw)) throw new Error();
    const bytes = raw.slice();
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (data?.schema !== SLOT_OWNER_SCHEMA) throw new SlotOwnerError('unsupported');
    const [provider, slotId, scopeKey, collectionId] = key;
    if (key.length !== 4 || provider !== 'claude') throw new Error();
    ownerKey({ provider, slotId, scopeKey, collectionId });
    const source = decodeOwner(encode(data.sourceOwner), { provider, slotId, scopeKey });
    if (source.value.collectionId !== collectionId) throw new Error();
    const { targets: observed } = source.value.admission.catalog;
    const { targets, catalogDigest } = data.seed;
    if (
      !Array.isArray(targets) ||
      targets.length !== observed.length ||
      typeof catalogDigest !== 'string' ||
      !/^[a-f0-9]{64}$/u.test(catalogDigest)
    )
      throw new Error();
    const placed = await Promise.all(
      observed.map(async (target, i) => {
        const disposition: unknown = targets[i]?.disposition;
        if (disposition !== 'preserved-manual-hold' && disposition !== 'unresolved')
          throw new Error();
        return Object.freeze({
          ...target,
          conversationKey:
            CONVERSATION_KEY_VERSION +
            ':' +
            (await sha256Hex(conversationKeyInput(provider, target.conversationId))),
          disposition,
        });
      })
    );
    const seed = await sealSlotSeed(source, catalogDigest, Object.freeze(placed), sha256Hex);
    const record = pausedRecord(source.value, seed);
    if (!sameBytes(bytes, recordBytes(record))) throw new Error();
    return { value: record, bytes };
  } catch (error) {
    if (error instanceof SlotOwnerError && error.code === 'unsupported') throw error;
    throw new SlotOwnerError('corrupt');
  }
}

export async function decodeRecord(raw: unknown, key: ReturnType<typeof ownerKey>) {
  return (await decodeRecordSnapshot(raw, key)).value;
}
