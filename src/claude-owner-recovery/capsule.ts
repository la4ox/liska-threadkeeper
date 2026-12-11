import {
  ACCOUNT_OWNER_SCHEMA,
  ACCOUNT_SLOT_SCHEMA,
  decodeOwner,
  decodeOwnerKey,
  decodeSlot,
  demandSlotId,
  MAX_OWNER_BYTES,
  MAX_SLOT_BYTES,
  sameBytes,
} from '../account-catalog-owner/codec';
import { sha256Hex } from '../lib/sha256';
import {
  decodeRecordSnapshot,
  LIMITS,
  ownerKey,
  SLOT_OWNER_SCHEMA,
} from '../slot-execution-owner/codec';
import { MAX_CAPSULE_BYTES } from './contract';

const schema = 'liska-claude-owner-recovery-capsule/1';
const purpose = 'private-owner-recovery-metadata-export';
const specs = [
  ['account-slot', ACCOUNT_SLOT_SCHEMA, MAX_SLOT_BYTES],
  ['account-owner', ACCOUNT_OWNER_SCHEMA, MAX_OWNER_BYTES],
  ['paused-execution-owner', SLOT_OWNER_SCHEMA, LIMITS.initialBytes],
] as const;
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
const decoder = new TextDecoder('utf-8', { fatal: true });

type Original<K> = { readonly key: K; readonly bytes: Uint8Array };
export type RecoveryRecords = readonly [
  Original<string>,
  Original<['claude', string, string]>,
  Original<[string, string, string, string]>,
];

function base64(bytes: Uint8Array) {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192)
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  return btoa(chunks.join(''));
}

function invalid(): never {
  throw new Error('invalid-capsule');
}

/** Fixed insertion order is part of the v1 envelope wire format, with no trailing newline. */
export async function encodeCapsule(records: RecoveryRecords) {
  const descriptors = await Promise.all(
    specs.map(async ([role, schema, limit], i) => {
      const { key, bytes } = records[i];
      if (bytes.length < 1 || bytes.length > limit) invalid();
      return {
        role,
        schema,
        key,
        byteLength: bytes.length,
        sha256: await sha256Hex(bytes),
        base64: base64(bytes),
      };
    })
  );
  const body = {
    schema,
    purpose,
    accountComplete: false,
    executionAuthorized: false,
    checks: { candidateRows: 0, manualAttemptRows: 0, matchingRereads: true },
    records: descriptors,
  };
  const bytes = encode({ ...body, envelopeSha256: await sha256Hex(encode(body)) });
  if (bytes.length > MAX_CAPSULE_BYTES) invalid();
  return bytes;
}

export function exactBinding(
  owner: ReturnType<typeof decodeOwner>,
  paused: Awaited<ReturnType<typeof decodeRecordSnapshot>>,
  key: RecoveryRecords[2]['key']
) {
  const record = paused.value;
  return (
    sameBytes(owner.bytes, encode(record.sourceOwner)) &&
    sameBytes(encode(key), encode(ownerKey(record.seed.owner))) &&
    record.phase === 'paused' &&
    record.revision === 0 &&
    record.accountComplete === false &&
    record.executionAuthorized === false &&
    record.decisions.length === 0 &&
    record.operations.length === 0
  );
}

function descriptorBytes(text: unknown, limit: number) {
  if (typeof text !== 'string' || text.length > 4 * Math.ceil(limit / 3)) invalid();
  const bytes = Uint8Array.from(atob(text), character => character.charCodeAt(0));
  if (!bytes.length || bytes.length > limit || base64(bytes) !== text) invalid();
  return bytes;
}

/** Verify the worker wire before retaining bytes on the page. No load or restore path. */
export async function verifyCapsule(bytes: Uint8Array, selectedSlot: string): Promise<void> {
  try {
    if (!bytes.byteLength || bytes.byteLength > MAX_CAPSULE_BYTES) invalid();
    const data = JSON.parse(decoder.decode(bytes));
    if (data?.schema !== schema || !Array.isArray(data.records) || data.records.length !== 3)
      invalid();
    const [slotRow, ownerRow, executionRow] = data.records;
    const slotKey = demandSlotId(slotRow?.key);
    if (slotKey !== selectedSlot) invalid();
    const locator = decodeOwnerKey(ownerRow?.key);
    if (locator.slotId !== slotKey) invalid();
    const slot = decodeSlot(descriptorBytes(slotRow.base64, MAX_SLOT_BYTES), slotKey);
    const owner = decodeOwner(descriptorBytes(ownerRow.base64, MAX_OWNER_BYTES), locator);
    const { provider, slotId, scopeKey, collectionId } = owner.value;
    const key = ownerKey({ provider, slotId, scopeKey, collectionId });
    const execution = await decodeRecordSnapshot(
      descriptorBytes(executionRow?.base64, LIMITS.initialBytes),
      key
    );
    if (!exactBinding(owner, execution, key)) invalid();
    const canonical = await encodeCapsule([
      { key: slotKey, bytes: slot.bytes },
      { key: [provider, slotId, scopeKey], bytes: owner.bytes },
      { key, bytes: execution.bytes },
    ]);
    // Checks every descriptor and hash, the strict physical keys and all unknown or duplicate fields.
    if (!sameBytes(bytes, canonical)) invalid();
  } catch {
    invalid();
  }
}
