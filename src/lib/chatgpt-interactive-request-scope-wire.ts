import { GRAMMAR_NONCE } from './chatgpt-request-grammar-contract';

export const REQUEST_SCOPE_SCHEMA = 'liska-chatgpt-interactive-request-scope/1';
export const REQUEST_SCOPE_KIND = 'interactive-request-scope';
export const REQUEST_SCOPE_MARKER = '#liska-chatgpt-interactive-request-scope-v1=';
export const REQUEST_SCOPE_BIRTH = 'liska-chatgpt-interactive-request-scope-birth/1:';
export const REQUEST_SCOPE_WIRE = 'liska-chatgpt-interactive-request-scope-wire/1:';
export const REQUEST_SCOPE_WIRE_LIMIT = 320;
export const REQUEST_SCOPE_PAGE_MS = 20_000;
export const REQUEST_SCOPE_WORKER_MS = 25_000;
export const REQUEST_SCOPE_MAX_TIMESTAMP = 9_999_999_999_999;

export const REQUEST_SCOPE_PAGE_STOPS = [
  'candidate-mismatch',
  'grammar-invalid',
  'invalid-init',
  'carrier-unavailable',
  'unsupported-carrier',
  'invalid-carrier',
  'header-absent',
  'duplicate-header',
  'invalid-header-value',
  'hash-unavailable',
  'fetch-rejected',
  'response-url-mismatch',
  'response-redirected',
  'response-non-200',
  'response-non-json',
  'hook-unavailable',
  'page-timeout',
  'navigation-changed',
] as const;
export const REQUEST_SCOPE_STOPS = [
  ...REQUEST_SCOPE_PAGE_STOPS,
  'birth-unavailable',
  'document-replaced',
  'result-invalid',
  'worker-timeout',
  'cleanup-uncertain',
  'tab-unavailable',
  'session-unavailable',
  'operation-in-progress',
  'permission-unavailable',
  'source-required',
  'invalid-sender',
  'invalid-message',
] as const;

export type RequestScopePageStop = (typeof REQUEST_SCOPE_PAGE_STOPS)[number];
export type RequestScopeStop = (typeof REQUEST_SCOPE_STOPS)[number];
export type LiveScopeCarrier = 'init-record' | 'init-tuples';
export type RequestScopeTerminal =
  | { readonly status: 'observed'; readonly carrier: LiveScopeCarrier; readonly digest: string }
  | { readonly status: 'stopped'; readonly code: RequestScopeStop };

export function isLiveScopeCarrier(value: unknown): value is LiveScopeCarrier {
  return value === 'init-record' || value === 'init-tuples';
}

export function isScopeDigest(value: unknown): value is string {
  return typeof value === 'string' && value.length === 64 && !/[^0-9a-f]/.test(value);
}

export function isRequestScopeStop(value: unknown): value is RequestScopeStop {
  return REQUEST_SCOPE_STOPS.some(code => code === value);
}

export function isRequestScopeNonce(value: unknown): value is string {
  return typeof value === 'string' && GRAMMAR_NONCE.test(value);
}

export type RequestScopeWire =
  | { kind: 'ready' | 'pending' | 'missing' | 'not-armed' | 'route-mismatch' | 'invalid' }
  | { kind: 'terminal'; terminal: RequestScopeTerminal };

export function parseRequestScopeWire(raw: unknown, nonce: string): RequestScopeWire {
  if (
    typeof raw !== 'string' ||
    raw.length > REQUEST_SCOPE_WIRE_LIMIT ||
    !isRequestScopeNonce(nonce)
  )
    return { kind: 'invalid' };
  const prefix = REQUEST_SCOPE_WIRE + nonce + ':';
  if (raw === REQUEST_SCOPE_WIRE + 'missing') return { kind: 'missing' };
  if (raw === REQUEST_SCOPE_WIRE + 'route-mismatch') return { kind: 'route-mismatch' };
  if (!raw.startsWith(prefix)) return { kind: 'invalid' };
  const body = raw.slice(prefix.length);
  if (body === 'ready' || body === 'pending' || body === 'not-armed') return { kind: body };
  return parseScopeTerminal(body);
}

function parseScopeTerminal(body: string): RequestScopeWire {
  const [status, data, digest, extra] = body.split(':', 4);
  if (
    status === 'observed' &&
    extra === undefined &&
    isLiveScopeCarrier(data) &&
    isScopeDigest(digest)
  )
    return { kind: 'terminal', terminal: { status, carrier: data, digest } };
  const code = REQUEST_SCOPE_PAGE_STOPS.find(stop => stop === data);
  if (status === 'stopped' && code && digest === undefined)
    return { kind: 'terminal', terminal: { status, code } };
  return { kind: 'invalid' };
}
