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
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return 'operation-in-progress';
  try {
    const scopeKey = CHATGPT_REQUEST_SCOPE_KEY_PREFIX + consent.observation.outcome.digest;
    const bytes = encodeScopeBinding(localScopeBinding(request.slotId, scopeKey));
    if (!bytes) return 'evidence-changed';
    return await mutate(
      request,
      terminal =>
        runScopeBindingStore(
          {
            kind: 'retain',
            slotId: request.slotId,
            bytes,
            consentCurrent: () => performance.now() < consent.expiresAt,
          },
          undefined,
          undefined,
          terminal
        ),
      async () => {
        if ((await observation(consent.observation)) !== consent.observation)
          return 'evidence-changed';
      }
    );
  } catch (error) {
    return error === DEADLINE ? 'timed-out' : 'evidence-changed';
  } finally {
    release();
  }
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
      prepared = undefined;
      return scopeBindingResult(
        await mutate(request, terminal =>
          runScopeBindingStore(
            { kind: 'forget', slotId: request.slotId },
            undefined,
            undefined,
            terminal
          )
        )
      );
    case INSPECT_SCOPE_BINDING: {
      if (prepared?.popupDocument === popupDocument) prepared = undefined;
      const issue = await slotIssue(request);
      return scopeBindingResult(
        issue ?? (await runScopeBindingStore({ kind: 'inspect', slotId: request.slotId }))
      );
    }
  }
}
