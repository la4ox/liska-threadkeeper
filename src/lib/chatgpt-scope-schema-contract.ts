/** A candidate transport observation, never an authenticated scope binding. */
export const CHATGPT_SCOPE_SCHEMA = 'liska-chatgpt-scope-schema/1';

export type ChatGptScopeSchemaPageStop =
  | 'target-mismatch'
  | 'source-rejected'
  | 'response-redirected'
  | 'response-route-mismatch'
  | 'response-unauthorized'
  | 'response-forbidden'
  | 'response-rate-limited'
  | 'response-http-error'
  | 'response-non-json'
  | 'header-schema-invalid'
  | 'header-schema-limit'
  | 'hook-unavailable'
  | 'timed-out'
  | 'navigation-changed';

export type ChatGptScopeSchemaStop =
  | ChatGptScopeSchemaPageStop
  | 'invalid-sender'
  | 'invalid-message'
  | 'source-required'
  | 'permission-unavailable'
  | 'operation-in-progress'
  | 'tab-unavailable'
  | 'document-replaced'
  | 'result-invalid'
  | 'cleanup-failed';

interface EvidenceBase {
  readonly schema: typeof CHATGPT_SCOPE_SCHEMA;
  readonly scopeBinding: 'unresolved';
  readonly probeDispatchCount: 0;
}

export type ChatGptScopeSchemaResult = EvidenceBase &
  (
    | {
        readonly status: 'observed';
        readonly httpStatus: 200;
        readonly json: true;
        readonly headerNames: readonly string[];
      }
    | {
        readonly status: 'stopped';
        readonly code: ChatGptScopeSchemaStop;
        readonly httpStatus: number | null;
      }
  );

export function stopChatGptScopeSchema(code: ChatGptScopeSchemaStop): ChatGptScopeSchemaResult {
  return {
    schema: CHATGPT_SCOPE_SCHEMA,
    scopeBinding: 'unresolved',
    probeDispatchCount: 0,
    status: 'stopped',
    code,
    httpStatus: null,
  };
}

type Inspection =
  | { readonly kind: 'missing' | 'ready' | 'invalid' }
  | { readonly kind: 'result'; readonly result: ChatGptScopeSchemaResult };

