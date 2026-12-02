import { sha256Hex } from './sha256';
import {
  CHATGPT_REQUEST_SCOPE_HEADER,
  projectOfflineRequestScope,
  type ScopeCarrier as Carrier,
  type ScopeProjectionOps,
} from './chatgpt-request-scope-projection';

export { CHATGPT_REQUEST_SCOPE_HEADER };

export const CHATGPT_REQUEST_SCOPE_SCHEMA = 'liska-chatgpt-request-scope/1';
export const CHATGPT_REQUEST_SCOPE_KEY_PREFIX = `${CHATGPT_REQUEST_SCOPE_SCHEMA}:sha256:`;

const ORIGIN = 'https://chatgpt.com';
const INVALID = Symbol('invalid request scope data');
const OFFLINE_OPS: ScopeProjectionOps = {
  own: Object.getOwnPropertyDescriptor,
  keys: Reflect.ownKeys,
  prototype: Object.getPrototypeOf,
  isArray: Array.isArray,
  objectPrototype: Object.prototype,
  arrayPrototype: Array.prototype,
  iterator: Symbol.iterator,
};

const BASE = {
  schema: CHATGPT_REQUEST_SCOPE_SCHEMA,
  headerName: CHATGPT_REQUEST_SCOPE_HEADER,
  relation: 'effective-request-header',
  responseOwner: 'unresolved',
  principal: 'unresolved',
  crossRunLinkable: true,
} as const;

const CARRIER_NAMES = ['init-record', 'init-tuples', 'request-record', 'request-tuples'] as const;
const NO_CARRIER_STOPS = ['invalid-init', 'carrier-unavailable', 'unsupported-carrier'] as const;
const CARRIER_STOPS = [
  'invalid-carrier',
  'header-absent',
  'duplicate-header',
  'invalid-header-value',
  'hash-unavailable',
] as const;

type BareStop = (typeof NO_CARRIER_STOPS)[number];
type CarrierStop = (typeof CARRIER_STOPS)[number];
type Observed = typeof BASE & {
  readonly status: 'observed';
  readonly carrier: Carrier;
  readonly scopeKey: string;
};
type Stopped = typeof BASE & { readonly status: 'stopped' } & (
    | { readonly code: BareStop; readonly carrier?: never }
    | { readonly code: CarrierStop; readonly carrier: Carrier }
  );

export type ChatGptRequestScopeEvidence = Observed | Stopped;

function stop(code: BareStop): Stopped;
function stop(code: CarrierStop, carrier: Carrier): Stopped;
function stop(...stopData: [BareStop] | [CarrierStop, Carrier]): Stopped {
  if (stopData.length === 1) return { ...BASE, status: 'stopped', code: stopData[0] };
  return { ...BASE, status: 'stopped', code: stopData[0], carrier: stopData[1] };
}

function observed(carrier: Carrier, scopeKey: string): Observed {
  return { ...BASE, status: 'observed', carrier, scopeKey };
}

function isPlainRecord(raw: unknown): raw is object {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false;
  const proto: unknown = Object.getPrototypeOf(raw);
  return proto === Object.prototype || proto === null;
}

function isData(descriptor: PropertyDescriptor): boolean {
  return Object.getOwnPropertyDescriptor(descriptor, 'value') !== undefined;
}

function enumerableData(raw: object, key: PropertyKey): PropertyDescriptor {
  const descriptor = Object.getOwnPropertyDescriptor(raw, key);
  if (!descriptor?.enumerable || !isData(descriptor)) throw INVALID;
  return descriptor;
}

function fullDigest(value: unknown): value is string {
  return typeof value === 'string' && value.length === 64 && !/[^a-f0-9]/.test(value);
}

