import { sha256Hex } from './sha256';

export const CHATGPT_REQUEST_SCOPE_SCHEMA = 'liska-chatgpt-request-scope/1';
export const CHATGPT_REQUEST_SCOPE_HEADER = 'chatgpt-account-id';
export const CHATGPT_REQUEST_SCOPE_KEY_PREFIX = `${CHATGPT_REQUEST_SCOPE_SCHEMA}:sha256:`;

const ORIGIN = 'https://chatgpt.com';
const MAX_PAIRS = 32;
const MAX_NAME_LENGTH = 128;
const MAX_VALUE_LENGTH = 256;
const INVALID = Symbol('invalid request scope data');
const HEADER_NAME_INVALID_CHAR = /[^!#$%&'*+.^_`|~0-9A-Za-z-]/;
const HEADER_VALUE_INVALID_CHAR = /[^!-~]|,/;

const BASE = {
  schema: CHATGPT_REQUEST_SCOPE_SCHEMA,
  headerName: CHATGPT_REQUEST_SCOPE_HEADER,
  relation: 'effective-request-header',
  responseOwner: 'unresolved',
  principal: 'unresolved',
  crossRunLinkable: true,
} as const;

const CARRIERS = {
  init: { record: 'init-record', tuples: 'init-tuples' },
  request: { record: 'request-record', tuples: 'request-tuples' },
} as const;
type CarrierShape = 'record' | 'tuples';
type Source = keyof typeof CARRIERS;
type Carrier = (typeof CARRIERS)[Source][CarrierShape];
const CARRIER_NAMES = [...Object.values(CARRIERS.init), ...Object.values(CARRIERS.request)];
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

function initHeaders(init: unknown): unknown {
  if (init === undefined) return undefined;
  if (!isPlainRecord(init)) throw INVALID;
  const own = Object.getOwnPropertyDescriptor(init, 'headers');
  if (own) {
    if (!isData(own)) throw INVALID;
    return own.value;
  }
  if (
    Object.getPrototypeOf(init) === Object.prototype &&
    Object.getOwnPropertyDescriptor(Object.prototype, 'headers')
  )
    throw INVALID;
  return undefined;
}

function carrierShape(raw: unknown): CarrierShape | undefined {
  if (Array.isArray(raw))
    return Object.getPrototypeOf(raw) === Array.prototype ? 'tuples' : undefined;
  if (!isPlainRecord(raw)) return undefined;
  // A record with an inherited iterator would be handled as a sequence by Fetch.
  if (
    Object.getPrototypeOf(raw) === Object.prototype &&
    Object.getOwnPropertyDescriptor(Object.prototype, Symbol.iterator)
  )
    return undefined;
  return 'record';
}

function matchesHeader(name: unknown): boolean {
  if (
    typeof name !== 'string' ||
    name.length < 1 ||
    name.length > MAX_NAME_LENGTH ||
    HEADER_NAME_INVALID_CHAR.test(name)
  )
    throw INVALID;
  return name.toLowerCase() === CHATGPT_REQUEST_SCOPE_HEADER;
}

function denseCells(raw: object, max: number): PropertyDescriptor[] {
  const length: unknown = Object.getOwnPropertyDescriptor(raw, 'length')?.value;
  if (
    typeof length !== 'number' ||
    !Number.isInteger(length) ||
    length < 0 ||
    length > max ||
    Reflect.ownKeys(raw).length !== length + 1
  )
    throw INVALID;
  const cells: PropertyDescriptor[] = [];
  for (let index = 0; index < length; index += 1) cells.push(enumerableData(raw, index));
  return cells;
}

function recordMatches(raw: object): PropertyDescriptor[] {
  const names = Reflect.ownKeys(raw);
  if (names.length > MAX_PAIRS) throw INVALID;
  const matches: PropertyDescriptor[] = [];
  for (const name of names) {
    const matchesName = matchesHeader(name);
    const value = enumerableData(raw, name);
    if (matchesName) matches.push(value);
  }
  return matches;
}

function tupleMatches(raw: object): PropertyDescriptor[] {
  const matches: PropertyDescriptor[] = [];
  for (const cell of denseCells(raw, MAX_PAIRS)) {
    const tuple: unknown = cell.value;
    if (!Array.isArray(tuple) || Object.getPrototypeOf(tuple) !== Array.prototype) throw INVALID;
    const [name, value] = denseCells(tuple, 2);
    if (!name || !value) throw INVALID;
    if (matchesHeader(name.value)) matches.push(value);
  }
  return matches;
}

/** Project admission envelope, not a provider or general Fetch value specification. */
function admittedValue(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= MAX_VALUE_LENGTH &&
    !HEADER_VALUE_INVALID_CHAR.test(value)
  );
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
  let override: unknown;
  try {
    override = initHeaders(init);
  } catch {
    return stop('invalid-init');
  }

  const source: Source = override === undefined ? 'request' : 'init';
  const raw = source === 'request' ? requestHeaders : override;
  if (raw === undefined) return stop('carrier-unavailable');

  let shape: CarrierShape | undefined;
  try {
    shape = carrierShape(raw);
  } catch {
    return stop('unsupported-carrier');
  }
  if (!shape) return stop('unsupported-carrier');

  const carrier = CARRIERS[source][shape];
  let matches: PropertyDescriptor[];
  try {
    matches = (shape === 'record' ? recordMatches : tupleMatches)(raw as object);
  } catch {
    return stop('invalid-carrier', carrier);
  }
  if (matches.length === 0) return stop('header-absent', carrier);
  if (matches.length !== 1) return stop('duplicate-header', carrier);
  const value: unknown = matches[0].value;
  if (!admittedValue(value)) return stop('invalid-header-value', carrier);
  return hashScope(carrier, value);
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
