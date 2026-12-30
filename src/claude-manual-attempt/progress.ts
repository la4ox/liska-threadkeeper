import { readRecoveryAccount } from '../account-catalog-owner/recovery-reader';
import { bound, selectedSnapshot } from '../background/claude-selected-baseline';
import { isSlotId } from '../lib/account-slot-read-contract';
import {
  progressObserved,
  progressStopped,
  type ProgressCounts,
  type ProgressReceipt,
} from '../lib/claude-slot-progress-contract';
import { type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';
import type { ExtensionSettings } from '../lib/types';
import { readRecoveryExecution } from '../slot-execution-owner/recovery-reader';
import { hashText, manualBasis, manualBinding, manualKey, replayCandidate } from './binding';
import { destination } from './destination';
import { readProgressInventory } from './progress-inventory';

interface Dependencies {
  factory: IDBFactory;
  settings: () => Promise<ExtensionSettings>;
}

async function snapshot(slotId: string, deps: Dependencies, signal: AbortSignal) {
  const options: ReadonlyStorageOptions = { indexedDB: deps.factory, signal };
  const data = await readRecoveryAccount(slotId, options);
  const row = selectedSnapshot(
    data && { slot: data.slot.value, owners: data.owners.map(owner => owner.value) },
    slotId
  );
  if (!row) throw Error('owner-unavailable');
  const paused = await readRecoveryExecution(row.ref, options);
  if (!paused || !bound(paused.value, row)) throw Error('baseline-unavailable');
  const { seed } = paused.value;
  const inventory = await readProgressInventory(
    { ...seed.owner, seedDigest: seed.seedDigest },
    options
  );
  let plan: string | undefined;
  try {
    plan = (await destination(await deps.settings())).plan;
  } catch {
    // Keep historical counts, not a purported match against a missing plan.
  }
  return { selected: row.bytes, record: paused.value, ...inventory, plan };
}
type Snapshot = Awaited<ReturnType<typeof snapshot>>;

function sameSnapshot(a: Snapshot, b: Snapshot) {
  return (
    a.selected === b.selected &&
    a.record.seed.seedDigest === b.record.seed.seedDigest &&
    a.plan === b.plan &&
    a.occupied === b.occupied &&
    a.full === b.full &&
    JSON.stringify(a.attempts) === JSON.stringify(b.attempts) &&
    a.candidates.length === b.candidates.length &&
    a.candidates.every(({ key, bytes }, i) => {
      const later = b.candidates[i];
      return (
        later.key === key &&
        later.bytes.length === bytes.length &&
        bytes.every((v, n) => v === later.bytes[n])
      );
    })
  );
}

function category(attempt: Snapshot['attempts'][number], plan?: string) {
  switch (attempt.phase) {
    case 'confirmed':
    case 'confirmed-empty':
    case 'reserved':
      if (attempt.destinationPlanDigest !== plan) return 'destinationUnverified';
      return attempt.phase === 'confirmed-empty' ? 'confirmedEmpty' : attempt.phase;
    case 'partial':
      return 'partial';
    case 'scope-stopped':
      return 'scopeStopped';
    default:
      return 'uncertain';
  }
}

async function targetSet({ record, candidates }: Snapshot, signal: AbortSignal) {
  const { targets } = record.seed;
  const pending = new Map(
    targets
      .filter(t => t.disposition === 'unresolved')
      .map(t => [t.conversationKey, t.conversationId])
  );
  const held = targets.length - pending.size;
  const decisions = new Map<string, Awaited<ReturnType<typeof replayCandidate>>>();
  for (const { key, bytes } of candidates) {
    if (signal.aborted) throw Error('stopped');
    const candidate = await replayCandidate(record, key, bytes);
    const id = candidate.observation.conversationId;
    const k = await manualKey(id);
    if (k !== key || pending.has(k)) throw Error('ambiguous');
    decisions.set(k, candidate);
    pending.set(k, id);
  }
  return { pending, held, decisions };
}

async function reconcile(s: Snapshot, signal: AbortSignal) {
  const { record, attempts, candidates } = s;
  const { pending, held, decisions } = await targetSet(s, signal);
  const totals: ProgressCounts = {
    seedTargets: record.seed.targets.length,
    held,
    candidates: candidates.length,
    untouched: 0,
    charged: attempts.length,
    confirmed: 0,
    confirmedEmpty: 0,
    reserved: 0,
    partial: 0,
    uncertain: 0,
    scopeStopped: 0,
    destinationUnverified: 0,
  };
  const pausedDigest = await hashText(JSON.stringify(record));
  const selectedDigest = await hashText(s.selected);
  for (const a of attempts) {
    if (signal.aborted) throw Error('stopped');
    const { conversationId, conversationKey } = a.binding;
    if (pending.get(conversationKey) !== conversationId) throw Error('target-conflict');
    const basis = await manualBasis(
      record,
      conversationId,
      conversationKey,
      decisions.get(conversationKey) ?? null
    );
    const expected =
      basis && manualBinding(record, conversationId, basis, pausedDigest, selectedDigest);
    if (!expected || JSON.stringify(a.binding) !== JSON.stringify(expected))
      throw Error('binding-conflict');
    if (a.prepared && a.prepared.legacyRoutingDigest !== (await hashText(conversationId)))
      throw Error('routing-conflict');
    pending.delete(conversationKey);
    totals[category(a, s.plan)]++;
  }
  totals.untouched = pending.size;
  return progressObserved(
    totals,
    !s.plan || s.full || s.occupied || totals.scopeStopped > 0 || totals.uncertain > 0
  );
}

async function inspect(slotId: string, deps: Dependencies, signal: AbortSignal) {
  const first = await snapshot(slotId, deps, signal);
  let result: ProgressReceipt;
  try {
    result = await reconcile(first, signal);
  } catch {
    return progressStopped('conflict');
  }
  const last = await snapshot(slotId, deps, signal);
  return sameSnapshot(first, last) ? result : progressStopped('changed');
}

/** Counts are local observations, never a dispatch decision or an atomic cross-database commit. */
export async function inspectSlotProgress(
  slotId: string,
  deps: Dependencies
): Promise<ProgressReceipt> {
  if (!isSlotId(slotId)) return progressStopped('invalid-request');
  const abort = new AbortController();
  const deadline = performance.now() + 15000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<ProgressReceipt>(resolve => {
      timer = setTimeout(() => resolve(progressStopped('unavailable')), 15000);
    });
    const result = await Promise.race([inspect(slotId, deps, abort.signal), timeout]);
    return performance.now() >= deadline ? progressStopped('unavailable') : result;
  } catch {
    return progressStopped('unavailable');
  } finally {
    clearTimeout(timer);
    abort.abort();
  }
}