async function hashScope(carrier: Carrier, value: string): Promise<ChatGptRequestScopeEvidence> {
  try {
    // Exact JSON array of strings; serialize the primitive value, not an array with possible toJSON.
    const preimage = `["${CHATGPT_REQUEST_SCOPE_SCHEMA}","${ORIGIN}","${CHATGPT_REQUEST_SCOPE_HEADER}",${JSON.stringify(value)}]`;
    const digest = await sha256Hex(new TextEncoder().encode(preimage));
    return observed(carrier, `${CHATGPT_REQUEST_SCOPE_KEY_PREFIX}${digest}`);
  } catch {
    // Do not publish exception messages or any input value or material derived before hashing.
  }
  return stop('hash-unavailable', carrier);
}

/**
 * Offline, caller-supplied raw carriers only. Model the effective Fetch header source without
 * constructing Request/Headers, asserting whole-request validity, or checking the wire bytes.
 * JS reflection cannot identify transparent proxies or vouch for the supplied provenance.
 *
 * The full hash is a cross-run/cross-install local partition pseudonym, guessable from candidate
 * values, not anonymization. A different value/version goes to a new partition without merge or
 * rebind; collisions are not impossible, and JS memory erasure is not promised.
 *
 * No account/workspace identity, auth, principal, response ownership or completeness is proven.
 * Any future observer must independently bind evidence for the first candidate to the exact
 * original Fetch promise and response gates. This contract grants none of that authority.
 */
export async function observeChatGptRequestScope(
  init?: unknown,
  requestHeaders?: unknown
): Promise<ChatGptRequestScopeEvidence> {
  const result = projectOfflineRequestScope(OFFLINE_OPS, init, requestHeaders);
  if (result.status === 'selected') return hashScope(result.carrier, result.value);
  return { ...BASE, ...result };
}

function member<T extends string>(choices: readonly T[], value: unknown): value is T {
  return choices.some(choice => choice === value);
}

const BASE_FIELDS = Object.entries(BASE);
const BASE_KEYS = BASE_FIELDS.map(([key]) => key);
const BASE_FIELD_COUNT = BASE_KEYS.length;
const RECEIPT_KEYS = [...BASE_KEYS, 'status', 'carrier', 'scopeKey', 'code'];

function snapshotFields(raw: unknown): { fields: Record<string, unknown>; size: number } {
  if (!isPlainRecord(raw)) throw INVALID;
  const keys = Reflect.ownKeys(raw);
  if (keys.length < BASE_FIELD_COUNT + 2 || keys.length > BASE_FIELD_COUNT + 3) throw INVALID;
  const fields = Object.create(null) as Record<string, unknown>;
  for (const key of keys) {
    if (typeof key !== 'string' || !RECEIPT_KEYS.includes(key)) throw INVALID;
    fields[key] = enumerableData(raw, key).value;
  }
  if (!BASE_FIELDS.every(([key, value]) => fields[key] === value)) throw INVALID;
  return { fields, size: keys.length };
}

/** Shape validation only; an admissible copy does not attest where a digest came from. */
export function snapshotChatGptRequestScopeEvidence(
  raw: unknown
): ChatGptRequestScopeEvidence | undefined {
  try {
    const { fields, size } = snapshotFields(raw);
    const { status, carrier, scopeKey, code } = fields;
    const hasCarrier = member(CARRIER_NAMES, carrier);
    if (status === 'observed' && size === BASE_FIELD_COUNT + 3 && hasCarrier) {
      if (
        typeof scopeKey === 'string' &&
        scopeKey.startsWith(CHATGPT_REQUEST_SCOPE_KEY_PREFIX) &&
        fullDigest(scopeKey.slice(CHATGPT_REQUEST_SCOPE_KEY_PREFIX.length))
      )
        return observed(carrier, scopeKey);
    }
    if (status === 'stopped' && !Object.getOwnPropertyDescriptor(fields, 'scopeKey')) {
      if (size === BASE_FIELD_COUNT + 2 && member(NO_CARRIER_STOPS, code)) return stop(code);
      if (size === BASE_FIELD_COUNT + 3 && hasCarrier && member(CARRIER_STOPS, code))
        return stop(code, carrier);
    }
  } catch {
    // Opaque validation failure, including exceptions from reflection.
  }
  return undefined;
}
