import {
  HEADER_NAMES_MARKER,
  HEADER_NAMES_PAGE_MS,
  HEADER_NAMES_WIRE as WIRE,
  HEADER_NAME_LENGTH_LIMIT,
  HEADER_NAME_TOKEN,
  HEADER_NAMES_LIMIT,
  type HeaderNamesPageStop,
} from '../../lib/chatgpt-interactive-header-names-evidence';

import {
  CHATGPT_LIST_ROOT as ROOT,
  classifyListRequest,
  gateListResponse,
  readListInput,
  snapshotListNatives,
} from './chatgpt-list-observation-gates';

type PageWindow = Window & typeof globalThis;
type Start = { kind: 'inert' | 'ready' } | { kind: 'error'; code: 'hook-state-failed' };
const MARKER = ROOT + HEADER_NAMES_MARKER;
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
  const gates = snapshotListNatives(page);
  const { apply } = gates;
  const { Object: O, Reflect: R, Headers: H } = page;
  const clock = page.performance;
  const now = clock.now;
  const keys = H.prototype.keys;
  // Capture the native *name* iterator; do not use entries, values, or forEach.
  const iterator = apply(keys, new H(), []);
  const next: unknown = iterator.next;
  if (typeof next !== 'function') throw new Error('missing native iterator');
  return {
    ...gates,
    define: O.defineProperty,
    delete: R.deleteProperty,
    arraySort: page.Array.prototype.sort,
    headerNames: keys,
    headerNameNext: next,
    promiseThen: page.Promise.prototype.then,
    now: () => apply(now, clock, []),
    setTimeout: page.setTimeout,
    clearTimeout: page.clearTimeout,
  };
}

type Natives = ReturnType<typeof snapshotNatives>;
type Candidate = ReturnType<typeof classifyListRequest>;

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
  const result = gateListResponse(n, response, exactUrl);
  if ('stop' in result) return stopWire(result.stop);
  try {
    return observeNames(n, result.headers);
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
      candidate = classifyListRequest(n, readListInput(n, args[0]), args[1]);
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
