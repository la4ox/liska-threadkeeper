import {
  advanceAttempt,
  inFlight,
  inspectAttempt,
  inspectManualState,
  inspectTouched,
  reserveAttempt,
} from '../claude-manual-attempt/storage';
import { intentFor, validPrepared, type Attempt } from '../claude-manual-attempt/codec';
import { hashText, readManualSource } from '../claude-manual-attempt/source';
import { collectorFields } from '../lib/account-slot-read-contract';
import {
  manualReceipt,
  readManualRequest,
  type ManualRequest,
} from '../lib/claude-manual-contract';
import { MissingStorageReceipt } from '../claude-manual-attempt/database';
import type { ManualContentMessage, ManualWriter } from '../lib/claude-manual-private';
import type { ExtensionSettings } from '../lib/types';
import { validateObsidianUrl, validateVaultPath } from '../lib/validation';
import { CollectorSession, type CollectorBrowser } from './claude-account-collector-lifecycle';
import {
  workerManualAuthority,
  type ManualAuthority,
  type ManualLease,
} from './claude-manual-transport';

export interface ManualServices {
  factory: IDBFactory;
  browser: CollectorBrowser;
  operations: Set<number>;
  permitted: () => Promise<boolean>;
  hosts: (destination?: string) => Promise<boolean>;
  settings: () => Promise<ExtensionSettings>;
  write: ManualWriter;
  send: (tabId: number, documentId: string, message: ManualContentMessage) => Promise<unknown>;
  transport?: ManualAuthority;
  popupActive: () => Promise<boolean>;
}
const active = new Set<string>();
function receipt(a: Attempt) {
  const state = inFlight(a.phase) ? (active.has(a.attemptId) ? 'in-flight' : 'unknown') : a.phase;
  return manualReceipt(state, 1, a.readbacks.length);
}
async function destination(snapshot: ExtensionSettings) {
  if (!snapshot.outputOptions.obsidian || !snapshot.obsidianApiKey)
    throw Error('destination-unavailable');
  const settings = Object.freeze({
    ...snapshot,
    obsidianUrl: validateObsidianUrl(snapshot.obsidianUrl),
    vaultPath: validateVaultPath(snapshot.vaultPath),
    outputOptions: Object.freeze({ ...snapshot.outputOptions }),
  });
  const plan = await hashText(
    JSON.stringify(['obsidian-readback/1', settings.obsidianUrl, settings.vaultPath])
  );
  return { settings, plan };
}

