import {
  CHATGPT_REQUEST_GRAMMAR_CLASSES as CLASSES,
  CHATGPT_REQUEST_GRAMMAR_KEYS as KEYS,
  CHATGPT_REQUEST_GRAMMAR_PAIR_LIMIT as PAIR_LIMIT,
  CHATGPT_REQUEST_GRAMMAR_WIRE as WIRE,
  type ChatGptRequestGrammarPageStop,
  type GrammarMethod,
  type GrammarRoute,
} from '../../lib/chatgpt-request-grammar-contract';

type PageWindow = Window & typeof globalThis;
type Start = { kind: 'inert' | 'ready' } | { kind: 'error'; code: 'hook-state-failed' };
const ORIGIN = 'https://chatgpt.com';
const ROOT = `${ORIGIN}/`;
const MARKER = `${ROOT}#liska-chatgpt-request-grammar=`;
const URL_LIMIT = 4_096;
const PATH_LIMIT = 8;
const DEADLINE_MS = 20_000;
const UNSUPPORTED = 'input-unsupported';
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const GET = /^[gG][eE][tT](?![\s\S])/;
const TOKEN = /^[!#$%&'*+.^_`|~0-9a-z-]+(?![\s\S])/i;
const DECIMAL = /^[0-9]+(?![\s\S])/;
const GIZMO = /^\/backend-api\/gizmos\/[^/]+\/conversations(?![\s\S])/;
const HOOK_ERROR = { kind: 'error', code: 'hook-state-failed' } as const;

function markerNonce(href: string): string | undefined {
  if (href.length < MARKER.length + 16 || href.length > MARKER.length + 128) return undefined;
  let nonce = '';
  for (let index = 0; index < href.length; index += 1) {
    const char = href[index];
    if (index < MARKER.length) {
      if (char !== MARKER[index]) return undefined;
    } else if (char === '-' || (char >= 'a' && char <= 'z') || (char >= '0' && char <= '9')) {
      nonce += char;
    } else {
      return undefined;
    }
  }
  return nonce;
}

function snapshotNatives(page: PageWindow) {
  const { Object: O, Reflect: R, String: S, URL: U, Request: Q } = page;
  const own = O.getOwnPropertyDescriptor;
  const getter = (object: object, key: string): CallableFunction => {
    const get = own(object, key)?.get;
    if (!get) throw UNSUPPORTED;
    return get;
  };
  return {
    own,
    apply: R.apply,
    define: O.defineProperty,
    delete: R.deleteProperty,
    prototype: O.getPrototypeOf,
    objectPrototype: O.prototype,
    exec: page.RegExp.prototype.exec,
    slice: S.prototype.slice,
    indexOf: S.prototype.indexOf,
    lastIndexOf: S.prototype.lastIndexOf,
    URL: U,
    urlHref: getter(U.prototype, 'href'),
    urlOrigin: getter(U.prototype, 'origin'),
    urlProtocol: getter(U.prototype, 'protocol'),
    urlUsername: getter(U.prototype, 'username'),
    urlPassword: getter(U.prototype, 'password'),
    requestUrl: getter(Q.prototype, 'url'),
    requestMethod: getter(Q.prototype, 'method'),
    setTimeout: page.setTimeout,
    clearTimeout: page.clearTimeout,
  };
}

type Natives = ReturnType<typeof snapshotNatives>;
type FetchSource = { raw: string; request?: Request };

function matches(n: Natives, regex: RegExp, text: string): boolean {
  return n.apply(n.exec, regex, [text]) !== null;
}

/** No coercion, getters from the argument, Request construction, or inspection of arbitrary objects. */
function fetchSource(n: Natives, input: unknown): FetchSource {
  if (typeof input === 'string') return { raw: input, request: undefined };
  if (typeof input !== 'object' || input === null) throw UNSUPPORTED;
  try {
    return { raw: n.apply(n.urlHref, input, []), request: undefined };
  } catch {
    return { raw: n.apply(n.requestUrl, input, []), request: input as Request };
  }
}

function rawPath(n: Natives, head: string): string {
  const scheme = n.apply(n.exec, SCHEME, [head]);
  const start = scheme === null ? 0 : scheme[0].length;
  if (head[start] === '/' && head[start + 1] === '/') {
    const path = n.apply(n.indexOf, head, ['/', start + 2]);
    const endOfAuthority = path < 0 ? head.length : path;
    if (endOfAuthority === start + 2) throw UNSUPPORTED;
    const userInfo = n.apply(n.indexOf, head, ['@', start + 2]);
    if (userInfo >= 0 && userInfo < endOfAuthority) return '';
    return path < 0 ? '/' : n.apply(n.slice, head, [path]);
  }
  if (scheme !== null) throw UNSUPPORTED;
  return head[0] === '/' ? head : `/${head}`;
}

/** Classify the input's raw final segment, not a decoded or dot-normalized browser pathname. */
function candidateRoute(n: Natives, head: string): GrammarRoute | undefined {
  for (let index = 0; index < head.length; index += 1) {
    const char = head[index];
    if (char <= ' ' || char === '\x7f' || char === '\\') throw UNSUPPORTED;
  }
  const parsed = new n.URL(head, ROOT);
  if (
    n.apply(n.urlProtocol, parsed, []) !== 'https:' ||
    n.apply(n.urlOrigin, parsed, []) !== ORIGIN ||
    n.apply(n.urlUsername, parsed, []) !== '' ||
    n.apply(n.urlPassword, parsed, []) !== ''
  )
    return undefined;
  const path = rawPath(n, head);
  const lastSlash = n.apply(n.lastIndexOf, path, ['/']);
  if (n.apply(n.slice, path, [lastSlash + 1]) !== 'conversations') return undefined;
  let segments = 0;
  for (let index = 0; index < path.length; index += 1) {
    if (path[index] === '/' && ++segments > PATH_LIMIT) throw 'path-limit';
  }
  if (path === '/backend-api/conversations') return 'ordinary-candidate';
  if (matches(n, GIZMO, path)) return 'gizmo-candidate';
  return 'masked-conversations-candidate';
}

function methodClass(n: Natives, method: unknown): GrammarMethod {
  if (typeof method !== 'string' || method.length > 128 || !matches(n, TOKEN, method))
    return 'unavailable';
  return matches(n, GET, method) ? 'GET' : 'other';
}

function fetchMethod(n: Natives, source: FetchSource, init: unknown): GrammarMethod {
  try {
    if (init != null) {
      if (typeof init !== 'object') return 'unavailable';
      const proto = n.prototype(init);
      if (proto !== null && proto !== n.objectPrototype) return 'unavailable';
      const own = n.own(init, 'method');
      if (own) {
        if (!n.own(own, 'value')) return 'unavailable';
        if (own.value !== undefined) return methodClass(n, own.value);
      } else if (proto !== null && n.own(proto, 'method')) return 'unavailable';
    }
    return source.request ? methodClass(n, n.apply(n.requestMethod, source.request, [])) : 'GET';
  } catch {
    return 'unavailable';
  }
}

function encoded(raw: string): boolean {
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] === '%' || raw[i] === '+') return true;
  }
  return false;
}

