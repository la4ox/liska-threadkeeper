import {
  CURRENT_QUERY_CLASSES,
  HEADER_NAMES_MARKER,
  HEADER_NAMES_PAGE_MS,
  HEADER_NAMES_WIRE as WIRE,
  HEADER_NAME_LENGTH_LIMIT,
  HEADER_NAME_TOKEN,
  HEADER_NAMES_LIMIT,
  type HeaderNamesPageStop,
} from '../../lib/chatgpt-interactive-header-names-evidence';

type PageWindow = Window & typeof globalThis;
type NativeCallable = CallableFunction;
type Start = { kind: 'inert' | 'ready' } | { kind: 'error'; code: 'hook-state-failed' };
const ORIGIN = 'https://chatgpt.com';
const ROOT = 'https://chatgpt.com/';
const PATH = '/backend-api/conversations';
const MARKER = ROOT + HEADER_NAMES_MARKER;
const URL_LIMIT = 4_096;
const GET = /^[gG][eE][tT](?![\s\S])/;
const DECIMAL = /^[0-9]+(?![\s\S])/;
const RAW_EXACT =
  /^(?:https:\/\/chatgpt\.com\/|\/\/chatgpt\.com\/|\/)?backend-api\/conversations(?![\s\S])/;
const JSON_ESSENCE =
  /^(?:application\/json|[!#$%&'*+.^_\x60|~0-9a-z-]+\/[!#$%&'*+.^_\x60|~0-9a-z-]+\+json)(?![\s\S])/i;
const HOOK_ERROR = { kind: 'error', code: 'hook-state-failed' } as const;

function markerNonce(href: string): string | undefined {
  if (href.length < MARKER.length + 16 || href.length > MARKER.length + 128) return undefined;
  let nonce = '';
  for (let i = 0; i < href.length; i += 1) {
    const char = href[i];
    if (i < MARKER.length) {
      if (char !== MARKER[i]) return undefined;
    } else if (char === '-' || (char >= 'a' && char <= 'z') || (char >= '0' && char <= '9')) {
      nonce += char;
    } else return undefined;
  }
  return nonce;
}

function snapshotNatives(page: PageWindow) {
  const { Object: O, Reflect: R, String: S, URL: U, Request: Q, Response: Res, Headers: H } = page;
  const own = O.getOwnPropertyDescriptor;
  const apply = R.apply;
  const clock = page.performance;
  const now = clock.now;
  const getter = (object: object, key: string): NativeCallable => {
    const get = own(object, key)?.get;
    if (!get) throw new Error('missing native getter');
    return get;
  };
  const keys = H.prototype.keys;
  // Capture the native *name* iterator; do not use entries, values, or forEach.
  const iterator = R.apply(keys, new H(), []);
  const next: unknown = iterator.next;
  if (typeof next !== 'function') throw new Error('missing native iterator');
  return {
    own,
    apply,
    define: O.defineProperty,
    delete: R.deleteProperty,
    prototype: O.getPrototypeOf,
    objectPrototype: O.prototype,
    arraySort: page.Array.prototype.sort,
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
    headerNames: keys,
    headerNameNext: next,
    promiseThen: page.Promise.prototype.then,
    now: () => apply(now, clock, []),
    setTimeout: page.setTimeout,
    clearTimeout: page.clearTimeout,
  };
}

type Natives = ReturnType<typeof snapshotNatives>;

function readInput(n: Natives, input: unknown): { raw: string; request?: Request } {
  if (typeof input === 'string') return { raw: input };
  if (typeof input !== 'object' || input === null) throw 'candidate-mismatch';
  try {
    return { raw: n.apply(n.urlHref, input, []) };
  } catch {
    return { raw: n.apply(n.requestUrl, input, []), request: input as Request };
  }
}

function getMethod(
  n: Natives,
  request: Request | undefined,
  init: RequestInit | undefined
): boolean {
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

type Candidate = { exactUrl: string } | { stop: HeaderNamesPageStop } | undefined;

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
    const route = new n.URL(head, ROOT);
    return { head, path: n.apply(n.urlPath, route, []), route };
  } catch {
    return undefined;
  }
}

/** Ignore unrelated origins/paths; once the exact normalized route appears, its near miss claims. */
function classify(n: Natives, args: Parameters<typeof fetch>): Candidate {
  const { raw, request } = readInput(n, args[0]);
  const query = n.apply(n.indexOf, raw, ['?']);
  const hash = n.apply(n.indexOf, raw, ['#']);
  const candidate = candidateRoute(n, raw, query, hash);
  if (!candidate) return undefined;
  const { head, path, route } = candidate;
  if (n.apply(n.urlOrigin, route, []) !== ORIGIN || path !== PATH) return undefined;
  if (!exactRoute(n, route, path, head) || hash >= 0 || !getMethod(n, request, args[1]))
    return { stop: 'candidate-mismatch' };
  if (query < 0 || raw.length > URL_LIMIT || !currentQuery(n, raw, query + 1))
    return { stop: 'grammar-invalid' };
  return { exactUrl: n.apply(n.urlHref, new n.URL(raw, ROOT), []) };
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

function stopWire(code: HeaderNamesPageStop): string {
  return 'stopped:' + code;
}

function observeNames(n: Natives, headers: Headers): string {
  const iterator = n.apply(n.headerNames, headers, []);
  const names: string[] = [];
  for (let count = 0; count <= HEADER_NAMES_LIMIT; count += 1) {
    const item = n.apply(n.headerNameNext, iterator, []);
    const done: unknown = n.own(item, 'done')?.value;
    if (done === true) {
      n.apply(n.arraySort, names, []);
      let wire = 'observed:';
      for (let i = 0; i < names.length; i += 1) wire += (i ? ',' : '') + names[i];
      return wire;
    }
    const name: unknown = n.own(item, 'value')?.value;
    if (
      done !== false ||
      count === HEADER_NAMES_LIMIT ||
      typeof name !== 'string' ||
      name.length > HEADER_NAME_LENGTH_LIMIT ||
      n.apply(n.regexExec, HEADER_NAME_TOKEN, [name]) === null
    )
      return stopWire('headers-invalid');
    let duplicate = false;
    for (let i = 0; i < names.length; i += 1) if (names[i] === name) duplicate = true;
    if (!duplicate) n.define(names, names.length, descriptor(name, true, true, true));
  }
  return stopWire('headers-invalid');
}

function observeResponse(n: Natives, response: Response, exactUrl: string): string {
  if (n.apply(n.responseRedirected, response, []) !== false) return stopWire('response-redirected');
  if (n.apply(n.responseUrl, response, []) !== exactUrl) return stopWire('response-url-mismatch');
  if (n.apply(n.responseStatus, response, []) !== 200) return stopWire('response-non-200');
  const headers = n.apply(n.responseHeaders, response, []);
  if (!jsonMediaType(n, headers)) return stopWire('response-non-json');
  try {
    return observeNames(n, headers);
  } catch {
    return stopWire('headers-invalid');
  }
}

function descriptor(
  value: unknown,
  writable: boolean,
  configurable: boolean,
  enumerable: boolean
): PropertyDescriptor {
  return { __proto__: null, value, writable, configurable, enumerable } as PropertyDescriptor;
}

export function startChatGptInteractiveHeaderNames(
  page: PageWindow,
  href = page.location.href
): Start {
  const nonce = markerNonce(href);
  if (!nonce || page.top !== page) return { kind: 'inert' };
  const prefix = WIRE + nonce + ':';
  let wire = 'not-armed';
  let check = () => {};
  const location = page.location;
  const onRoute = () => {
    try {
      const current = location.href;
      return current === href || current === ROOT;
    } catch {
      return false;
    }
  };
  try {
    const slot = '__liskaChatGptInteractiveHeaderNames_' + nonce;
    const { defineProperty, getOwnPropertyDescriptor } = page.Object;
    if (getOwnPropertyDescriptor(page, slot)) return HOOK_ERROR;
    defineProperty(
      page,
      slot,
      descriptor(
        () => {
          check();
          return onRoute() ? prefix + wire : WIRE + 'route-mismatch';
        },
        false,
        false,
        false
      )
    );
    return arm(
      page,
      snapshotNatives(page),
      onRoute,
      next => (wire = next),
      read => (check = read)
    );
  } catch {
    return HOOK_ERROR;
  }
}

// eslint-disable-next-line max-lines-per-function -- The exact promise, deadline and restoration share one claim.
function arm(
  page: PageWindow,
  n: Natives,
  onRoute: () => boolean,
  publish: (value: string) => void,
  installCheck: (check: () => void) => void
): Start {
  const original = n.own(page, 'fetch');
  if (original && !n.own(original, 'value')) return HOOK_ERROR;
  const fetch = original ? original.value : page.fetch;
  if (typeof fetch !== 'function') return HOOK_ERROR;
  const expires = n.now() + HEADER_NAMES_PAGE_MS;
  let timer: number | undefined;
  let settled = false;
  let claimed = false;
  let expectedUrl = '';
  const readExpectedUrl = () => expectedUrl;
  // Top-level identity authorizes restoration only. A page wrapper may still call ours.
  const canRestore = () => {
    const current = n.own(page, 'fetch');
    return current && n.own(current, 'value') && current.value === wrapper;
  };
  const finish = (wire: string): void => {
    if (settled) return;
    settled = true;
    expectedUrl = '';
    publish(wire);
    try {
      if (canRestore()) {
        if (original) n.define(page, 'fetch', original);
        else n.delete(page, 'fetch');
      }
    } catch {
      // A page may change or lock its own hook. A settled wrapper only forwards.
    }
    try {
      if (timer !== undefined) n.apply(n.clearTimeout, page, [timer]);
    } catch {
      // A late timer cannot settle twice.
    }
  };
  const check = () => {
    if (settled) return;
    try {
      if (!onRoute()) finish(stopWire('navigation-changed'));
      else if (n.now() >= expires) finish(stopWire('page-timeout'));
    } catch {
      finish(stopWire('hook-unavailable'));
    }
  };
  const wrapper: typeof window.fetch = function (this: unknown, ...args) {
    if (settled || claimed) return n.apply(fetch, this, args);
    check();
    if (settled) return n.apply(fetch, this, args);
    let candidate: Candidate;
    // A reflected init Proxy cannot re-enter and take a second claim.
    claimed = true;
    try {
      candidate = classify(n, args);
    } catch {
      candidate = { stop: 'candidate-mismatch' };
    }
    if (!candidate) claimed = false;
    else if ('stop' in candidate) finish(stopWire(candidate.stop));
    else {
      expectedUrl = candidate.exactUrl;
      publish('pending');
    }
    let promise: Promise<Response>;
    try {
      promise = n.apply(fetch, this, args);
    } catch (error) {
      if (candidate && !('stop' in candidate)) finish(stopWire('fetch-rejected'));
      throw error;
    }
    if (candidate && 'exactUrl' in candidate) {
      attach(n, promise, readExpectedUrl, check, () => settled, finish);
    }
    return promise;
  };
  try {
    n.define(
      page,
      'fetch',
      descriptor(
        wrapper,
        original?.writable ?? true,
        original?.configurable ?? true,
        original?.enumerable ?? true
      )
    );
    timer = n.apply(n.setTimeout, page, [
      () => {
        check();
        if (!settled) finish(stopWire('page-timeout'));
      },
      HEADER_NAMES_PAGE_MS,
    ]);
    installCheck(check);
    publish('ready');
    return { kind: 'ready' };
  } catch {
    finish('not-armed');
    return HOOK_ERROR;
  }
}

function attach(
  n: Natives,
  promise: Promise<Response>,
  readExpectedUrl: () => string,
  check: () => void,
  settled: () => boolean,
  finish: (wire: string) => void
): void {
  try {
    // Attaching a rejection reaction can change unhandledrejection reporting,
    // even though the original promise and rejection reason are unchanged.
    n.apply(n.promiseThen, promise, [
      (response: Response) => {
        check();
        if (settled()) return;
        try {
          finish(observeResponse(n, response, readExpectedUrl()));
        } catch {
          finish(stopWire('hook-unavailable'));
        }
      },
      () => {
        check();
        if (!settled()) finish(stopWire('fetch-rejected'));
      },
    ]);
  } catch {
    finish(stopWire('hook-unavailable'));
  }
}
