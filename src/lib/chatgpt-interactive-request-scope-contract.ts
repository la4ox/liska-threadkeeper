import {
  REQUEST_SCOPE_SCHEMA,
  isRequestScopeStop,
  type RequestScopeStop,
} from './chatgpt-interactive-request-scope-wire';
import { requestGrammarFields } from './chatgpt-request-grammar-contract';

export const START_REQUEST_SCOPE = 'startChatGptInteractiveRequestScope';
export const READ_REQUEST_SCOPE = 'readChatGptInteractiveRequestScope';

export interface RequestScopeSource {
  readonly tabId: number;
  readonly windowId: number;
}

type ScopeCleanup = 'closed' | 'not-created';
type PublicState =
  | { readonly state: 'idle' }
  | { readonly state: 'error'; readonly code: RequestScopeStop }
  | { readonly state: 'running'; readonly phase: 'preparing' | 'ready' | 'finishing' }
  | { readonly state: 'blocked'; readonly code: 'cleanup-uncertain' }
  | { readonly state: 'final'; readonly status: 'observed'; readonly cleanup: 'closed' }
  | { readonly state: 'final'; readonly status: 'interrupted'; readonly cleanup: ScopeCleanup }
  | {
      readonly state: 'final';
      readonly status: 'stopped';
      readonly code: RequestScopeStop;
      readonly cleanup: ScopeCleanup;
    };

/** No private record, route, identifiers or pseudonym fields in any UI/transport variant. */
export type RequestScopeView = { readonly schema: typeof REQUEST_SCOPE_SCHEMA } & PublicState;

export function requestScopeView(state: PublicState): RequestScopeView {
  return { schema: REQUEST_SCOPE_SCHEMA, ...state };
}

export const REQUEST_SCOPE_SESSION_UNAVAILABLE = requestScopeView({
  state: 'error',
  code: 'session-unavailable',
});

function discriminator(raw: object, name: string): unknown {
  return Object.getOwnPropertyDescriptor(raw, name)?.value;
}

/** Reject extra, inherited, non-enumerable or accessor-backed fields, rather than redacting them. */
function snapshotPublic(raw: object): RequestScopeView | undefined {
  const state = discriminator(raw, 'state');
  const keys = ['schema', 'state'];
  if (state === 'idle') {
    if (requestGrammarFields(raw, keys)[0] === REQUEST_SCOPE_SCHEMA)
      return requestScopeView({ state });
  } else if (state === 'running') {
    const [schema, , phase] = requestGrammarFields(raw, [...keys, 'phase']);
    if (
      schema === REQUEST_SCOPE_SCHEMA &&
      (phase === 'preparing' || phase === 'ready' || phase === 'finishing')
    )
      return requestScopeView({ state, phase });
  } else if (state === 'error' || state === 'blocked') {
    return snapshotPublicIssue(raw, state);
  } else if (state === 'final') return snapshotPublicFinal(raw);
  return undefined;
}

function snapshotPublicIssue(
  raw: object,
  state: 'error' | 'blocked'
): RequestScopeView | undefined {
  const [schema, , code] = requestGrammarFields(raw, ['schema', 'state', 'code']);
  if (schema !== REQUEST_SCOPE_SCHEMA) return undefined;
  if (state === 'error' && isRequestScopeStop(code)) return requestScopeView({ state, code });
  if (state === 'blocked' && code === 'cleanup-uncertain') return requestScopeView({ state, code });
  return undefined;
}

function snapshotPublicFinal(raw: object): RequestScopeView | undefined {
  const stopped = discriminator(raw, 'status') === 'stopped';
  const [schema, , status, cleanup, code] = requestGrammarFields(raw, [
    'schema',
    'state',
    'status',
    'cleanup',
    ...(stopped ? ['code'] : []),
  ]);
  if (schema !== REQUEST_SCOPE_SCHEMA || (cleanup !== 'closed' && cleanup !== 'not-created'))
    return undefined;
  const state = 'final';
  if (status === 'observed' && cleanup === 'closed')
    return requestScopeView({ state, status, cleanup });
  if (status === 'interrupted') return requestScopeView({ state, status, cleanup });
  if (status === 'stopped' && isRequestScopeStop(code))
    return requestScopeView({ state, status, cleanup, code });
  return undefined;
}

export function snapshotRequestScopeView(raw: unknown): RequestScopeView {
  try {
    if (typeof raw === 'object' && raw !== null)
      return snapshotPublic(raw) ?? REQUEST_SCOPE_SESSION_UNAVAILABLE;
  } catch {
    // Never echo through objects or exception text from a failed boundary.
  }
  return REQUEST_SCOPE_SESSION_UNAVAILABLE;
}

export function isScopeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function snapshotStartRequestScope(raw: unknown): RequestScopeSource | undefined {
  try {
    const [action, source] = requestGrammarFields(raw, ['action', 'source']);
    if (action !== START_REQUEST_SCOPE) return undefined;
    const [tabId, windowId] = requestGrammarFields(source, ['tabId', 'windowId']);
    if (isScopeInteger(tabId) && isScopeInteger(windowId)) return { tabId, windowId };
  } catch {
    // Strict popup envelope, not a generic transport message.
  }
  return undefined;
}

export function isReadRequestScope(raw: unknown): boolean {
  try {
    return requestGrammarFields(raw, ['action'])[0] === READ_REQUEST_SCOPE;
  } catch {
    return false;
  }
}