function keyIndex(name: string): number {
  for (let index = 0; index < KEYS.length; index += 1) {
    if (KEYS[index] === name) return index;
  }
  return -1;
}

function classBit(n: Natives, value: string): number {
  if (value === 'true' || value === 'false') return 1;
  if (value === '') return 2;
  return matches(n, DECIMAL, value) ? 8 : 4;
}

function grammarRows(counts: number[], classes: number[]): string {
  let rows = '';
  for (let index = 0; index < KEYS.length; index += 1) {
    if (!counts[index]) continue;
    let valueClasses = '';
    for (let type = 0; type < CLASSES.length; type += 1) {
      if (classes[index] & (1 << type)) valueClasses += (valueClasses ? '+' : '') + CLASSES[type];
    }
    rows += `${rows ? ',' : ''}${KEYS[index]}/${counts[index] === 1 ? 'one' : 'multiple'}/${valueClasses}`;
  }
  return rows;
}

/** The unknown value span is skipped, never extracted or classified. */
function queryGrammar(n: Natives, raw: string, start: number): string {
  if (start === raw.length) return '0:0:';
  if (raw.length - start + 1 > URL_LIMIT) throw 'query-limit';
  const counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const classes = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let pairs = 0;
  let unknown = false;
  let ambiguous = false;
  for (let begin = start; begin <= raw.length; ) {
    if (++pairs > PAIR_LIMIT) throw 'query-limit';
    const delimiter = n.apply(n.indexOf, raw, ['&', begin]);
    const end = delimiter < 0 ? raw.length : delimiter;
    let separator = begin;
    while (separator < end && raw[separator] !== '=') separator += 1;
    if (separator === begin) throw 'query-malformed';
    const name = n.apply(n.slice, raw, [begin, separator]);
    ambiguous ||= encoded(name);
    const index = keyIndex(name);
    if (index < 0) {
      unknown = true;
    } else {
      const value = separator === end ? '' : n.apply(n.slice, raw, [separator + 1, end]);
      ambiguous ||= encoded(value);
      counts[index] += 1;
      classes[index] |= classBit(n, value);
    }
    begin = end + 1;
  }
  return `${unknown ? '1' : '0'}:${ambiguous ? '1' : '0'}:${grammarRows(counts, classes)}`;
}

function stoppedCode(error: unknown): ChatGptRequestGrammarPageStop {
  if (
    error === 'url-limit' ||
    error === 'path-limit' ||
    error === 'query-limit' ||
    error === 'query-malformed'
  )
    return error;
  return UNSUPPORTED;
}

