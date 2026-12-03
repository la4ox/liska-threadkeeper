import {
  REQUEST_SCOPE_PAGE_MS,
  REQUEST_SCOPE_MARKER,
  REQUEST_SCOPE_WIRE as WIRE,
  type LiveScopeCarrier,
  type RequestScopePageStop,
} from '../../lib/chatgpt-interactive-request-scope-wire';
import {
  projectOfflineRequestScope,
  type ScopeProjectionOps,
} from '../../lib/chatgpt-request-scope-projection';
import { captureRequestScopeHash } from './chatgpt-interactive-request-scope-hash';
import {
  CHATGPT_LIST_ROOT as ROOT,
  classifyListRequest,
  gateListResponse,
  readListInput,
  snapshotListNatives,
} from './chatgpt-list-observation-gates';

type PageWindow = Window & typeof globalThis;
const MARKED =
  /^https:\/\/chatgpt\.com\/#liska-chatgpt-interactive-request-scope-v1=([a-z0-9-]{16,128})\.([1-9][0-9]{0,12})(?![\s\S])/;
const HOOK_ERROR = { kind: 'error' } as const;
const MARKER_PREFIX = ROOT + REQUEST_SCOPE_MARKER;

function markerCandidate(href: string): boolean {
  if (href.length < MARKER_PREFIX.length + 18 || href.length > MARKER_PREFIX.length + 142)
    return false;
  for (let i = 0; i < MARKER_PREFIX.length; i += 1) if (href[i] !== MARKER_PREFIX[i]) return false;
  return true;
}

function snapshotNatives(page: PageWindow) {
  const gates = snapshotListNatives(page);
  const { Object: O, Reflect: R, Date: D } = page;
  const clock = D.now;
  const project: ScopeProjectionOps = {
    own: gates.own,
    keys: R.ownKeys,
    prototype: gates.prototype,
    isArray: page.Array.isArray,
    objectPrototype: gates.objectPrototype,
    arrayPrototype: page.Array.prototype,
    iterator: page.Symbol.iterator,
  };
  return {
    ...gates,
    project,
    define: O.defineProperty,
    delete: R.deleteProperty,
    now: () => gates.apply(clock, D, []),
    setTimeout: page.setTimeout,
    clearTimeout: page.clearTimeout,
    then: page.Promise.prototype.then,
  };
}

type Natives = ReturnType<typeof snapshotNatives>;
type Hash = ReturnType<typeof captureRequestScopeHash>;
type Stop = (code: RequestScopePageStop) => void;

function descriptor(
  value: unknown,
  writable = false,
  configurable = false,
  enumerable = false
): PropertyDescriptor {
  return { __proto__: null, value, writable, configurable, enumerable } as PropertyDescriptor;
}

function classify(n: Natives, args: unknown[]) {
  let input: ReturnType<typeof readListInput>;
  try {
    input = readListInput(n, args[0]);
  } catch {
    // Do not coerce an unrecognized input into a route.
    return undefined;
  }
  return classifyListRequest(n, input, args[1]);
}

function onMarker(href: string, location: Location): boolean {
  try {
    const current = location.href;
    return current === href || current === ROOT;
  } catch {
    return false;
  }
}

/** Only marker-born top-frame MAIN may install this observer. */
export function startChatGptInteractiveRequestScope(page: PageWindow, href = page.location.href) {
  if (!markerCandidate(href) || page.top !== page) return { kind: 'inert' } as const;
  const match = page.Reflect.apply(page.RegExp.prototype.exec, MARKED, [href]);
  if (!match) return { kind: 'inert' } as const;
  const [, nonce, deadline] = match;
  const expires = +deadline;
  const location = page.location;
  const onRoute = () => onMarker(href, location);
  const prefix = WIRE + nonce + ':';
  const slot = '__liskaChatGptInteractiveRequestScope_' + nonce;
  let wire = 'not-armed';
  let check = () => {};
  try {
    const { defineProperty, getOwnPropertyDescriptor } = page.Object;
    if (getOwnPropertyDescriptor(page, slot)) return HOOK_ERROR;
    defineProperty(
      page,
      slot,
      descriptor(() => {
        check();
        return onRoute() ? prefix + wire : WIRE + 'route-mismatch';
      })
    );
    const n = snapshotNatives(page);
    let hash: Hash | undefined;
    try {
      hash = captureRequestScopeHash(page);
    } catch {
      // Report unavailable only if the first candidate needs hashing.
    }
    return arm(
      page,
      n,
      hash,
      expires,
      onRoute,
      next => (wire = next),
      read => (check = read)
    );
  } catch {
    return HOOK_ERROR;
  }
}

