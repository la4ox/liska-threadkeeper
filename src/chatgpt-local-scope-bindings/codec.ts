import { collectorFields } from '../lib/account-slot-read-contract';
import { REQUEST_SCOPE_SCHEMA } from '../lib/chatgpt-interactive-request-scope-wire';
import { validSlotId } from '../lib/chatgpt-local-slot-contract';
import {
  CHATGPT_REQUEST_SCOPE_KEY_PREFIX,
  CHATGPT_REQUEST_SCOPE_SCHEMA,
} from '../lib/chatgpt-request-scope-contract';
import { equalBytes } from '../chatgpt-local-slots/codec';

// All string widths in the canonical /1 record are fixed.
export const BINDING_BYTE_LIMIT = 515;
const SCHEMA = 'liska-chatgpt-local-slot-scope-binding/1';

export function localScopeBinding(slotId: string, scopeKey: string) {
  return {
    schema: SCHEMA,
    provider: 'chatgpt',
    slotId,
    scopeKey,
    derivationSchema: CHATGPT_REQUEST_SCOPE_SCHEMA,
    evidenceSchema: REQUEST_SCOPE_SCHEMA,
    relation: 'accepted-client-request-input',
    crossRunLinkable: true,
    scopeBinding: 'unresolved',
    responseOwner: 'unresolved',
    principal: 'unresolved',
  } as const;
}

function validScopeKey(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length === CHATGPT_REQUEST_SCOPE_KEY_PREFIX.length + 64 &&
    value.startsWith(CHATGPT_REQUEST_SCOPE_KEY_PREFIX) &&
    !/[^0-9a-f]/u.test(value.slice(CHATGPT_REQUEST_SCOPE_KEY_PREFIX.length))
  );
}

type Binding = ReturnType<typeof localScopeBinding>;
const FIELDS = Object.keys(localScopeBinding('', '')) as (keyof Binding)[];

function snapshotBinding(value: unknown): Binding | undefined {
  const row = collectorFields(value, FIELDS);
  if (!row || !validSlotId(row.slotId) || !validScopeKey(row.scopeKey)) return;
  const canonical = localScopeBinding(row.slotId, row.scopeKey);
  return FIELDS.every(key => row[key] === canonical[key]) ? canonical : undefined;
}

export function encodeScopeBinding(value: unknown): Uint8Array | undefined {
  try {
    const binding = snapshotBinding(value);
    if (!binding) return;
    const bytes = new TextEncoder().encode(JSON.stringify(binding));
    if (bytes.length <= BINDING_BYTE_LIMIT) return bytes;
  } catch {
    return;
  }
}

const typedArrayTag = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(Uint8Array.prototype),
  Symbol.toStringTag
)!.get!;

function isCanonicalByteArray(value: unknown): value is Uint8Array {
  return (
    ArrayBuffer.isView(value) &&
    typedArrayTag.call(value) === 'Uint8Array' &&
    value.byteLength > 0 &&
    value.byteLength <= BINDING_BYTE_LIMIT &&
    value.byteOffset === 0 &&
    value.byteLength === value.buffer.byteLength
  );
}

export function decodeScopeBinding(value: unknown): Binding | undefined {
  if (!isCanonicalByteArray(value)) return;
  try {
    const binding = snapshotBinding(
      JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(value))
    );
    const canonical = binding && encodeScopeBinding(binding);
    if (canonical && equalBytes(value, canonical)) return binding;
  } catch {
    return;
  }
}
