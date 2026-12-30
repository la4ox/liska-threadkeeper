import { BINDING_BYTE_LIMIT, decodeScopeBinding } from '../chatgpt-local-scope-bindings/codec';
import { decodeLocalSlot, equalBytes } from '../chatgpt-local-slots/codec';
import { SLOT_BYTE_LIMIT, validRevision } from '../lib/chatgpt-local-slot-contract';
import { sha256Hex } from '../lib/sha256';

export const MAX_SCOPE_CAPSULE_BYTES = 4096;

const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const typedArrayTag = Object.getOwnPropertyDescriptor(
  typedArrayPrototype,
  Symbol.toStringTag
)!.get!;
const typedArrayByteLength = Object.getOwnPropertyDescriptor(
  typedArrayPrototype,
  'byteLength'
)!.get!;

type ScopePair = { slot: Uint8Array; binding: Uint8Array };

function invalid(): never {
  throw new Error('invalid-capsule');
}

function copyBytes(value: unknown, limit: number): Uint8Array {
  if (!ArrayBuffer.isView(value) || typedArrayTag.call(value) !== 'Uint8Array') invalid();
  const length: number = typedArrayByteLength.call(value);
  if (!length || length > limit) invalid();
  const copy = new Uint8Array(length);
  copy.set(value as Uint8Array);
  return copy;
}

async function descriptor(
  role: 'local-slot' | 'scope-binding',
  schema: string,
  key: string,
  bytes: Uint8Array
) {
  return {
    role,
    schema,
    key,
    byteLength: bytes.length,
    sha256: await sha256Hex(bytes),
    base64: btoa(String.fromCharCode(...bytes)),
  };
}

/** Export exact, validated byte spans, without adding any authority to their contents. */
export async function encodeScopeCapsule(
  pair: ScopePair,
  slotId: string,
  expectedRevision: number
): Promise<Uint8Array> {
  try {
    const slotBytes = copyBytes(pair.slot, SLOT_BYTE_LIMIT);
    const bindingBytes = copyBytes(pair.binding, BINDING_BYTE_LIMIT);
    const slot = decodeLocalSlot(slotBytes);
    const binding = decodeScopeBinding(bindingBytes);
    if (
      !slot ||
      !binding ||
      slot.slotId !== slotId ||
      binding.slotId !== slotId ||
      !validRevision(expectedRevision) ||
      slot.revision !== expectedRevision
    )
      invalid();

    // Field and record order are part of the v1 wire format.
    const body = {
      schema: 'liska-chatgpt-scope-recovery/1',
      purpose: 'private-scope-metadata-export',
      accountComplete: false,
      executionAuthorized: false,
      responseOwner: 'unresolved',
      records: await Promise.all([
        descriptor('local-slot', slot.schema, slotId, slotBytes),
        descriptor('scope-binding', binding.schema, slotId, bindingBytes),
      ]),
    };
    const bytes = encode({ ...body, envelopeSha256: await sha256Hex(encode(body)) });
    if (bytes.length > MAX_SCOPE_CAPSULE_BYTES) invalid();
    return bytes;
  } catch {
    invalid();
  }
}

function descriptorBytes(value: unknown, limit: number): Uint8Array {
  if (typeof value !== 'string' || value.length > 4 * Math.ceil(limit / 3)) invalid();
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

/** Verify wire integrity and selected pair; do not return records or restore anything. */
export async function verifyScopeCapsule(
  bytes: Uint8Array,
  slotId: string,
  expectedRevision: number
): Promise<void> {
  try {
    const snapshot = copyBytes(bytes, MAX_SCOPE_CAPSULE_BYTES);
    const records: unknown = JSON.parse(decoder.decode(snapshot))?.records;
    if (!Array.isArray(records) || records.length !== 2) invalid();
    const canonical = await encodeScopeCapsule(
      {
        slot: descriptorBytes(records[0]?.base64, SLOT_BYTE_LIMIT),
        binding: descriptorBytes(records[1]?.base64, BINDING_BYTE_LIMIT),
      },
      slotId,
      expectedRevision
    );
    // Enforce all descriptors and hashes, including exact Base64 and no duplicate or extra fields.
    if (!equalBytes(snapshot, canonical)) invalid();
  } catch {
    invalid();
  }
}
