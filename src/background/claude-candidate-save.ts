import { openSelectedSlotReader } from '../account-catalog-owner/selected-reader';
import { openPausedReader } from '../slot-execution-owner/reader';
import { sealDecision } from '../claude-candidate-decision/codec';
import { appendCandidate } from '../claude-candidate-decision/storage';
import { DecisionError } from '../claude-candidate-decision/errors';
import { candidateReceipt, type CandidateRequest } from '../lib/claude-candidate-contract';
import type { CollectorBrowser } from './claude-account-collector-lifecycle';
import type { CandidateLease, CandidateOffers } from './claude-candidate-witness';
import { selected, bound } from './claude-selected-baseline';

interface Services {
  operations: Set<number>;
  permitted: () => Promise<boolean>;
  browser?: CollectorBrowser;
  indexedDB?: IDBFactory;
  timeoutMs?: number;
  openCatalog?: typeof openSelectedSlotReader;
  openPaused?: typeof openPausedReader;
  seal?: typeof sealDecision;
}
function check(lease: CandidateLease) {
  if (lease.signal.aborted || Date.now() >= lease.expires)
    throw new DecisionError('context-invalid');
}
/** This serialized probe only checks the clicked top document. No page data or provider traffic. */
function verifyDocument(url: string) {
  return window.top === window && window.location.href === url;
}
async function inspect(lease: CandidateLease, api: CollectorBrowser) {
  check(lease);
  const { source, witness } = lease;
  const tabs = await api.tabs.query({ active: true, currentWindow: true });
  const tab = tabs.length === 1 && tabs[0];
  if (
    !tab ||
    tab.id !== source.tabId ||
    tab.windowId !== source.windowId ||
    tab.url !== source.url ||
    tab.active !== true ||
    (tab.pendingUrl && tab.pendingUrl !== source.url)
  )
    throw new DecisionError('context-invalid');
  check(lease);
  const result = await api.scripting.executeScript({
    target: { tabId: source.tabId, documentIds: [witness.documentId] },
    world: 'ISOLATED',
    func: verifyDocument,
    args: [source.url],
  });
  if (
    result.length !== 1 ||
    result[0].frameId !== 0 ||
    result[0].documentId !== witness.documentId ||
    result[0].result !== true
  )
    throw new DecisionError('context-invalid');
  check(lease);
}
async function verify(lease: CandidateLease, api: CollectorBrowser) {
  try {
    await inspect(lease, api);
  } catch {
    throw new DecisionError('context-invalid');
  }
}
async function reread(lease: CandidateLease, slotId: string, services: Services) {
  check(lease);
  const options = {
    indexedDB: services.indexedDB,
    timeoutMs: Math.min(5000, services.timeoutMs ?? 5000),
  };
  const catalog = await (services.openCatalog ?? openSelectedSlotReader)(options);
  try {
    check(lease);
    const row = await selected(catalog, slotId);
    if (!row || row.bytes !== lease.witness.selectedBytes)
      throw new DecisionError('baseline-changed');
    check(lease);
    const paused = await (services.openPaused ?? openPausedReader)(options);
    try {
      check(lease);
      const record = await paused.read(row.ref);
      if (!record || !bound(record, row) || JSON.stringify(record) !== lease.witness.pausedBytes)
        throw new DecisionError('baseline-changed');
      return record;
    } finally {
      await paused.close();
    }
  } finally {
    await catalog.close();
  }
}

export async function recordClaudeCandidate(
  request: CandidateRequest,
  popup: string | undefined,
  offers: CandidateOffers,
  services: Services
) {
  const offered = offers.take(request, popup);
  if (!offered) return candidateReceipt('handle-unavailable');
  if (services.operations.size) {
    offered.close();
    return candidateReceipt('operation-in-progress');
  }
  services.operations.add(request.source.tabId);
  const timeout = Math.min(20000, services.timeoutMs ?? 20000);
  const lease = { ...offered, expires: Math.min(offered.expires, Date.now() + timeout) };
  return saveWithLock(lease, request.slotId, services, timeout);
}
async function prepare(
  lease: CandidateLease,
  slotId: string,
  services: Services,
  api: CollectorBrowser
) {
  if (!(await services.permitted())) throw new DecisionError('context-invalid');
  await verify(lease, api);
  const record = await reread(lease, slotId, services);
  check(lease);
  const ready = await (services.seal ?? sealDecision)(record, lease.witness.observed);
  await reread(lease, slotId, services);
  await verify(lease, api);
  return ready;
}
async function saveWithLock(
  lease: CandidateLease,
  slotId: string,
  services: Services,
  timeout: number
) {
  const api = services.browser ?? chrome;
  let writing = false,
    outcome: 'recorded' | 'already-recorded' | undefined;
  const stopped = (e?: unknown) =>
    candidateReceipt(
      outcome ??
        (e instanceof DecisionError
          ? e.code
          : lease.signal.aborted
            ? 'context-invalid'
            : 'storage-unavailable')
    );
  // Once write admission starts only its terminal evidence (including unknown) may answer.
  // If a passive read/hash outlives cancellation the shared lock remains until it settles.
  let cancel!: () => void;
  const interrupted = new Promise<ReturnType<typeof candidateReceipt>>(resolve => {
    cancel = () => {
      if (!writing) resolve(stopped());
    };
    lease.signal.addEventListener('abort', cancel, { once: true });
  });
  const timer = setTimeout(lease.close, timeout);
  async function run() {
    try {
      const ready = await prepare(lease, slotId, services, api);
      check(lease);
      writing = true;
      outcome = await appendCandidate(
        ready,
        lease.signal,
        services.indexedDB,
        Math.min(5000, services.timeoutMs ?? 5000)
      );
      writing = false;
      await reread(lease, slotId, services);
      await verify(lease, api);
      check(lease);
      return candidateReceipt(outcome, true);
    } catch (e) {
      return stopped(e);
    } finally {
      lease.signal.removeEventListener('abort', cancel);
      clearTimeout(timer);
      try {
        lease.close();
      } finally {
        services.operations.delete(lease.source.tabId);
      }
    }
  }
  return Promise.race([run(), interrupted]);
}