// Historical readbacks and charges survive a change of destination. They
// cannot confirm the new plan or make its Start button resumable.
async function storedReceipt(a: Attempt, deps: ManualServices) {
  if (a.phase !== 'reserved' && a.phase !== 'confirmed' && a.phase !== 'confirmed-empty')
    return receipt(a);
  try {
    const { plan } = await destination(await deps.settings());
    if (a.destinationPlanDigest === plan) return receipt(a);
  } catch {
    // Missing current settings do not erase the existing operation.
  }
  return manualReceipt('destination-unverified', 1, a.readbacks.length);
}
type Session = InstanceType<typeof CollectorSession>;
async function verify(session: Session, deps: ManualServices, settings?: ExtensionSettings) {
  if (!(await session.wait(deps.permitted))) throw Error('permission-unavailable');
  if (!(await session.wait(() => deps.hosts(settings?.obsidianUrl))))
    throw Error('host-unavailable');
  const tabs = await session.wait(() =>
    deps.browser.tabs.query({ active: true, currentWindow: true })
  );
  if (
    tabs.length !== 1 ||
    tabs[0].active !== true ||
    tabs[0].id !== session.source.tabId ||
    tabs[0].windowId !== session.source.windowId ||
    tabs[0].url !== session.source.url
  )
    throw Error('inactive-source');
  await session.verify();
}
async function change(
  deps: ManualServices,
  a: Attempt,
  event: Parameters<typeof advanceAttempt>[2],
  signal?: AbortSignal
) {
  const next = await advanceAttempt(deps.factory, a, event, signal);
  if (!next) throw Error('stale-attempt');
  return next;
}
async function beforeReserve(session: Session, deps: ManualServices, settings: ExtensionSettings) {
  await verify(session, deps, settings);
  const visible = await session.pinned(visibleDocument, [session.source.url]);
  if (visible !== true) throw Error('document-hidden');
  if (!(await session.wait(deps.popupActive))) throw Error('popup-gone');
}
/** Serialized into the already pinned isolated document. No provider/body read. */
function visibleDocument(url: string) {
  return (
    window === window.top && window.location.href === url && document.visibilityState === 'visible'
  );
}
async function arm(
  session: Session,
  deps: ManualServices,
  settings: ExtensionSettings,
  generation: string,
  id: string
) {
  const finish = (deps.transport ?? workerManualAuthority).arm(
    generation,
    session.source,
    session.documentId!,
    () => beforeReserve(session, deps, settings),
    session.controller.signal
  );
  let accepted: boolean, compatible: boolean;
  try {
    const reply = await session.wait(() =>
      deps.send(session.source.tabId, session.documentId!, {
        action: 'claudeManualArm',
        generation,
        conversationId: id,
      })
    );
    accepted = collectorFields(reply, ['armed'])?.armed === true;
  } finally {
    compatible = finish();
  }
  if (!compatible || !accepted) throw Error('manual-content-unavailable');
}
type AttemptBox = { a: Attempt; lease?: ManualLease };
async function writePrepared(
  box: AttemptBox,
  deps: ManualServices,
  session: Session,
  settings: ExtensionSettings
) {
  const prepared = box.a.prepared!;
  for (const descriptor of prepared.artifacts) {
    // One snapshot, fixed two/three-artifact prefix. No target loop and no retry.
    await verify(session, deps, settings);
    box.lease!.take(descriptor);
    const raw = await session.wait(() =>
      deps.send(session.source.tabId, session.documentId!, {
        action: 'claudeManualTake',
        captureId: box.a.captureId,
        kind: descriptor.kind,
      })
    );
    const artifact = collectorFields(raw, ['artifact'])?.artifact;
    if (!artifact || !box.lease!.endTake(descriptor, artifact)) throw Error('handoff-lost');
    box.a = await change(deps, box.a, { kind: 'begin-write' }, session.controller.signal);
    const b = box.a.binding;
    const current = await session.wait(() =>
      readManualSource(deps.factory, b.slotId, b.conversationId)
    );
    if (JSON.stringify(b) !== JSON.stringify(current.binding)) throw Error('source-changed');
    await verify(session, deps, settings);
    const outcome = await session.wait(() =>
      deps.write(settings, intentFor(box.a), prepared, descriptor, artifact)
    );
    box.a = await change(deps, box.a, {
      kind:
        outcome === 'verified' ? 'verified' : outcome === 'not-dispatched' ? 'partial' : 'unknown',
    });
    if (box.a.phase !== 'prepared') return;
  }
}
async function dispatch(
  box: AttemptBox,
  deps: ManualServices,
  session: Session,
  settings: ExtensionSettings,
  generation: string
) {
  const { binding, captureId } = box.a;
  await verify(session, deps, settings);
  // A committed charge/issued phase precedes delivery. Loss at either side can never reopen it.
  box.a = await change(deps, box.a, { kind: 'issue' }, session.controller.signal);
  active.add(box.a.attemptId);
  await verify(session, deps, settings);
  const { operationId, attemptId } = box.a;
  box.lease = (deps.transport ?? workerManualAuthority).open(
    { operationId, attemptId, captureId, generation },
    session.source,
    session.documentId!,
    () => verify(session, deps, settings),
    session.controller.signal
  );
  const reply = await session.wait(() =>
    deps.send(session.source.tabId, session.documentId!, {
      action: 'claudeManualPrepare',
      intent: intentFor(box.a),
      scopeKey: binding.scopeKey,
      generation,
    })
  );
  if (!box.lease.endDetail()) throw Error('missing-detail-grant');
  if (collectorFields(reply, ['status'])?.status === 'scope-stopped') {
    box.a = await change(deps, box.a, { kind: 'scope-stopped' });
    return;
  }
  if (
    !validPrepared(reply, captureId) ||
    reply.legacyRoutingDigest !== (await hashText(binding.conversationId))
  )
    throw Error('prepare-unconfirmed');
  box.a = await change(
    deps,
    box.a,
    { kind: 'prepared', snapshot: reply },
    session.controller.signal
  );
  await writePrepared(box, deps, session, settings);
}

