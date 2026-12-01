import type {
  ChatGptScopeSchemaPageStop,
  ChatGptScopeSchemaResult,
} from '../../lib/chatgpt-scope-schema-contract';

type PageWindow = Window & typeof globalThis;
type NativeCallable = CallableFunction;
type Start = { kind: 'inert' | 'ready' } | { kind: 'error'; code: 'hook-state-failed' };
type PageResult =
  | Extract<ChatGptScopeSchemaResult, { status: 'observed' }>
  | (Extract<ChatGptScopeSchemaResult, { status: 'stopped' }> & {
      code: ChatGptScopeSchemaPageStop;
    });

const ORIGIN = 'https://chatgpt.com';
const ROOT = `${ORIGIN}/`;
const PATH = '/backend-api/conversations';
const MARKER = /^https:\/\/chatgpt\.com\/#liska-chatgpt-scope-schema=([a-z0-9-]{16,128})(?![\s\S])/;
const TOKEN = /^[!#$%&'*+.^_`|~0-9a-z-]+(?![\s\S])/;
const GET = /^[gG][eE][tT](?![\s\S])/;
const JSON_ESSENCE =
  /^(?:application\/json|[!#$%&'*+.^_`|~0-9a-z-]+\/[!#$%&'*+.^_`|~0-9a-z-]+\+json)(?![\s\S])/i;
const DEADLINE_MS = 20_000;
const LIMIT_NAMES = 64;
const LIMIT_NAME_LENGTH = 128;
const WIRE_PREFIX = 'liska-chatgpt-scope-schema-wire/1:';
const QUERY = [
  'offset=0',
  'limit=20',
  'order=updated',
  'is_archived=false',
  'is_starred=false',
  'hide_snorlax=false',
  'exclude_conversation_origin=tpp',
  'expand=false',
] as const;
const EVIDENCE = {
  schema: 'liska-chatgpt-scope-schema/1',
  scopeBinding: 'unresolved',
  probeDispatchCount: 0,
} as const;

function snapshotNatives(page: PageWindow) {
  const { Object: O, Reflect: R, String: S, URL: U, Request: Q, Response: Res, Headers: H } = page;
  const own = O.getOwnPropertyDescriptor;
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
    apply: R.apply,
    define: O.defineProperty,
    stringify: page.JSON.stringify,
    delete: R.deleteProperty,
    prototype: O.getPrototypeOf,
    objectPrototype: O.prototype,
    arraySort: page.Array.prototype.sort,
    regexExec: page.RegExp.prototype.exec,
    split: S.prototype.split,
    slice: S.prototype.slice,
    trim: S.prototype.trim,
    indexOf: S.prototype.indexOf,
    charCodeAt: S.prototype.charCodeAt,
    URL: U,
    urlHref: getter(U.prototype, 'href'),
    urlPath: getter(U.prototype, 'pathname'),
    urlOrigin: getter(U.prototype, 'origin'),
    urlSearch: getter(U.prototype, 'search'),
    urlHash: getter(U.prototype, 'hash'),
    urlUser: getter(U.prototype, 'username'),
    urlPassword: getter(U.prototype, 'password'),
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
    fetch: page.fetch,
    setTimeout: page.setTimeout,
    clearTimeout: page.clearTimeout,
  };
}

type Natives = ReturnType<typeof snapshotNatives>;

function exactQuery(n: Natives, search: string): boolean {
  if (search.length > 200 || search[0] !== '?') return false;
  const members = n.apply(n.split, n.apply(n.slice, search, [1]), ['&', QUERY.length + 1]);
  if (members.length !== QUERY.length) return false;
  let seen = 0;
  for (let i = 0; i < members.length; i += 1) {
    let bit = 0;
    for (let j = 0; j < QUERY.length; j += 1) {
      if (members[i] === QUERY[j]) {
        bit = 1 << j;
        break;
      }
    }
    if (bit === 0 || (seen & bit) !== 0) return false;
    seen |= bit;
  }
  return true;
}

function exactUrl(n: Natives, url: URL): boolean {
  return (
    n.apply(n.urlPath, url, []) === PATH &&
    n.apply(n.urlOrigin, url, []) === ORIGIN &&
    n.apply(n.urlUser, url, []) === '' &&
    n.apply(n.urlPassword, url, []) === '' &&
    n.apply(n.urlHash, url, []) === '' &&
    exactQuery(n, n.apply(n.urlSearch, url, []))
  );
}

function fetchInput(
  n: Natives,
  input: RequestInfo | URL
): { url: URL; request?: Request } | undefined {
  try {
    if (typeof input === 'string') return { url: new n.URL(input, ROOT) };
    try {
      return { url: new n.URL(n.apply(n.urlHref, input, [])) };
    } catch {
      return { url: new n.URL(n.apply(n.requestUrl, input, [])), request: input as Request };
    }
  } catch {
    return undefined;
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

function stopped(code: ChatGptScopeSchemaPageStop, httpStatus: number | null = null): PageResult {
  return { ...EVIDENCE, status: 'stopped', code, httpStatus };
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

function observeNames(n: Natives, headers: Headers): PageResult {
  const iterator = n.apply(n.headerNames, headers, []);
  const names: string[] = [];
  for (let count = 0; count <= LIMIT_NAMES; count += 1) {
    const entry = n.apply(n.headerNameNext, iterator, []) as IteratorResult<string>;
    if (n.own(entry, 'done')?.value === true) {
      n.apply(n.arraySort, names, []);
      return {
        ...EVIDENCE,
        status: 'observed',
        httpStatus: 200,
        json: true,
        headerNames: names,
      };
    }
    if (count === LIMIT_NAMES) return stopped('header-schema-limit', 200);
    const name: unknown = n.own(entry, 'value')?.value;
    if (typeof name !== 'string' || name.length === 0) return stopped('header-schema-invalid', 200);
    if (name.length > LIMIT_NAME_LENGTH) return stopped('header-schema-limit', 200);
    if (n.apply(n.regexExec, TOKEN, [name]) === null) return stopped('header-schema-invalid', 200);
    let duplicate = false;
    for (let i = 0; i < names.length; i += 1) if (names[i] === name) duplicate = true;
    if (!duplicate)
      n.define(names, names.length, {
        value: name,
        enumerable: true,
        writable: true,
        configurable: true,
      });
  }
  return stopped('header-schema-limit', 200);
}

function boundedStatus(raw: unknown): number | null {
  return typeof raw === 'number' && raw % 1 === 0 && raw >= 100 && raw <= 599 ? raw : null;
}

function observeResponse(n: Natives, response: Response): PageResult {
  const status = boundedStatus(n.apply(n.responseStatus, response, []));
  if (n.apply(n.responseRedirected, response, [])) return stopped('response-redirected');
  if (status !== null && status >= 300 && status < 400)
    return stopped('response-redirected', status);
  const responseUrl: unknown = n.apply(n.responseUrl, response, []);
  if (
    typeof responseUrl !== 'string' ||
    responseUrl === '' ||
    !exactUrl(n, new n.URL(responseUrl))
  ) {
    return stopped('response-route-mismatch');
  }
  if (status === 401) return stopped('response-unauthorized', status);
  if (status === 403) return stopped('response-forbidden', status);
  if (status === 429) return stopped('response-rate-limited', status);
  if (status !== 200) return stopped('response-http-error', status);
  const headers = n.apply(n.responseHeaders, response, []);
  if (!jsonMediaType(n, headers)) return stopped('response-non-json', 200);
  return observeNames(n, headers);
}

function stoppedWire(
  prefix: string,
  code: ChatGptScopeSchemaPageStop,
  status: number | null
): string {
  // Both fields here are closure-owned primitives constrained by observeResponse.
  return `${prefix},"status":"stopped","code":"${code}","httpStatus":${status}}`;
}

function resultWire(n: Natives, prefix: string, terminal: PageResult): string {
  if (terminal.status === 'stopped') {
    return stoppedWire(prefix, terminal.code, terminal.httpStatus);
  }
  let names = '';
  for (let i = 0; i < terminal.headerNames.length; i += 1) {
    // Never give native stringify an object: it would consult late inherited toJSON hooks.
    const name = n.stringify(terminal.headerNames[i]);
    if (typeof name !== 'string') return stoppedWire(prefix, 'hook-unavailable', null);
    names += i === 0 ? name : `,${name}`;
  }
  return `${prefix},"status":"observed","httpStatus":200,"json":true,"headerNames":[${names}]}`;
}

/** Arm only in the exact disposable root document. The caller preserves the existing MAIN entry. */
export function startChatGptScopeSchemaProbe(page: PageWindow, href = page.location.href): Start {
  const marker = MARKER.exec(href);
  if (!marker || page.top !== page) return { kind: 'inert' };
  const nonce = marker[1];
  const prefix = `${WIRE_PREFIX}result:${nonce}:{"schema":"${EVIDENCE.schema}","scopeBinding":"unresolved","probeDispatchCount":0`;
  const unavailable = stoppedWire(prefix, 'hook-unavailable', null);
  const navigationChanged = stoppedWire(prefix, 'navigation-changed', null);
  let wire = unavailable;
  const currentRoute = () => page.location.href === href || page.location.href === ROOT;
  try {
    // Reserve the immutable reader before any optional response helper can fail. The
    // reader owns only a primitive, including when installation stops early.
    const slot = `__liskaChatGptScopeSchema_${nonce}`;
    if (page.Object.getOwnPropertyDescriptor(page, slot))
      return { kind: 'error', code: 'hook-state-failed' };
    page.Object.defineProperty(page, slot, {
      value: () => (currentRoute() ? wire : navigationChanged),
      configurable: false,
      enumerable: false,
      writable: false,
    });
    const natives = snapshotNatives(page);
    wire = `${WIRE_PREFIX}ready:${nonce}`;
    return armObserver(page, natives, currentRoute, terminal => {
      try {
        wire = resultWire(natives, prefix, terminal);
      } catch {
        wire = unavailable;
      }
    });
  } catch {
    wire = unavailable;
    return { kind: 'error', code: 'hook-state-failed' };
  }
}

// eslint-disable-next-line max-lines-per-function -- One closure owns the result, timer, and exact fetch restoration.
function armObserver(
  page: PageWindow,
  n: Natives,
  currentRoute: () => boolean,
  publish: (terminal: PageResult) => void
): Start {
  const original = n.own(page, 'fetch');
  let timer: number | undefined;
  let settled = false;
  let claimed = false;
  const finish = (terminal: PageResult): void => {
    if (settled) return;
    settled = true;
    publish(terminal);
    try {
      if (timer !== undefined) n.apply(n.clearTimeout, page, [timer]);
      const now = n.own(page, 'fetch');
      if (n.own(now ?? {}, 'value') && now?.value === wrapped) {
        if (original) n.define(page, 'fetch', original);
        else n.delete(page, 'fetch');
      }
    } catch {
      // Evidence remains terminal, even if the page changed its fetch property.
    }
  };
  const wrapped: typeof window.fetch = function (this: unknown, ...args) {
    if (settled || claimed) return n.apply(n.fetch, this, args);
    let candidate = false;
    try {
      if (!currentRoute()) finish(stopped('navigation-changed'));
      else {
        const source = fetchInput(n, args[0]);
        if (
          source &&
          n.apply(n.urlOrigin, source.url, []) === ORIGIN &&
          n.apply(n.urlPath, source.url, []) === PATH
        ) {
          claimed = true;
          candidate = exactUrl(n, source.url) && getMethod(n, source.request, args[1]);
          if (!candidate) finish(stopped('target-mismatch'));
        }
      }
    } catch {
      finish(stopped('target-mismatch'));
    }
    let promise: Promise<Response>;
    try {
      // Forward the one page call unchanged; the observer has no dispatch of its own.
      promise = n.apply(n.fetch, this, args);
    } catch (error) {
      if (candidate) finish(stopped('source-rejected'));
      throw error;
    }
    if (!candidate) return promise;
    try {
      n.apply(n.promiseThen, promise, [
        (response: Response) => {
          if (settled) return;
          try {
            finish(currentRoute() ? observeResponse(n, response) : stopped('navigation-changed'));
          } catch {
            finish(stopped('hook-unavailable'));
          }
        },
        () => finish(stopped('source-rejected')),
      ]);
    } catch {
      finish(stopped('hook-unavailable'));
    }
    return promise;
  };
  try {
    if (
      typeof n.fetch !== 'function' ||
      (original && (!n.own(original, 'value') || original.value !== n.fetch))
    )
      throw new Error('fetch changed');
    n.define(
      page,
      'fetch',
      original
        ? { ...original, value: wrapped }
        : { value: wrapped, writable: true, configurable: true }
    );
    timer = n.apply(n.setTimeout, page, [() => finish(stopped('timed-out')), DEADLINE_MS]);
    return { kind: 'ready' };
  } catch {
    finish(stopped('hook-unavailable'));
    return { kind: 'error', code: 'hook-state-failed' };
  }
}
