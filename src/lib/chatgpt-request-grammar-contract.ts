import {
  selectedChatGptScopeSchemaTarget,
  type ChatGptScopeSchemaTarget,
} from './chatgpt-scope-schema-contract';

export const CHATGPT_REQUEST_GRAMMAR = 'liska-chatgpt-request-grammar/1';
export const CHATGPT_REQUEST_GRAMMAR_WIRE = 'liska-chatgpt-request-grammar-wire/1:';
export const CHATGPT_GRAMMAR_ROOT = 'https://chatgpt.com/';
export const CHATGPT_GRAMMAR_MARKER = '#liska-chatgpt-request-grammar=';
export const CHATGPT_GRAMMAR_WORKER_MS = 25_000;
export const GRAMMAR_NONCE = /^[a-z0-9-]{16,128}(?![\s\S])/;
export const GRAMMAR_DOCUMENT = /^[A-Za-z0-9_-]{8,128}(?![\s\S])/;
export const CHATGPT_REQUEST_GRAMMAR_KEYS = [
  'conversation_origin',
  'exclude_conversation_origin',
  'expand',
  'hide_snorlax',
  'is_archived',
  'is_starred',
  'limit',
  'offset',
  'order',
  'owned_only',
] as const;
export const CHATGPT_REQUEST_GRAMMAR_CLASSES = [
  'boolean-token',
  'empty',
  'other',
  'unsigned-decimal',
] as const;
export const CHATGPT_REQUEST_GRAMMAR_PAIR_LIMIT = 16;
const WIRE_LIMIT = 2_048;

const ROUTES = ['ordinary-candidate', 'gizmo-candidate', 'masked-conversations-candidate'] as const;
const METHODS = ['GET', 'other', 'unavailable'] as const;
const OCCURRENCES = ['one', 'multiple'] as const;
const CLEANUP = ['not-created', 'closed', 'failed', 'late-pending'] as const;
const PAGE_STOPS = [
  'input-unsupported',
  'url-limit',
  'path-limit',
  'query-limit',
  'query-malformed',
  'fetch-threw',
  'page-timeout',
  'navigation-changed',
] as const;
const WORKER_STOPS = [
  'invalid-sender',
  'invalid-message',
  'source-required',
  'permission-unavailable',
  'operation-in-progress',
  'tab-unavailable',
  'worker-timeout',
  'birth-unavailable',
  'reader-missing',
  'hook-unavailable',
  'document-replaced',
  'result-invalid',
  'cleanup-failed',
] as const;

export type ChatGptRequestGrammarTarget = ChatGptScopeSchemaTarget;
export const selectedChatGptRequestGrammarTarget = selectedChatGptScopeSchemaTarget;
export type ChatGptRequestGrammarPageStop = (typeof PAGE_STOPS)[number];
export type ChatGptRequestGrammarStop =
  | ChatGptRequestGrammarPageStop
  | (typeof WORKER_STOPS)[number];
export type GrammarRoute = (typeof ROUTES)[number];
export type GrammarMethod = (typeof METHODS)[number];
export type GrammarCleanup = (typeof CLEANUP)[number];
type QueryName = (typeof CHATGPT_REQUEST_GRAMMAR_KEYS)[number];
type ValueClass = (typeof CHATGPT_REQUEST_GRAMMAR_CLASSES)[number];

interface KnownQueryShape {
  readonly name: QueryName;
  readonly occurrences: (typeof OCCURRENCES)[number];
  readonly valueClasses: readonly ValueClass[];
}

export interface ChatGptRequestCandidateShape {
  readonly route: GrammarRoute;
  readonly method: GrammarMethod;
  readonly knownQuery: readonly KnownQueryShape[];
  readonly unknownNamePresent: boolean;
  readonly duplicateKnownName: boolean;
  readonly ambiguousRawEncoding: boolean;
}

export interface GrammarMilestones {
  readonly birthVerified: boolean;
  readonly mainReaderReached: boolean;
  readonly observerReady: boolean;
}