function projectFetch(n: Natives, args: Parameters<typeof fetch>): string | undefined {
  try {
    const source = fetchSource(n, args[0]);
    const { raw } = source;
    if (typeof raw !== 'string') return `stopped:${UNSUPPORTED}`;
    if (raw.length > URL_LIMIT) return 'stopped:url-limit';
    if (n.apply(n.indexOf, raw, ['#']) >= 0) return undefined;
    const search = n.apply(n.indexOf, raw, ['?']);
    const head = search < 0 ? raw : n.apply(n.slice, raw, [0, search]);
    const route = candidateRoute(n, head);
    if (!route) return undefined;
    const query = queryGrammar(n, raw, search < 0 ? raw.length : search + 1);
    return `observed:${route}:${fetchMethod(n, source, args[1])}:${query}`;
  } catch (error) {
    return `stopped:${stoppedCode(error)}`;
  }
}

function dataDescriptor(
  value: unknown,
  writable: boolean,
  configurable: boolean,
  enumerable: boolean
): PropertyDescriptor {
  // Inherited descriptor fields could otherwise run late page code.
  return { __proto__: null, value, writable, configurable, enumerable } as PropertyDescriptor;
}

/** Arm only the exact marker, with no async loader or page object handoff. */
export function startChatGptRequestGrammarProbe(
  page: PageWindow,
  href = page.location.href
): Start {
  const nonce = markerNonce(href);
  if (!nonce || page.top !== page) return { kind: 'inert' };
  const prefix = `${WIRE}${nonce}:`;
  let wire = `${prefix}not-armed`;
  const location = page.location;
  const currentRoute = () => {
    try {
      const current = location.href;
      return current === href || current === ROOT;
    } catch {
      return false;
    }
  };
  try {
    const slot = `__liskaChatGptRequestGrammar_${nonce}`;
    const { defineProperty, getOwnPropertyDescriptor } = page.Object;
    if (getOwnPropertyDescriptor(page, slot)) return HOOK_ERROR;
    defineProperty(
      page,
      slot,
      dataDescriptor(() => (currentRoute() ? wire : `${WIRE}route-mismatch`), false, false, false)
    );
    return arm(page, snapshotNatives(page), currentRoute, value => {
      wire = prefix + value;
    });
  } catch {
    return HOOK_ERROR;
  }
}

// eslint-disable-next-line max-lines-per-function -- Wrapper, deadline and exact-property restoration share one state.
function arm(
  page: PageWindow,
  n: Natives,
  currentRoute: () => boolean,
  publish: (value: string) => void
): Start {
  const original = n.own(page, 'fetch');
  if (original && !n.own(original, 'value')) return HOOK_ERROR;
  const captured = original ? original.value : page.fetch;
  if (typeof captured !== 'function') return HOOK_ERROR;
  const saved =
    original &&
    dataDescriptor(captured, !!original.writable, !!original.configurable, !!original.enumerable);
  let timer: number | undefined;
  let settled = false;
  let claimed = false;
  const finish = (value: string): void => {
    if (settled) return;
    settled = true;
    publish(value);
    try {
      const live = n.own(page, 'fetch');
      if (live && n.own(live, 'value') && live.value === wrapper) {
        if (saved) n.define(page, 'fetch', saved);
        else n.delete(page, 'fetch');
      }
    } catch {
      // A page can lock an installed wrapper; after settlement it only forwards.
    }
    try {
      if (timer !== undefined) n.apply(n.clearTimeout, page, [timer]);
    } catch {
      // A non-cleared deadline cannot settle twice.
    }
  };
  const wrapper: typeof fetch = function (this: unknown, ...args) {
    if (settled || claimed) return n.apply(captured, this, args);
    // During reflection an init Proxy may re-enter. It cannot take a second claim.
    claimed = true;
    let terminal: string | undefined;
    try {
      terminal = currentRoute() ? projectFetch(n, args) : 'stopped:navigation-changed';
    } catch {
      terminal = `stopped:${UNSUPPORTED}`;
    }
    if (terminal === undefined) {
      claimed = false;
      return n.apply(captured, this, args);
    }
    let pending: ReturnType<typeof fetch>;
    try {
      pending = n.apply(captured, this, args);
    } catch (error) {
      finish('stopped:fetch-threw');
      throw error;
    }
    finish(terminal);
    return pending;
  };
  try {
    n.define(
      page,
      'fetch',
      dataDescriptor(
        wrapper,
        original?.writable ?? true,
        original?.configurable ?? true,
        original?.enumerable ?? true
      )
    );
    timer = n.apply(n.setTimeout, page, [
      () => finish(currentRoute() ? 'stopped:page-timeout' : 'stopped:navigation-changed'),
      DEADLINE_MS,
    ]);
    publish('ready');
    return { kind: 'ready' };
  } catch {
    finish('not-armed');
    return HOOK_ERROR;
  }
}
