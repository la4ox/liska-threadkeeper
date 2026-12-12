import { runLocalSlotRequest } from '../chatgpt-local-slots/registry';
import { encodeScopeBinding, localScopeBinding } from '../chatgpt-local-scope-bindings/codec';
import { runScopeBindingStore } from '../chatgpt-local-scope-bindings/registry';
import { LIST_LOCAL_SLOTS } from '../lib/chatgpt-local-slot-contract';
import {
  FORGET_SCOPE_BINDING,
  INSPECT_SCOPE_BINDING,
  PREPARE_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  SCOPE_BINDING_HANDLE_MS,
  preparedScopeBinding,
  scopeBindingResult,
  type ScopeBindingCode,
  type ScopeBindingRequest,
  type ScopeBindingResult,
  type ScopeBindingTarget,
} from '../lib/chatgpt-local-scope-binding-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../lib/chatgpt-request-scope-contract';
import {
  RequestScopeSession,
  type LiveObservedScopeReceipt,
} from './chatgpt-interactive-request-scope-session';
import { tryAcquireChatGptLocalMutationFlight } from './chatgpt-local-mutation-flight';
import { DEADLINE, bounded, tryAcquireChatGptGrammarFlight } from './chatgpt-request-grammar-probe';

type Retain = Extract<ScopeBindingRequest, { action: typeof RETAIN_SCOPE_BINDING }>;
interface Prepared {
  readonly handle: string;
  readonly target: ScopeBindingTarget;
  readonly popupDocument: string | undefined;
  readonly observation: LiveObservedScopeReceipt;
  readonly expiresAt: number;
}

const SESSION_READ_MS = 2500;
let prepared: Prepared | undefined;

function randomHandle(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

async function slotIssue(target: ScopeBindingTarget): Promise<ScopeBindingCode | undefined> {
  const inventory = await runLocalSlotRequest({ action: LIST_LOCAL_SLOTS });
  if (inventory.code !== 'listed') return inventory.code;
  if (
    !inventory.slots.some(
      row => row.slotId === target.slotId && row.revision === target.expectedRevision
    )
  )
    return 'slot-changed';
}

function observation(expected?: LiveObservedScopeReceipt) {
  const session = new RequestScopeSession(chrome.storage.session);
  return bounded(session.retainableObservation(expected), SESSION_READ_MS);
}

async function prepare(
  target: ScopeBindingTarget,
  popupDocument: string | undefined
): Promise<ScopeBindingResult> {
  prepared = undefined;
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return scopeBindingResult('operation-in-progress');
  try {
    const issue = await slotIssue(target);
    if (issue) return scopeBindingResult(issue);
    const receipt = await observation();
    if (!receipt) return scopeBindingResult('evidence-unavailable');
    const handle = randomHandle();
    prepared = {
      handle,
      target: { slotId: target.slotId, expectedRevision: target.expectedRevision },
      popupDocument,
      observation: receipt,
      expiresAt: performance.now() + SCOPE_BINDING_HANDLE_MS,
    };
    return preparedScopeBinding(handle);
  } catch (error) {
    return scopeBindingResult(error === DEADLINE ? 'timed-out' : 'evidence-unavailable');
  } finally {
    release();
  }
}

function takeConsent(request: Retain, popupDocument: string | undefined): Prepared | undefined {
  const candidate = prepared;
  if (
    !candidate ||
    candidate.handle !== request.handle ||
    candidate.popupDocument !== popupDocument
  )
    return;
  prepared = undefined; // Single-use even when the exact request cannot commit.
  if (
    candidate.target.slotId === request.slotId &&
    candidate.target.expectedRevision === request.expectedRevision &&
    performance.now() < candidate.expiresAt
  )
    return candidate;
}

async function mutate(
  target: ScopeBindingTarget,
  change: (terminal: () => void) => Promise<ScopeBindingCode>,
  validateObservation?: () => Promise<ScopeBindingCode | undefined>
): Promise<ScopeBindingCode> {
  const release = tryAcquireChatGptLocalMutationFlight();
  if (!release) return 'operation-in-progress';
  let code: ScopeBindingCode | undefined;
  try {
    const observationIssue = await validateObservation?.();
    if (observationIssue) return observationIssue;
    const issue = await slotIssue(target);
    if (issue) return issue;
    code = await change(release);
    return code;
  } finally {
    // Unknown terminal state cannot let a late commit race a subsequent Rename.
    if (code !== 'outcome-unknown') release();
  }
}

async function retain(
  request: Retain,
  popupDocument: string | undefined
): Promise<ScopeBindingCode> {
  const consent = takeConsent(request, popupDocument);
  if (!consent) return 'consent-invalid';
  return retainScopeBindingWithEvidence(
    request,
    () => performance.now() < consent.expiresAt,
    () => observation(consent.observation)
  );
}

/** Callers supply a single authorized generation, not a way to ask for the latest evidence. */
export async function retainScopeBindingWithEvidence(
  target: ScopeBindingTarget,
  consentCurrent: () => boolean,
  takeEvidence: () => Promise<LiveObservedScopeReceipt | undefined>
): Promise<ScopeBindingCode> {
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return 'operation-in-progress';
  try {
    if (!consentCurrent()) return 'consent-invalid';
    let bytes: Uint8Array | undefined;
    return await mutate(
      target,
      terminal =>
        bytes
          ? runScopeBindingStore(
              { kind: 'retain', slotId: target.slotId, bytes, consentCurrent },
              undefined,
              undefined,
              terminal
            )
          : Promise.resolve('evidence-changed'),
      async () => {
        const evidence = await takeEvidence();
        if (!evidence) return 'evidence-changed';
        const scopeKey = CHATGPT_REQUEST_SCOPE_KEY_PREFIX + evidence.outcome.digest;
        bytes = encodeScopeBinding(localScopeBinding(target.slotId, scopeKey));
        if (!bytes) return 'evidence-changed';
      }
    );
  } catch (error) {
    return error === DEADLINE ? 'timed-out' : 'evidence-changed';
  } finally {
    release();
  }
}

export async function forgetScopeBinding(target: ScopeBindingTarget): Promise<ScopeBindingCode> {
  prepared = undefined;
  return mutate(target, terminal =>
    runScopeBindingStore({ kind: 'forget', slotId: target.slotId }, undefined, undefined, terminal)
  );
}

export async function inspectScopeBinding(target: ScopeBindingTarget): Promise<ScopeBindingCode> {
  const issue = await slotIssue(target);
  return issue ?? (await runScopeBindingStore({ kind: 'inspect', slotId: target.slotId }));
}

export async function runScopeBindingRequest(
  request: ScopeBindingRequest,
  popupDocument: string | undefined
): Promise<ScopeBindingResult> {
  switch (request.action) {
    case PREPARE_SCOPE_BINDING:
      return prepare(request, popupDocument);
    case RETAIN_SCOPE_BINDING:
      return scopeBindingResult(await retain(request, popupDocument));
    case FORGET_SCOPE_BINDING:
      return scopeBindingResult(await forgetScopeBinding(request));
    case INSPECT_SCOPE_BINDING: {
      if (prepared?.popupDocument === popupDocument) prepared = undefined;
      return scopeBindingResult(await inspectScopeBinding(request));
    }
  }
}
