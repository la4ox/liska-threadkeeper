import {
  SLOT_BYTE_LIMIT,
  snapshotLocalSlot,
  type ChatGptLocalSlot,
} from '../lib/chatgpt-local-slot-contract';

export function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((byte, index) => byte === right[index]);
}

export function encodeLocalSlot(value: unknown): Uint8Array | undefined {
  const slot = snapshotLocalSlot(value);
  return slot && new TextEncoder().encode(JSON.stringify(slot));
}

const typedArrayTag = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(Uint8Array.prototype),
  Symbol.toStringTag
)!.get!;

function isUint8Array(value: unknown): value is Uint8Array {
  return ArrayBuffer.isView(value) && typedArrayTag.call(value) === 'Uint8Array';
}

export function decodeLocalSlot(value: unknown): ChatGptLocalSlot | undefined {
  if (
    !isUint8Array(value) ||
    !value.length ||
    value.length > SLOT_BYTE_LIMIT ||
    value.byteOffset !== 0 ||
    value.byteLength !== value.buffer.byteLength
  )
    return;
  try {
    const slot = snapshotLocalSlot(
      JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(value))
    );
    const canonical = slot && encodeLocalSlot(slot);
    if (canonical && equalBytes(value, canonical)) return slot;
  } catch {
    return;
  }
}