interface EvidenceBase extends GrammarMilestones {
  readonly schema: typeof CHATGPT_REQUEST_GRAMMAR;
  readonly scopeBinding: 'unresolved';
  readonly probeDispatchCount: 0;
  readonly transport: 'fetch';
  readonly cleanup: GrammarCleanup;
}

type Terminal =
  | { readonly status: 'observed'; readonly candidate: ChatGptRequestCandidateShape }
  | { readonly status: 'stopped'; readonly code: ChatGptRequestGrammarStop };

export type ChatGptRequestGrammarResult = EvidenceBase & Terminal;

const INITIAL: GrammarMilestones = {
  birthVerified: false,
  mainReaderReached: false,
  observerReady: false,
};

export function chatGptRequestGrammarReceipt(
  terminal: Terminal,
  milestones: GrammarMilestones,
  cleanup: GrammarCleanup
): ChatGptRequestGrammarResult {
  return {
    schema: CHATGPT_REQUEST_GRAMMAR,
    scopeBinding: 'unresolved',
    probeDispatchCount: 0,
    transport: 'fetch',
    birthVerified: milestones.birthVerified,
    mainReaderReached: milestones.mainReaderReached,
    observerReady: milestones.observerReady,
    cleanup,
    ...terminal,
  };
}

export function stopChatGptRequestGrammar(
  code: ChatGptRequestGrammarStop
): ChatGptRequestGrammarResult {
  return chatGptRequestGrammarReceipt({ status: 'stopped', code }, INITIAL, 'not-created');
}

function member<T extends string>(choices: readonly T[], value: unknown): value is T {
  return choices.some(choice => choice === value);
}

const INVALID = 'invalid request grammar data';

function ownData(value: object, key: PropertyKey): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (!descriptor?.enumerable || !Object.getOwnPropertyDescriptor(descriptor, 'value'))
    throw INVALID;
  return descriptor.value;
}

export function requestGrammarFields(value: unknown, names: readonly string[]): unknown[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw INVALID;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype) throw INVALID;
  if (Reflect.ownKeys(value).length !== names.length) throw INVALID;
  return names.map(key => ownData(value, key));
}

function array<T>(value: unknown, max: number, item: (data: unknown) => T): T[] {
  if (!Array.isArray(value)) throw INVALID;
  const length: unknown = Object.getOwnPropertyDescriptor(value, 'length')?.value;
  if (
    typeof length !== 'number' ||
    !Number.isInteger(length) ||
    length < 0 ||
    length > max ||
    Reflect.ownKeys(value).length !== length + 1
  )
    throw INVALID;
  const output: T[] = [];
  for (let index = 0; index < length; index += 1) output.push(item(ownData(value, index)));
  return output;
}

function knownShape(name: unknown, occurrences: unknown, valueClasses: unknown): KnownQueryShape {
  if (!member(CHATGPT_REQUEST_GRAMMAR_KEYS, name) || !member(OCCURRENCES, occurrences))
    throw INVALID;
  const classes = array(valueClasses, CHATGPT_REQUEST_GRAMMAR_CLASSES.length, value => {
    if (!member(CHATGPT_REQUEST_GRAMMAR_CLASSES, value)) throw INVALID;
    return value;
  });
  if (
    classes.length === 0 ||
    (occurrences === 'one' && classes.length !== 1) ||
    classes.some((value, index) => index > 0 && classes[index - 1] >= value)
  )
    throw INVALID;
  return { name, occurrences, valueClasses: classes };
}

function candidateShape(
  route: unknown,
  method: unknown,
  knownQuery: readonly KnownQueryShape[],
  unknownNamePresent: unknown,
  ambiguousRawEncoding: unknown
): ChatGptRequestCandidateShape {
  if (
    !member(ROUTES, route) ||
    !member(METHODS, method) ||
    typeof unknownNamePresent !== 'boolean' ||
    typeof ambiguousRawEncoding !== 'boolean'
  )
    throw INVALID;
  let previous = '';
  let minimumPairs = Number(unknownNamePresent);
  let duplicateKnownName = false;
  for (const row of knownQuery) {
    if (row.name <= previous) throw INVALID;
    previous = row.name;
    minimumPairs += Math.max(row.occurrences === 'multiple' ? 2 : 1, row.valueClasses.length);
    duplicateKnownName ||= row.occurrences === 'multiple';
  }
  if (minimumPairs > CHATGPT_REQUEST_GRAMMAR_PAIR_LIMIT) throw INVALID;
  return {
    route,
    method,
    knownQuery,
    unknownNamePresent,
    duplicateKnownName,
    ambiguousRawEncoding,
  };
}