/** A detached validation/projection using extension-realm primitives only. */
/* eslint-disable complexity, max-lines-per-function -- Keep the enumerated versioned contract together. */
export function inspectChatGptScopeSchema(
  mode: 'page-result' | 'result',
  input: unknown
): Inspection {
  const invalid = { kind: 'invalid' } as const;
  try {
    const own = Object.getOwnPropertyDescriptor;
    const keys = Reflect.ownKeys;
    const data = (object: object, key: PropertyKey): unknown => {
      const descriptor = own(object, key);
      if (!descriptor?.enumerable || !own(descriptor, 'value')) throw invalid;
      return descriptor.value;
    };
    if (typeof input !== 'object' || input === null || Array.isArray(input)) return invalid;
    const schema = data(input, 'schema');
    const scopeBinding = data(input, 'scopeBinding');
    const probeDispatchCount = data(input, 'probeDispatchCount');
    if (schema !== 'liska-chatgpt-scope-schema/1' || scopeBinding !== 'unresolved') return invalid;
    if (probeDispatchCount !== 0) return invalid;
    const base = { schema, scopeBinding, probeDispatchCount } as const;
    const status = data(input, 'status');
    const httpStatus = data(input, 'httpStatus');
    if (status === 'observed') {
      const names = data(input, 'headerNames');
      if (keys(input).length !== 7 || httpStatus !== 200 || data(input, 'json') !== true) {
        return invalid;
      }
      if (!Array.isArray(names)) return invalid;
      const length = own(names, 'length')?.value;
      if (
        !Number.isInteger(length) ||
        length < 0 ||
        length > 64 ||
        keys(names).length !== length + 1
      ) {
        return invalid;
      }
      const headerNames: string[] = [];
      let previous = '';
      for (let index = 0; index < length; index += 1) {
        const name = data(names, index);
        if (
          typeof name !== 'string' ||
          name.length > 128 ||
          name <= previous ||
          !/^[!#$%&'*+.^_`|~0-9a-z-]+(?![\s\S])/.test(name)
        )
          return invalid;
        Object.defineProperty(headerNames, index, {
          value: name,
          enumerable: true,
          writable: true,
          configurable: true,
        });
        previous = name;
      }
      return { kind: 'result', result: { ...base, status, httpStatus, json: true, headerNames } };
    }
    if (status !== 'stopped' || keys(input).length !== 6) return invalid;
    const code = data(input, 'code');
    switch (code) {
      case 'response-unauthorized':
        if (httpStatus !== 401) return invalid;
        break;
      case 'response-forbidden':
        if (httpStatus !== 403) return invalid;
        break;
      case 'response-rate-limited':
        if (httpStatus !== 429) return invalid;
        break;
      case 'response-non-json':
      case 'header-schema-invalid':
      case 'header-schema-limit':
        if (httpStatus !== 200) return invalid;
        break;
      case 'response-http-error':
        if (
          httpStatus !== null &&
          (typeof httpStatus !== 'number' ||
            httpStatus % 1 !== 0 ||
            httpStatus < 100 ||
            httpStatus > 599 ||
            httpStatus === 200 ||
            httpStatus === 401 ||
            httpStatus === 403 ||
            httpStatus === 429 ||
            (httpStatus >= 300 && httpStatus < 400))
        )
          return invalid;
        break;
      case 'response-redirected':
        if (
          httpStatus !== null &&
          (typeof httpStatus !== 'number' ||
            httpStatus % 1 !== 0 ||
            httpStatus < 300 ||
            httpStatus >= 400)
        )
          return invalid;
        break;
      case 'target-mismatch':
      case 'source-rejected':
      case 'response-route-mismatch':
      case 'hook-unavailable':
      case 'timed-out':
      case 'navigation-changed':
        if (httpStatus !== null) return invalid;
        break;
      case 'invalid-sender':
      case 'invalid-message':
      case 'source-required':
      case 'permission-unavailable':
      case 'operation-in-progress':
      case 'tab-unavailable':
      case 'document-replaced':
      case 'result-invalid':
      case 'cleanup-failed':
        if (mode !== 'result' || httpStatus !== null) return invalid;
        break;
      default:
        return invalid;
    }
    return { kind: 'result', result: { ...base, status, code, httpStatus } };
  } catch {
    return invalid;
  }
}
/* eslint-enable complexity, max-lines-per-function */

const WIRE_PREFIX = 'liska-chatgpt-scope-schema-wire/1:';
const MAX_WIRE_CHARS = 9_000;

/** Only the extension parses the capped, nonce-bound wire; no MAIN objects are transferred. */
export function parseChatGptScopeSchemaWire(wire: unknown, nonce: string): Inspection {
  const invalid = { kind: 'invalid' } as const;
  if (typeof wire !== 'string' || wire.length > MAX_WIRE_CHARS) return invalid;
  if (wire === `${WIRE_PREFIX}missing`) return { kind: 'missing' };
  if (wire === `${WIRE_PREFIX}route-mismatch`) {
    return { kind: 'result', result: stopChatGptScopeSchema('navigation-changed') };
  }
  if (wire === `${WIRE_PREFIX}ready:${nonce}`) return { kind: 'ready' };
  const prefix = `${WIRE_PREFIX}result:${nonce}:`;
  if (!wire.startsWith(prefix)) return invalid;
  try {
    return inspectChatGptScopeSchema('page-result', JSON.parse(wire.slice(prefix.length)));
  } catch {
    return invalid;
  }
}

/** Internal click-bound target. It is never part of a public result. */
export interface ChatGptScopeSchemaTarget {
  readonly tabId: number;
  readonly windowId: number;
  readonly url: string;
}

function safeChromeId(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id >= 0;
}

function sourceUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 8_192) return false;
  try {
    const url = new URL(raw);
    return (
      url.protocol === 'https:' &&
      url.origin === 'https://chatgpt.com' &&
      url.username === '' &&
      url.password === '' &&
      url.href === raw
    );
  } catch {
    return false;
  }
}

function targetData(
  tabId: unknown,
  windowId: unknown,
  url: unknown
): ChatGptScopeSchemaTarget | undefined {
  return safeChromeId(tabId) && safeChromeId(windowId) && sourceUrl(url)
    ? Object.freeze({ tabId, windowId, url })
    : undefined;
}

type BrowserTab = Pick<chrome.tabs.Tab, 'id' | 'windowId' | 'active' | 'url' | 'pendingUrl'>;

/** Capture browser-owned top-frame tab metadata at the click and at the final recheck. */
export function selectedChatGptScopeSchemaTarget(
  tabs: BrowserTab[]
): ChatGptScopeSchemaTarget | undefined {
  const tab = tabs[0];
  if (tabs.length !== 1 || tab?.active !== true || (tab.pendingUrl && tab.pendingUrl !== tab.url)) {
    return undefined;
  }
  return targetData(tab.id, tab.windowId, tab.url);
}

function exactPlainData(value: unknown, names: readonly string[]): unknown[] | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return undefined;
  if (Reflect.ownKeys(value).length !== names.length) return undefined;
  const fieldValues: unknown[] = [];
  for (const name of names) {
    const descriptor = Object.getOwnPropertyDescriptor(value, name);
    if (!descriptor?.enumerable || !Object.getOwnPropertyDescriptor(descriptor, 'value')) {
      return undefined;
    }
    fieldValues.push(descriptor.value);
  }
  return fieldValues;
}

/** Exact popup-only envelope, projected into a detached click-bound target. */
export function snapshotChatGptScopeSchemaAction(
  message: unknown
): ChatGptScopeSchemaTarget | undefined {
  try {
    const envelope = exactPlainData(message, ['action', 'target']);
    if (envelope?.[0] !== 'probeChatGptScopeSchema') return undefined;
    const target = exactPlainData(envelope[1], ['tabId', 'windowId', 'url']);
    return target ? targetData(target[0], target[1], target[2]) : undefined;
  } catch {
    return undefined;
  }
}
