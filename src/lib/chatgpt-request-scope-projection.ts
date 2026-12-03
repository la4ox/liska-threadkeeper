/** Synchronous projection of caller-supplied offline data. No page, transport or crypto access. */
export const CHATGPT_REQUEST_SCOPE_HEADER = 'chatgpt-account-id';
export const CHATGPT_REQUEST_SCOPE_SCHEMA = 'liska-chatgpt-request-scope/1';
export const CHATGPT_REQUEST_SCOPE_ORIGIN = 'https://chatgpt.com';

/** Only the selected primitive is serialized, never an object/array with a possible toJSON. */
export function requestScopePreimage(serializedValue: string): string {
  return `["${CHATGPT_REQUEST_SCOPE_SCHEMA}","${CHATGPT_REQUEST_SCOPE_ORIGIN}","${CHATGPT_REQUEST_SCOPE_HEADER}",${serializedValue}]`;
}
const UPPER_HEADER = 'CHATGPT-ACCOUNT-ID';
const PUNCTUATION = "!#$%&'*+-.^_`|~";
const INVALID = 'invalid-carrier';

export interface ScopeProjectionOps {
  readonly own: typeof Object.getOwnPropertyDescriptor;
  readonly keys: typeof Reflect.ownKeys;
  readonly prototype: typeof Object.getPrototypeOf;
  readonly isArray: typeof Array.isArray;
  readonly objectPrototype: object;
  readonly arrayPrototype: object;
  readonly iterator: symbol;
}

type Shape = 'record' | 'tuples';
export type ScopeCarrier = `${'init' | 'request'}-${Shape}`;
type Projection =
  | { status: 'selected'; carrier: ScopeCarrier; value: string }
  | { status: 'stopped'; code: 'invalid-init' | 'carrier-unavailable' | 'unsupported-carrier' }
  | {
      status: 'stopped';
      code: 'invalid-carrier' | 'header-absent' | 'duplicate-header' | 'invalid-header-value';
      carrier: ScopeCarrier;
    };

function plain(ops: ScopeProjectionOps, raw: unknown): raw is object {
  if (typeof raw !== 'object' || raw === null || ops.isArray(raw)) return false;
  const prototype: unknown = ops.prototype(raw);
  return prototype === null || prototype === ops.objectPrototype;
}

function initOverride(ops: ScopeProjectionOps, init: unknown): unknown {
  if (init === undefined) return undefined;
  if (!plain(ops, init)) throw INVALID;
  const field = ops.own(init, 'headers');
  if (field) {
    if (!ops.own(field, 'value')) throw INVALID;
    return field.value;
  }
  if (ops.prototype(init) !== null && ops.own(ops.objectPrototype, 'headers')) throw INVALID;
  return undefined;
}

function shapeOf(ops: ScopeProjectionOps, raw: unknown): Shape | undefined {
  if (ops.isArray(raw)) return ops.prototype(raw) === ops.arrayPrototype ? 'tuples' : undefined;
  if (!plain(ops, raw)) return undefined;
  if (ops.prototype(raw) !== null && ops.own(ops.objectPrototype, ops.iterator)) return undefined;
  return 'record';
}

function tokenChar(c: string): boolean {
  if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9')) return true;
  for (let i = 0; i < PUNCTUATION.length; i++) if (c === PUNCTUATION[i]) return true;
  return false;
}

function matches(name: unknown): boolean {
  if (typeof name !== 'string' || name.length === 0 || name.length > 128) throw INVALID;
  let target = name.length === CHATGPT_REQUEST_SCOPE_HEADER.length;
  for (let i = 0; i < name.length; i++) {
    const c = name[i];
    if (!tokenChar(c)) throw INVALID;
    if (target && c !== CHATGPT_REQUEST_SCOPE_HEADER[i] && c !== UPPER_HEADER[i]) target = false;
  }
  return target;
}

function admitted(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 256) return false;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c < '!' || c > '~' || c === ',') return false;
  }
  return true;
}

function data(ops: ScopeProjectionOps, raw: object, key: PropertyKey): PropertyDescriptor {
  const field = ops.own(raw, key);
  if (!field?.enumerable || !ops.own(field, 'value')) throw INVALID;
  return field;
}

function lengthOf(ops: ScopeProjectionOps, array: object, max: number): number {
  const length: unknown = ops.own(array, 'length')?.value;
  if (
    typeof length !== 'number' ||
    length % 1 !== 0 ||
    length < 0 ||
    length > max ||
    ops.keys(array).length !== length + 1
  )
    throw INVALID;
  return length;
}

type Selection = { count: number; value: unknown };
function consider(selection: Selection, match: boolean, field: PropertyDescriptor): void {
  if (!match) return; // Unrelated data values are not read or coerced.
  selection.count++;
  if (selection.count === 1) selection.value = field.value;
}

function scanRecord(ops: ScopeProjectionOps, raw: object, selection: Selection): void {
  const names = ops.keys(raw);
  if (names.length > 32) throw INVALID;
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    consider(selection, matches(name), data(ops, raw, name));
  }
}

function scanTuples(ops: ScopeProjectionOps, raw: object, selection: Selection): void {
  const count = lengthOf(ops, raw, 32);
  for (let i = 0; i < count; i++) {
    const pair: unknown = data(ops, raw, i).value;
    if (!ops.isArray(pair) || ops.prototype(pair) !== ops.arrayPrototype) throw INVALID;
    if (lengthOf(ops, pair, 2) !== 2) throw INVALID;
    const name = data(ops, pair, 0);
    const value = data(ops, pair, 1);
    consider(selection, matches(name.value), value);
  }
}

/** Internal transient selection, not an evidence receipt. The adapter consumes it before returning. */
export function projectOfflineRequestScope(
  ops: ScopeProjectionOps,
  init: unknown,
  requestHeaders: unknown
): Projection {
  let override: unknown;
  try {
    override = initOverride(ops, init);
  } catch {
    return { status: 'stopped', code: 'invalid-init' };
  }
  const source = override === undefined ? 'request' : 'init';
  const raw = source === 'request' ? requestHeaders : override;
  if (raw === undefined) return { status: 'stopped', code: 'carrier-unavailable' };
  let shape: Shape | undefined;
  try {
    shape = shapeOf(ops, raw);
  } catch {
    return { status: 'stopped', code: 'unsupported-carrier' };
  }
  if (!shape) return { status: 'stopped', code: 'unsupported-carrier' };
  const carrier: ScopeCarrier = `${source}-${shape}`;
  const selection: Selection = { count: 0, value: undefined };
  try {
    (shape === 'record' ? scanRecord : scanTuples)(ops, raw as object, selection);
  } catch {
    return { status: 'stopped', code: INVALID, carrier };
  }
  if (selection.count === 0) return { status: 'stopped', code: 'header-absent', carrier };
  if (selection.count !== 1) return { status: 'stopped', code: 'duplicate-header', carrier };
  if (!admitted(selection.value))
    return { status: 'stopped', code: 'invalid-header-value', carrier };
  return { status: 'selected', carrier, value: selection.value };
}