function detachCandidate(value: unknown): ChatGptRequestCandidateShape {
  const [route, method, known, unknownName, duplicate, ambiguity] = requestGrammarFields(value, [
    'route',
    'method',
    'knownQuery',
    'unknownNamePresent',
    'duplicateKnownName',
    'ambiguousRawEncoding',
  ]);
  const knownQuery = array(known, CHATGPT_REQUEST_GRAMMAR_KEYS.length, row => {
    const [name, occurrences, classes] = requestGrammarFields(row, [
      'name',
      'occurrences',
      'valueClasses',
    ]);
    return knownShape(name, occurrences, classes);
  });
  const candidate = candidateShape(route, method, knownQuery, unknownName, ambiguity);
  if (duplicate !== candidate.duplicateKnownName) throw INVALID;
  return candidate;
}

type WireInspection =
  | { readonly kind: 'invalid' | 'missing' | 'route-mismatch' | 'not-armed' | 'ready' }
  | { readonly kind: 'terminal'; readonly terminal: Terminal };

function parseObserved(fields: string[]): Terminal {
  const [route, method, unknown, ambiguity, query] = fields;
  if (
    fields.length !== 5 ||
    (unknown !== '0' && unknown !== '1') ||
    (ambiguity !== '0' && ambiguity !== '1')
  )
    throw INVALID;
  const rows = query === '' ? [] : query.split(',');
  if (rows.length > CHATGPT_REQUEST_GRAMMAR_KEYS.length) throw INVALID;
  const knownQuery = rows.map(row => {
    const parts = row.split('/');
    if (parts.length !== 3) throw INVALID;
    return knownShape(parts[0], parts[1], parts[2].split('+'));
  });
  return {
    status: 'observed',
    candidate: candidateShape(route, method, knownQuery, unknown === '1', ambiguity === '1'),
  };
}

/** Only a capped primitive crosses from MAIN. The page cannot supply worker milestones. */
export function parseChatGptRequestGrammarWire(raw: unknown, nonce: string): WireInspection {
  if (typeof raw !== 'string' || raw.length > WIRE_LIMIT) return { kind: 'invalid' };
  if (raw === `${CHATGPT_REQUEST_GRAMMAR_WIRE}missing`) return { kind: 'missing' };
  if (raw === `${CHATGPT_REQUEST_GRAMMAR_WIRE}route-mismatch`) return { kind: 'route-mismatch' };
  const prefix = `${CHATGPT_REQUEST_GRAMMAR_WIRE}${nonce}:`;
  if (!raw.startsWith(prefix)) return { kind: 'invalid' };
  const [tag, ...payload] = raw.slice(prefix.length).split(':');
  if ((tag === 'ready' || tag === 'not-armed') && !payload.length) return { kind: tag };
  if (tag === 'stopped' && payload.length === 1 && member(PAGE_STOPS, payload[0]))
    return { kind: 'terminal', terminal: { status: 'stopped', code: payload[0] } };
  if (tag === 'observed') {
    try {
      return { kind: 'terminal', terminal: parseObserved(payload) };
    } catch {
      return { kind: 'invalid' };
    }
  }
  return { kind: 'invalid' };
}

function validateMilestones(
  birthVerified: unknown,
  mainReaderReached: unknown,
  observerReady: unknown,
  cleanup: unknown
): GrammarMilestones {
  if (
    typeof birthVerified !== 'boolean' ||
    typeof mainReaderReached !== 'boolean' ||
    typeof observerReady !== 'boolean' ||
    (observerReady && !mainReaderReached) ||
    (mainReaderReached && !birthVerified) ||
    ((cleanup === 'not-created' || cleanup === 'late-pending') && birthVerified)
  )
    throw INVALID;
  return { birthVerified, mainReaderReached, observerReady };
}

