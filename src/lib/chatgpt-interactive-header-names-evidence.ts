import { requestGrammarFields } from './chatgpt-request-grammar-contract';

export const HEADER_NAMES_SCHEMA = 'liska-chatgpt-interactive-header-names/2';
export const HEADER_NAMES_MARKER = '#liska-chatgpt-interactive-header-names-v2=';
export const HEADER_NAMES_WIRE = 'liska-chatgpt-interactive-header-names-wire/2:';
export const HEADER_NAMES_PAGE_MS = 20_000;
export const HEADER_NAMES_WORKER_MS = 25_000;
export const HEADER_NAMES_WIRE_LIMIT = 8_512;
export const HEADER_NAMES_LIMIT = 64;
export const HEADER_NAME_LENGTH_LIMIT = 128;
export const HEADER_NAME_TOKEN = /^[!#$%&'*+.^_`|~0-9a-z-]+(?![\s\S])/;

export const CURRENT_QUERY_CLASSES = [
  ['exclude_conversation_origin', 'other'],
  ['expand', 'boolean-token'],
  ['hide_snorlax', 'boolean-token'],
  ['is_archived', 'boolean-token'],
  ['is_starred', 'boolean-token'],
  ['limit', 'unsigned-decimal'],
  ['offset', 'unsigned-decimal'],
  ['order', 'other'],
] as const;

const PAGE_STOPS = [
  'candidate-mismatch',
  'grammar-invalid',
  'response-redirected',
  'response-url-mismatch',
  'response-non-200',
  'response-non-json',
  'headers-invalid',
  'fetch-rejected',
  'page-timeout',
  'navigation-changed',
  'hook-unavailable',
] as const;
const WORKER_STOPS = [
  'tab-unavailable',
  'source-required',
  'worker-timeout',
  'birth-unavailable',
  'reader-missing',
  'document-replaced',
  'result-invalid',
  'stale-completion',
] as const;

export type HeaderNamesPageStop = (typeof PAGE_STOPS)[number];
export type HeaderNamesStop = HeaderNamesPageStop | (typeof WORKER_STOPS)[number];
export type HeaderNamesTerminal =
  | { readonly status: 'observed'; readonly headerNames: readonly string[] }
  | { readonly status: 'stopped'; readonly code: HeaderNamesStop };

export type HeaderNamesMilestones = {
  birthVerified: boolean;
  mainReaderReached: boolean;
  observerReady: boolean;
};

export const HEADER_MILESTONE_KEYS = ['birthVerified', 'mainReaderReached', 'observerReady'];

function clean<T extends string>(list: readonly T[], value: unknown): T | undefined {
  return list.find(item => value === item);
}

function exactArray(raw: unknown, max: number): unknown[] {
  if (!Array.isArray(raw) || Object.getPrototypeOf(raw) !== Array.prototype)
    throw new Error('Invalid evidence array');
  const length: unknown = Object.getOwnPropertyDescriptor(raw, 'length')?.value;
  if (typeof length !== 'number' || length > max || Reflect.ownKeys(raw).length !== length + 1)
    throw new Error('Invalid evidence length');
  return Array.from({ length }, (_, index) => {
    const cell = Object.getOwnPropertyDescriptor(raw, index);
    if (!cell?.enumerable || !Object.getOwnPropertyDescriptor(cell, 'value'))
      throw new Error('Invalid evidence cell');
    return cell.value as unknown;
  });
}

function snapshotNames(raw: unknown): string[] {
  const names: string[] = [];
  for (const name of exactArray(raw, HEADER_NAMES_LIMIT)) {
    if (
      typeof name !== 'string' ||
      name.length > HEADER_NAME_LENGTH_LIMIT ||
      !HEADER_NAME_TOKEN.test(name) ||
      (names.length > 0 && name <= names[names.length - 1])
    )
      throw new Error('Invalid header names');
    names.push(name);
  }
  return names;
}

export function snapshotHeaderNamesMilestones(fields: readonly unknown[]): HeaderNamesMilestones {
  const [birthVerified, mainReaderReached, observerReady] = fields;
  if (
    typeof birthVerified !== 'boolean' ||
    typeof mainReaderReached !== 'boolean' ||
    typeof observerReady !== 'boolean' ||
    (observerReady && !mainReaderReached) ||
    (mainReaderReached && !birthVerified)
  )
    throw new Error('Invalid header observation milestones');
  return { birthVerified, mainReaderReached, observerReady };
}

export function validateHeaderNamesStop(
  raw: unknown,
  milestones: HeaderNamesMilestones,
  cleanup: 'closed' | 'not-created'
): HeaderNamesStop {
  const page = clean(PAGE_STOPS, raw);
  const code = page ?? clean(WORKER_STOPS, raw);
  if (!code) throw new Error('Invalid header observation stop');
  if (cleanup === 'not-created') {
    if (
      milestones.birthVerified ||
      !clean(['source-required', 'tab-unavailable', 'worker-timeout'], code)
    )
      throw new Error('Inconsistent header observation stop');
  } else if (!consistentClosedStop(code, page !== undefined, milestones)) {
    throw new Error('Inconsistent header observation stop');
  }
  return code;
}

function consistentClosedStop(
  code: HeaderNamesStop,
  page: boolean,
  milestones: HeaderNamesMilestones
): boolean {
  const { birthVerified, mainReaderReached, observerReady } = milestones;
  if (page && code !== 'navigation-changed' && code !== 'hook-unavailable' && !observerReady)
    return false;
  switch (code) {
    case 'source-required':
      return false;
    case 'hook-unavailable':
      return mainReaderReached;
    case 'birth-unavailable':
      return !birthVerified;
    case 'reader-missing':
      return mainReaderReached && !observerReady;
    case 'document-replaced':
      return birthVerified;
    default:
      return true;
  }
}

type PageWire =
  | { kind: 'ready' | 'pending' | 'not-armed' | 'missing' | 'route-mismatch' | 'invalid' }
  | { kind: 'terminal'; terminal: HeaderNamesTerminal };

export function parseHeaderNamesWire(raw: unknown, nonce: string): PageWire {
  if (typeof raw !== 'string' || raw.length > HEADER_NAMES_WIRE_LIMIT) return { kind: 'invalid' };
  if (raw === `${HEADER_NAMES_WIRE}missing`) return { kind: 'missing' };
  if (raw === `${HEADER_NAMES_WIRE}route-mismatch`) return { kind: 'route-mismatch' };
  const prefix = `${HEADER_NAMES_WIRE}${nonce}:`;
  if (!raw.startsWith(prefix)) return { kind: 'invalid' };
  const wire = raw.slice(prefix.length);
  if (wire === 'ready' || wire === 'pending' || wire === 'not-armed') return { kind: wire };
  if (wire.startsWith('stopped:')) {
    const code = clean(PAGE_STOPS, wire.slice('stopped:'.length));
    if (code) return { kind: 'terminal', terminal: { status: 'stopped', code } };
  }
  if (wire.startsWith('observed:')) {
    const names = wire.slice('observed:'.length);
    try {
      return {
        kind: 'terminal',
        terminal: { status: 'observed', headerNames: snapshotNames(names ? names.split(',') : []) },
      };
    } catch {
      return { kind: 'invalid' };
    }
  }
  return { kind: 'invalid' };
}

function currentRequest() {
  return {
    route: 'ordinary-candidate',
    method: 'GET',
    knownQuery: CURRENT_QUERY_CLASSES.map(([name, valueClass]) => ({
      name,
      occurrences: 'one',
      valueClass,
    })),
    unknownNamePresent: false,
    duplicateKnownName: false,
    ambiguousRawEncoding: false,
  } as const;
}

const RESPONSE = { redirected: false, urlMatches: true, httpStatus: 200, json: true } as const;
const BINDING = { scopeBinding: 'unresolved', probeDispatchCount: 0, transport: 'fetch' } as const;
type ReceiptBase = HeaderNamesMilestones & typeof BINDING;
export type HeaderNamesOutcome = ReceiptBase &
  (
    | {
        readonly status: 'observed';
        readonly cleanup: 'closed';
        readonly request: ReturnType<typeof currentRequest>;
        readonly response: typeof RESPONSE;
        readonly headerNames: readonly string[];
      }
    | {
        readonly status: 'stopped';
        readonly code: HeaderNamesStop;
        readonly cleanup: 'not-created' | 'closed';
      }
    | { readonly status: 'interrupted'; readonly cleanup: 'not-created' | 'closed' }
  );

export function headerNamesOutcome(
  milestones: HeaderNamesMilestones,
  cleanup: 'not-created' | 'closed',
  terminal: HeaderNamesTerminal | { status: 'interrupted' }
): HeaderNamesOutcome {
  const common = { ...BINDING, ...milestones };
  if (terminal.status !== 'observed') return { ...common, cleanup, ...terminal };
  if (cleanup !== 'closed' || !milestones.observerReady)
    throw new Error('Incomplete header observation');
  return { ...common, cleanup, ...terminal, request: currentRequest(), response: { ...RESPONSE } };
}

function verifyProjection(raw: unknown, expected: object): void {
  const keys = Object.keys(expected);
  const fields = requestGrammarFields(raw, keys);
  if (Object.values(expected).some((value, index) => value !== fields[index]))
    throw new Error('Invalid fixed projection');
}

function verifyRequest(raw: unknown): void {
  const { knownQuery, ...fixed } = currentRequest();
  const fields = requestGrammarFields(raw, ['knownQuery', ...Object.keys(fixed)]);
  if (Object.values(fixed).some((value, index) => value !== fields[index + 1]))
    throw new Error('Invalid fixed request');
  const rows = exactArray(fields[0], knownQuery.length);
  if (rows.length !== knownQuery.length) throw new Error('Incomplete current grammar');
  knownQuery.forEach((row, index) => verifyProjection(rows[index], row));
}

function validBinding(binding: unknown, count: unknown, transport: unknown): boolean {
  return (
    binding === BINDING.scopeBinding &&
    count === BINDING.probeDispatchCount &&
    transport === BINDING.transport
  );
}

export function snapshotHeaderNamesOutcome(raw: unknown): HeaderNamesOutcome {
  if (typeof raw !== 'object' || raw === null) throw new Error('Missing header names outcome');
  const status: unknown = Object.getOwnPropertyDescriptor(raw, 'status')?.value;
  const base = ['scopeBinding', 'probeDispatchCount', 'transport', ...HEADER_MILESTONE_KEYS];
  const payload =
    status === 'observed'
      ? ['request', 'response', 'headerNames']
      : status === 'stopped'
        ? ['code']
        : [];
  const [binding, count, transport, birth, reader, ready, , cleanup, first, response, names] =
    requestGrammarFields(raw, [...base, 'status', 'cleanup', ...payload]);
  if (
    !validBinding(binding, count, transport) ||
    (cleanup !== 'closed' && cleanup !== 'not-created')
  )
    throw new Error('Invalid response evidence identity');
  const milestones = snapshotHeaderNamesMilestones([birth, reader, ready]);
  if (status === 'observed') {
    verifyRequest(first);
    verifyProjection(response, RESPONSE);
    return headerNamesOutcome(milestones, cleanup, { status, headerNames: snapshotNames(names) });
  }
  if (status === 'stopped') {
    const code = validateHeaderNamesStop(first, milestones, cleanup);
    return headerNamesOutcome(milestones, cleanup, { status, code });
  }
  if (status === 'interrupted' && (cleanup === 'closed' || !milestones.birthVerified))
    return headerNamesOutcome(milestones, cleanup, { status });
  throw new Error('Invalid response evidence status');
}

export function snapshotHeaderNamesTerminal(
  raw: unknown,
  milestones: HeaderNamesMilestones
): HeaderNamesTerminal {
  if (typeof raw !== 'object' || raw === null) throw new Error('Missing header terminal');
  const status: unknown = Object.getOwnPropertyDescriptor(raw, 'status')?.value;
  if (status === 'observed' && milestones.observerReady) {
    const [, names] = requestGrammarFields(raw, ['status', 'headerNames']);
    return { status, headerNames: snapshotNames(names) };
  }
  if (status === 'stopped') {
    const [, code] = requestGrammarFields(raw, ['status', 'code']);
    return { status, code: validateHeaderNamesStop(code, milestones, 'closed') };
  }
  throw new Error('Invalid header terminal');
}