// eslint-disable-next-line max-lines-per-function -- One terminal state owns the wrapper and its fixed deadline.
function arm(
  page: PageWindow,
  n: Natives,
  hash: Hash | undefined,
  expires: number,
  onRoute: () => boolean,
  publish: (wire: string) => void,
  installCheck: (check: () => void) => void
) {
  const original = n.own(page, 'fetch');
  if (original && !n.own(original, 'value')) return HOOK_ERROR;
  const fetch = original ? original.value : page.fetch;
  if (typeof fetch !== 'function') return HOOK_ERROR;
  let settled = false;
  let claimed = false;
  let timer: number | undefined;
  const evidence = { hex: '', passed: false };
  function restore() {
    const current = n.own(page, 'fetch');
    if (!n.own(current ?? {}, 'value') || current?.value !== wrapper) return;
    if (original) n.define(page, 'fetch', original);
    else n.delete(page, 'fetch');
  }
  const finish = (wire: string) => {
    if (settled) return;
    settled = true;
    evidence.hex = '';
    publish(wire);
    try {
      restore();
    } catch {
      /* A settled wrapper only forwards. Never overwrite an outer wrapper. */
    }
    try {
      if (timer !== undefined) n.apply(n.clearTimeout, page, [timer]);
    } catch {
      /* A late timer cannot settle again. */
    }
  };
  const stop: Stop = code => finish('stopped:' + code);
  const check = () => {
    if (settled) return false;
    try {
      if (!onRoute()) stop('navigation-changed');
      else if (n.now() >= expires) stop('page-timeout');
    } catch {
      stop('hook-unavailable');
    }
    return !settled;
  };
  // Claim before reflection so an init/header Proxy trap cannot admit a second invocation.
  const select = (args: unknown[]) => {
    if (claimed || !check()) return undefined;
    claimed = true;
    try {
      const candidate = classify(n, args);
      if (!candidate) claimed = false;
      else if ('stop' in candidate) stop(candidate.stop);
      else {
        const projection = projectOfflineRequestScope(n.project, args[1], undefined);
        if (projection.status === 'stopped') stop(projection.code);
        else if (
          hash &&
          (projection.carrier === 'init-record' || projection.carrier === 'init-tuples')
        )
          return { carrier: projection.carrier, value: projection.value, url: candidate.exactUrl };
        else stop('hash-unavailable');
      }
    } catch {
      stop('candidate-mismatch');
    }
    return undefined;
  };
  const wrapper: typeof window.fetch = function (this: unknown, ...args) {
    const selected = select(args);
    if (selected && check()) publish('pending');
    let promise: Promise<Response>;
    try {
      promise = n.apply(fetch, this, args);
    } catch (reason) {
      if (selected && check()) stop('fetch-rejected');
      throw reason;
    }
    if (selected && hash && check()) {
      try {
        const digest = hash.begin(selected.value);
        join(
          n,
          hash,
          promise,
          digest,
          selected.url,
          selected.carrier,
          evidence,
          check,
          finish,
          stop
        );
      } catch {
        stop('hash-unavailable');
      }
    }
    return promise;
  };
  const schedule = () => {
    if (!check()) return;
    const remaining = expires - n.now();
    if (remaining > REQUEST_SCOPE_PAGE_MS) throw 'page deadline outside run';
    timer = n.apply(n.setTimeout, page, [onTimer, remaining]);
  };
  function onTimer() {
    try {
      schedule();
    } catch {
      stop('hook-unavailable');
    }
  }
  try {
    installCheck(check);
    if (!check()) return HOOK_ERROR;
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
    schedule();
    if (!settled) publish('ready');
    return { kind: 'ready' } as const;
  } catch {
    finish('not-armed');
    return HOOK_ERROR;
  }
}

function join(
  n: Natives,
  hash: Hash,
  response: Promise<Response>,
  digest: Promise<ArrayBuffer>,
  url: string,
  carrier: LiveScopeCarrier,
  evidence: { hex: string; passed: boolean },
  check: () => boolean,
  finish: (wire: string) => void,
  stop: Stop
): void {
  const complete = () => {
    if (evidence.passed && evidence.hex && check())
      finish('observed:' + carrier + ':' + evidence.hex);
  };
  const hashFailed = () => {
    if (check()) stop('hash-unavailable');
  };
  const digestResolved = (buffer: ArrayBuffer) => {
    if (!check()) return;
    try {
      const hex = hash.hex(buffer);
      if (!check()) return;
      evidence.hex = hex;
      complete();
    } catch {
      hashFailed();
    }
  };
  const responseResolved = (result: Response) => {
    if (!check()) return;
    try {
      const gate = gateListResponse(n, result, url);
      if ('stop' in gate) stop(gate.stop);
      else {
        evidence.passed = true;
        complete();
      }
    } catch {
      stop('hook-unavailable');
    }
  };
  const fetchRejected = () => {
    if (check()) stop('fetch-rejected');
  };
  if (!attach(n, digest, digestResolved, hashFailed)) hashFailed();
  if (!attach(n, response, responseResolved, fetchRejected)) stop('hook-unavailable');
}

function attach<T>(
  n: Natives,
  promise: Promise<T>,
  fulfilled: (result: T) => void,
  rejected: () => void
): boolean {
  try {
    // No promise replacement or assimilation. Attachment can affect unhandledrejection reporting.
    n.apply(n.then, promise, [fulfilled, rejected]);
    return true;
  } catch {
    return false;
  }
}