type Source = Awaited<ReturnType<typeof readManualSource>>;
function driftedTerminal(prior: Attempt, source: Source) {
  return (
    prior.binding.conversationId === source.identity.conversationId &&
    JSON.stringify(prior.binding) !== JSON.stringify(source.binding) &&
    !inFlight(prior.phase) &&
    prior.phase !== 'unknown'
  );
}
function orphaned(prior: Attempt, source: Source) {
  return (
    prior.binding.conversationId === source.identity.conversationId &&
    inFlight(prior.phase) &&
    !active.has(prior.attemptId)
  );
}
async function localCommand(
  request: ManualRequest,
  source: Source,
  prior: Attempt | null,
  deps: ManualServices
) {
  if (!prior) {
    if (!source.binding || request.command === 'recover')
      return manualReceipt(source.stopped ? 'stopped' : 'none');
    if (request.command === 'inspect') return manualReceipt('eligible');
    return;
  }
  if (prior.binding.conversationId !== source.identity.conversationId)
    return manualReceipt('stopped', 1, prior.readbacks.length);
  if (driftedTerminal(prior, source)) return manualReceipt('unknown', 1, prior.readbacks.length);
  if (request.command === 'recover' && orphaned(prior, source))
    return receipt(await change(deps, prior, { kind: 'unknown' }));
  if (request.command === 'start' && prior.phase === 'reserved' && source.binding) return;
  return storedReceipt(prior, deps);
}
async function fence(
  error: unknown,
  box: AttemptBox | undefined,
  deps: ManualServices,
  observedCharge: 0 | 1
) {
  // A missing commit reply is not proof of a charge or of no charge.
  if (error instanceof MissingStorageReceipt)
    return manualReceipt('unknown', box?.a.charge ?? observedCharge, box?.a.readbacks.length ?? 0);
  if (box && inFlight(box.a.phase)) {
    try {
      box.a = await change(deps, box.a, { kind: 'unknown' });
    } catch {
      return manualReceipt('unknown', 1, box.a.readbacks.length);
    }
  }
  if (box?.a.phase === 'reserved') {
    try {
      const actual = await inspectAttempt(deps.factory, box.a.binding);
      return actual ? storedReceipt(actual, deps) : manualReceipt('unknown', 1);
    } catch {
      return manualReceipt('unknown', 1);
    }
  }
  return box ? receipt(box.a) : manualReceipt('stopped', observedCharge);
}
async function closeRun(
  session: Session | undefined,
  box: AttemptBox | undefined,
  deps: ManualServices,
  generation?: string
) {
  if (!session) return;
  // close() waits for underlying sends and writes, including those whose callers were cancelled.
  await session.close(async () => {
    const a = box?.a;
    try {
      if (box?.lease) await (deps.transport ?? workerManualAuthority).close(box.lease);
      try {
        if (session.documentId && a && box?.lease)
          await deps.send(session.source.tabId, session.documentId, {
            action: 'claudeManualRelease',
            captureId: a.captureId,
          });
      } finally {
        if (session.documentId && generation)
          await deps.send(session.source.tabId, session.documentId, {
            action: 'claudeManualDisarm',
            generation,
          });
      }
    } finally {
      if (a && a.phase !== 'reserved') active.delete(a.attemptId);
    }
  });
}
async function preflight(deps: ManualServices, request: ManualRequest, id: string) {
  let source: Source;
  try {
    source = await readManualSource(deps.factory, request.slotId, id);
  } catch {
    try {
      const known = await inspectTouched(deps.factory, request.slotId, id);
      return {
        local: known ? manualReceipt('unknown', 1, known.artifacts) : manualReceipt('stopped'),
      };
    } catch {
      return { local: manualReceipt('unknown', 0) };
    }
  }
  let uncertain = manualReceipt('unknown');
  try {
    const { prior, occupied } = await inspectManualState(deps.factory, source.identity);
    // A failed Recover CAS cannot erase the facts from its completed readonly transaction.
    if (prior) uncertain = manualReceipt('unknown', prior.charge, prior.readbacks.length);
    const local = occupied
      ? manualReceipt('stopped')
      : await localCommand(request, source, prior, deps);
    return local ? { local } : { source, prior };
  } catch {
    return { local: uncertain };
  }
}
function manualSession(request: ManualRequest, deps: ManualServices) {
  return new CollectorSession(
    deps.browser,
    deps.operations,
    Date.now() + 90_000,
    Date.now,
    crypto.randomUUID(),
    request.source
  );
}
/** A single explicit click. The popup never receives internal IDs, target evidence or source material. */
export async function runManualBaseline(raw: ManualRequest, deps: ManualServices) {
  const request = readManualRequest(raw);
  if (!request) return manualReceipt('stopped');
  const id = request.source.url.slice(-36);
  let box: AttemptBox | undefined, session: Session | undefined, generation: string | undefined;
  let observedCharge: 0 | 1 = 0;
  try {
    const { source, prior, local } = await preflight(deps, request, id);
    if (local) return local;
    // Only a count, not an owned reservation or a cleanup capability.
    observedCharge = prior?.charge ?? 0;
    session = manualSession(request, deps);
    await session.select();
    await verify(session, deps);
    const { settings, plan } = await destination(await session.wait(deps.settings));
    if (prior && prior.destinationPlanDigest !== plan)
      return manualReceipt('destination-unverified', 1, prior.readbacks.length);
    const sameSource = async () => {
      const current = await session!.wait(() => readManualSource(deps.factory, request.slotId, id));
      if (JSON.stringify(source) !== JSON.stringify(current)) throw Error('source-changed');
    };
    await sameSource();
    await verify(session, deps, settings);
    generation = crypto.randomUUID();
    await arm(session, deps, settings, generation, id);
    await sameSource();
    await beforeReserve(session, deps, settings);
    const reserved = await reserveAttempt(
      deps.factory,
      source.binding!,
      plan,
      session.controller.signal,
      prior
    );
    if (!reserved) return await reservationConflict(request, source, deps, observedCharge);
    box = { a: reserved };
    await sameSource();
    await dispatch(box, deps, session, settings, generation);
    return receipt(box.a);
  } catch (error) {
    return await fence(error, box, deps, observedCharge);
  } finally {
    await closeRun(session, box, deps, generation);
  }
}
async function reservationConflict(
  request: ManualRequest,
  source: Source,
  deps: ManualServices,
  observedCharge: 0 | 1
) {
  // A conflicting destination or concurrent click cannot erase a committed charge
  // or make another target's reservation look resumable for this one.
  const current = await inspectAttempt(deps.factory, source.identity);
  if (!current)
    return observedCharge ? manualReceipt('unknown', observedCharge) : manualReceipt('stopped');
  return (
    (await localCommand({ ...request, command: 'inspect' }, source, current, deps)) ??
    manualReceipt('stopped')
  );
}
