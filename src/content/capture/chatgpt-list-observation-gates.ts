import { CURRENT_QUERY_CLASSES } from '../../lib/chatgpt-interactive-header-names-evidence';

/** Captured query/response gates shared by the two wrapper-tolerant actions. */
type PageWindow = Window & typeof globalThis;
type NativeCallable = CallableFunction;
const ORIGIN = 'https://chatgpt.com';
export const CHATGPT_LIST_ROOT = 'https://chatgpt.com/';
const PATH = '/backend-api/conversations';
const URL_LIMIT = 4_096;
const GET = /^[gG][eE][tT](?![\s\S])/;
const DECIMAL = /^[0-9]+(?![\s\S])/;
const RAW_EXACT =
  /^(?:https:\/\/chatgpt\.com\/|\/\/chatgpt\.com\/|\/)?backend-api\/conversations(?![\s\S])/;
const JSON_ESSENCE =
  /^(?:application\/json|[!#$%&'*+.^_\x60|~0-9a-z-]+\/[!#$%&'*+.^_\x60|~0-9a-z-]+\+json)(?![\s\S])/i;

export function snapshotListNatives(page: PageWindow) {
  const { Object: O, Reflect: R, String: S, URL: U, Request: Q, Response: Res, Headers: H } = page;
  const own = O.getOwnPropertyDescriptor;
  const apply = R.apply;
  const getter = (object: object, key: string): NativeCallable => {
    const get = own(object, key)?.get;
    if (!get) throw new Error('missing native getter');
    return get;
  };
  return {
    own,
    apply,
    prototype: O.getPrototypeOf,
    objectPrototype: O.prototype,
    regexExec: page.RegExp.prototype.exec,
    slice: S.prototype.slice,
    trim: S.prototype.trim,
    indexOf: S.prototype.indexOf,
    charCodeAt: S.prototype.charCodeAt,
    URL: U,
    urlHref: getter(U.prototype, 'href'),
    urlPath: getter(U.prototype, 'pathname'),
    urlOrigin: getter(U.prototype, 'origin'),
    requestUrl: getter(Q.prototype, 'url'),
    requestMethod: getter(Q.prototype, 'method'),
    responseStatus: getter(Res.prototype, 'status'),
    responseRedirected: getter(Res.prototype, 'redirected'),
    responseUrl: getter(Res.prototype, 'url'),
    responseHeaders: getter(Res.prototype, 'headers'),
    responseContentType: H.prototype.get,
  };
}

type Natives = ReturnType<typeof snapshotListNatives>;

export function readListInput(n: Natives, input: unknown): { raw: string; request?: Request } {
  if (typeof input === 'string') return { raw: input };
  if (typeof input !== 'object' || input === null) throw 'candidate-mismatch';
  try {
    return { raw: n.apply(n.urlHref, input, []) };
  } catch {
    return { raw: n.apply(n.requestUrl, input, []), request: input as Request };
  }
}

function getMethod(n: Natives, request: Request | undefined, init: unknown): boolean {
  if (init != null) {
    const proto = n.prototype(init);
    if (proto !== null && proto !== n.objectPrototype) return false;
    const method = n.own(init, 'method');
    if (method) {
      if (!n.own(method, 'value')) return false;
      const value: unknown = method.value;
      if (value !== undefined) {
        return typeof value === 'string' && n.apply(n.regexExec, GET, [value]) !== null;
      }
    } else if (proto !== null && n.own(proto, 'method')) return false;
  }
  return request === undefined || n.apply(n.requestMethod, request, []) === 'GET';
}

function classOf(n: Natives, value: string) {
  if (value === 'true' || value === 'false') return 'boolean-token';
  if (value === '') return 'empty';
  return n.apply(n.regexExec, DECIMAL, [value]) !== null ? 'unsigned-decimal' : 'other';
}

function acceptedPair(n: Natives, raw: string, begin: number, end: number): number {
  const at = n.apply(n.indexOf, raw, ['=', begin]);
  if (at <= begin || at >= end) return 0;
  const name = n.apply(n.slice, raw, [begin, at]);
  for (let index = 0; index < CURRENT_QUERY_CLASSES.length; index += 1) {
    const pair = CURRENT_QUERY_CLASSES[index];
    if (name !== pair[0]) continue;
    for (let i = at + 1; i < end; i += 1) {
      const char = raw[i];
      // Never accept raw encoding that could change the query grammar in transport.
      if (char === '%' || char === '+' || char <= ' ' || char === '\x7f') return 0;
    }
    const value = n.apply(n.slice, raw, [at + 1, end]);
    return classOf(n, value) === pair[1] ? 1 << index : 0;
  }
  return 0; // Do not extract unknown values.
}

function currentQuery(n: Natives, raw: string, offset: number): boolean {
  let seen = 0;
  for (
    let begin = offset, count = 0;
    begin <= raw.length && count < CURRENT_QUERY_CLASSES.length;
    count += 1
  ) {
    const delimiter = n.apply(n.indexOf, raw, ['&', begin]);
    const bit = acceptedPair(n, raw, begin, delimiter < 0 ? raw.length : delimiter);
    if (bit === 0 || (seen & bit) !== 0) return false;
    seen |= bit;
    if (delimiter < 0) return seen === (1 << CURRENT_QUERY_CLASSES.length) - 1;
    begin = delimiter + 1;
  }
  return false;
}

type Candidate =
  | { exactUrl: string }
  | { stop: 'candidate-mismatch' | 'grammar-invalid' }
  | undefined;

function exactRoute(n: Natives, route: URL, path: string, rawHead: string): boolean {
  return (
    n.apply(n.urlOrigin, route, []) === ORIGIN &&
    path === PATH &&
    n.apply(n.regexExec, RAW_EXACT, [rawHead]) !== null
  );
}

function candidateRoute(
  n: Natives,
  raw: string,
  query: number,
  hash: number
): { head: string; path: string; route: URL } | undefined {
  const end = query < 0 ? hash : hash < 0 ? query : query < hash ? query : hash;
  // Do not let an unrelated long bootstrap fetch consume the one candidate.
  // The exact same-origin path can always be established from its bounded head.
  if ((end < 0 ? raw.length : end) > URL_LIMIT) return undefined;
  const head = end < 0 ? raw : n.apply(n.slice, raw, [0, end]);
  try {
    const route = new n.URL(head, CHATGPT_LIST_ROOT);
    return { head, path: n.apply(n.urlPath, route, []), route };
  } catch {
    return undefined;
  }
}

/** Ignore unrelated origins/paths; once the exact normalized route appears, its near miss claims. */
export function classifyListRequest(
  n: Natives,
  { raw, request }: ReturnType<typeof readListInput>,
  init: unknown
): Candidate {
  const query = n.apply(n.indexOf, raw, ['?']);
  const hash = n.apply(n.indexOf, raw, ['#']);
  const candidate = candidateRoute(n, raw, query, hash);
  if (!candidate) return undefined;
  const { head, path, route } = candidate;
  if (n.apply(n.urlOrigin, route, []) !== ORIGIN || path !== PATH) return undefined;
  if (!exactRoute(n, route, path, head) || hash >= 0 || !getMethod(n, request, init))
    return { stop: 'candidate-mismatch' };
  if (query < 0 || raw.length > URL_LIMIT || !currentQuery(n, raw, query + 1))
    return { stop: 'grammar-invalid' };
  return { exactUrl: n.apply(n.urlHref, new n.URL(raw, CHATGPT_LIST_ROOT), []) };
}

function jsonMediaType(n: Natives, headers: Headers): boolean {
  // The sole value read: classify bounded content-type, never return or persist it.
  const value: unknown = n.apply(n.responseContentType, headers, ['content-type']);
  if (typeof value !== 'string' || value.length === 0 || value.length > 255) return false;
  for (let i = 0; i < value.length; i += 1) {
    const code = n.apply(n.charCodeAt, value, [i]);
    if (code <= 0x1f || code === 0x7f || code === 0x2c) return false;
  }
  const separator = n.apply(n.indexOf, value, [';']);
  const essence = n.apply(
    n.trim,
    separator < 0 ? value : n.apply(n.slice, value, [0, separator]),
    []
  );
  return n.apply(n.regexExec, JSON_ESSENCE, [essence]) !== null;
}

type ResponseGate =
  | { headers: Headers }
  | {
      stop:
        | 'response-redirected'
        | 'response-url-mismatch'
        | 'response-non-200'
        | 'response-non-json';
    };

export function gateListResponse(n: Natives, response: Response, exactUrl: string): ResponseGate {
  if (n.apply(n.responseRedirected, response, []) !== false)
    return { stop: 'response-redirected' } as const;
  if (n.apply(n.responseUrl, response, []) !== exactUrl)
    return { stop: 'response-url-mismatch' } as const;
  if (n.apply(n.responseStatus, response, []) !== 200) return { stop: 'response-non-200' } as const;
  const headers = n.apply(n.responseHeaders, response, []);
  return jsonMediaType(n, headers)
    ? ({ headers } as const)
    : ({ stop: 'response-non-json' } as const);
}