function validateStoppedCleanup(code: ChatGptRequestGrammarStop, cleanup: GrammarCleanup): void {
  if (cleanup === 'failed' && code !== 'cleanup-failed' && code !== 'tab-unavailable')
    throw INVALID;
  if (cleanup === 'late-pending' && code !== 'worker-timeout') throw INVALID;
  switch (code) {
    case 'cleanup-failed':
      if (cleanup !== 'failed') throw INVALID;
      break;
    case 'invalid-message':
    case 'invalid-sender':
    case 'operation-in-progress':
    case 'permission-unavailable':
    case 'source-required':
      if (cleanup !== 'not-created') throw INVALID;
      break;
  }
}

function validateStop(
  code: unknown,
  stage: GrammarMilestones,
  cleanup: GrammarCleanup
): ChatGptRequestGrammarStop {
  const pageStop = member(PAGE_STOPS, code);
  if (!pageStop && !member(WORKER_STOPS, code)) throw INVALID;
  validateStoppedCleanup(code, cleanup);
  if (pageStop && code !== 'navigation-changed' && !stage.observerReady) throw INVALID;
  switch (code) {
    case 'reader-missing':
    case 'hook-unavailable':
      if (!stage.mainReaderReached || stage.observerReady) throw INVALID;
      break;
    case 'birth-unavailable':
      if (stage.birthVerified || cleanup !== 'closed') throw INVALID;
      break;
    case 'document-replaced':
      if (!stage.birthVerified) throw INVALID;
      break;
  }
  return code;
}

function validEvidenceIdentity(
  schema: unknown,
  binding: unknown,
  count: unknown,
  transport: unknown
): boolean {
  return (
    schema === CHATGPT_REQUEST_GRAMMAR &&
    binding === 'unresolved' &&
    count === 0 &&
    transport === 'fetch'
  );
}

/** Verify and detach the closed, ephemeral worker receipt before rendering. */
export function snapshotChatGptRequestGrammarResult(
  raw: unknown
): ChatGptRequestGrammarResult | undefined {
  try {
    if (typeof raw !== 'object' || raw === null) return undefined;
    const status = ownData(raw, 'status');
    if (status !== 'observed' && status !== 'stopped') return undefined;
    const [schema, binding, count, transport, birth, main, ready, cleanup, actualStatus, payload] =
      requestGrammarFields(raw, [
        'schema',
        'scopeBinding',
        'probeDispatchCount',
        'transport',
        'birthVerified',
        'mainReaderReached',
        'observerReady',
        'cleanup',
        'status',
        status === 'observed' ? 'candidate' : 'code',
      ]);
    if (
      !validEvidenceIdentity(schema, binding, count, transport) ||
      actualStatus !== status ||
      !member(CLEANUP, cleanup)
    )
      return undefined;
    const milestones = validateMilestones(birth, main, ready, cleanup);
    if (status === 'observed')
      return ready === true && cleanup === 'closed'
        ? chatGptRequestGrammarReceipt(
            { status, candidate: detachCandidate(payload) },
            milestones,
            cleanup
          )
        : undefined;
    return chatGptRequestGrammarReceipt(
      { status, code: validateStop(payload, milestones, cleanup) },
      milestones,
      cleanup
    );
  } catch {
    return undefined;
  }
}

/** Accept the action's exact original own-data envelope, before generic route detachment. */
export function snapshotChatGptRequestGrammarAction(
  raw: unknown,
  expectedAction:
    | 'probeChatGptRequestGrammar'
    | 'startChatGptInteractiveGrammar' = 'probeChatGptRequestGrammar'
): ChatGptRequestGrammarTarget | undefined {
  try {
    const [action, target] = requestGrammarFields(raw, ['action', 'target']);
    if (action !== expectedAction) return undefined;
    const [id, windowId, url] = requestGrammarFields(target, ['tabId', 'windowId', 'url']);
    if (typeof id !== 'number' || typeof windowId !== 'number' || typeof url !== 'string')
      return undefined;
    return selectedChatGptRequestGrammarTarget([{ id, windowId, url, active: true }]);
  } catch {
    return undefined;
  }
}
