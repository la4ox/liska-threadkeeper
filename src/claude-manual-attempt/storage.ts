import { ATTEMPT_DB, ATTEMPT_STORE, openStore, runStore } from './database';
import { decodeAttempt, initial, keyFor, ownerTuple, type Attempt, type Phase } from './codec';
import type { Binding } from './source';
import type { PreparedSnapshot } from '../lib/claude-manual-private';

export const ATTEMPT_CAPACITY = 64;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const inFlight = (p: Phase) => p === 'issued' || p === 'prepared' || p === 'writing';
type Identity = Pick<
  Binding,
  'provider' | 'slotId' | 'scopeKey' | 'collectionId' | 'seedDigest' | 'conversationId'
>;
function matchOwner(a: Attempt, id: Identity) {
  return same(ownerTuple(a.binding), ownerTuple(id));
}
function physicalOwner(a: Attempt, id: Identity) {
  return (
    a.binding.provider === id.provider &&
    a.binding.slotId === id.slotId &&
    a.binding.scopeKey === id.scopeKey &&
    a.binding.collectionId === id.collectionId
  );
}
function target(rows: Attempt[], id: Identity) {
  return (
    rows.find(a => matchOwner(a, id) && a.binding.conversationId === id.conversationId) ?? null
  );
}
/** Bounded inventory and reservation are in the SAME strict write transaction. */
async function rows<T>(
  factory: IDBFactory,
  mode: 'readonly' | 'readwrite',
  create: boolean,
  onRows: (all: Attempt[]) => {
    result: T;
    write?: Attempt;
  },
  signal?: AbortSignal
) {
  const db = await openStore(factory, ATTEMPT_DB, ATTEMPT_STORE, create);
  if (!db) return onRows([]).result;
  return runStore<T>(
    db,
    ATTEMPT_STORE,
    mode,
    ({ store, request, finish }) => {
      const all: Attempt[] = [];
      request(store.openCursor(), cursor => {
        if (cursor) {
          if (all.length >= ATTEMPT_CAPACITY) throw Error('capacity');
          all.push(decodeAttempt(cursor.value, cursor.primaryKey));
          cursor.continue();
          return;
        }
        const { result, write } = onRows(all);
        if (!write) return finish(result);
        const wire = JSON.stringify(write),
          key = keyFor(write.binding);
        decodeAttempt(wire, key);
        request(write.revision === 0 ? store.add(wire, key) : store.put(wire, key), () =>
          finish(result)
        );
      });
    },
    signal
  );
}
export function inspectManualState(factory: IDBFactory, id: Identity) {
  return rows(factory, 'readonly', false, all => {
    const prior =
      target(all, id) ??
      all.find(
        a =>
          physicalOwner(a, id) &&
          (a.phase === 'unknown' ||
            a.phase === 'scope-stopped' ||
            a.phase === 'reserved' ||
            inFlight(a.phase))
      ) ??
      null;
    return {
      result: {
        prior,
        occupied: !prior && all.some(a => a.phase === 'reserved' || inFlight(a.phase)),
      },
    };
  });
}
export async function inspectAttempt(factory: IDBFactory, id: Identity) {
  return (await inspectManualState(factory, id)).prior;
}
/** When a source DB cannot be read this lookup can report known charges, never provide authority.
 * If multiple physical owners share slot+target, expose only an uncertain confirmed lower bound. */
export function inspectTouched(factory: IDBFactory, slotId: string, conversationId: string) {
  return rows(factory, 'readonly', false, all => {
    const found = all.filter(
      a => a.binding.slotId === slotId && a.binding.conversationId === conversationId
    );
    return {
      result: found.length ? { artifacts: Math.min(...found.map(a => a.readbacks.length)) } : null,
    };
  });
}
export function reserveAttempt(
  factory: IDBFactory,
  binding: Binding,
  plan: string,
  signal?: AbortSignal,
  observed?: Attempt | null
) {
  return rows<Attempt | null>(
    factory,
    'readwrite',
    !observed,
    all => {
      const prior = target(all, binding);
      if (prior)
        return {
          result:
            prior.phase === 'reserved' &&
            same(prior, observed) &&
            same(binding, prior.binding) &&
            prior.destinationPlanDigest === plan
              ? prior
              : null,
        };
      if (observed) return { result: null }; // A missing observed reservation cannot be recreated.
      if (
        all.length === ATTEMPT_CAPACITY ||
        all.some(
          a =>
            a.phase === 'reserved' ||
            inFlight(a.phase) ||
            (physicalOwner(a, binding) &&
              (a.phase === 'unknown' ||
                a.phase === 'scope-stopped' ||
                a.binding.seedDigest !== binding.seedDigest ||
                a.binding.pausedDigest !== binding.pausedDigest))
        )
      )
        return { result: null };
      const write = initial(binding, plan);
      return { result: write, write };
    },
    signal
  );
}
type Event =
  | { kind: 'issue' | 'scope-stopped' | 'begin-write' | 'verified' | 'partial' | 'unknown' }
  | { kind: 'prepared'; snapshot: PreparedSnapshot };
const allowed: Record<Event['kind'], readonly Phase[]> = {
  issue: ['reserved'],
  'scope-stopped': ['issued'],
  prepared: ['issued'],
  'begin-write': ['prepared'],
  partial: ['writing', 'prepared'],
  unknown: ['issued', 'prepared', 'writing'],
  verified: ['writing'],
};
function transition(a: Attempt, event: Event): Attempt | null {
  if (!allowed[event.kind].includes(a.phase)) return null;
  let phase: Phase,
    prepared = a.prepared,
    readbacks = a.readbacks;
  switch (event.kind) {
    case 'issue':
      phase = 'issued';
      break;
    case 'scope-stopped':
      phase = 'scope-stopped';
      break;
    case 'prepared':
      phase = 'prepared';
      prepared = event.snapshot;
      break;
    case 'begin-write':
      phase = 'writing';
      break;
    case 'partial':
      phase = 'partial';
      break;
    case 'unknown':
      phase = 'unknown';
      break;
    case 'verified': {
      const d = prepared!.artifacts[readbacks.length];
      readbacks = [
        ...readbacks,
        { kind: 'byte-readback-sha256', sha256: d.sha256, byteLength: d.byteLength },
      ];
      phase =
        readbacks.length !== prepared!.artifacts.length
          ? 'prepared'
          : prepared!.shape === 'nonempty'
            ? 'confirmed'
            : prepared!.shape === 'empty'
              ? 'confirmed-empty'
              : 'partial';
    }
  }
  return { ...a, revision: a.revision + 1, phase, prepared, readbacks };
}
/** Replay, stale ownership, different source/intent, out-of-order and late receipts cannot advance. */
export function advanceAttempt(
  factory: IDBFactory,
  expected: Attempt,
  event: Event,
  signal?: AbortSignal
) {
  return rows<Attempt | null>(
    factory,
    'readwrite',
    false,
    all => {
      const prior = target(all, expected.binding);
      if (!prior || !same(prior, expected)) return { result: null };
      const write = transition(prior, event);
      return write ? { result: write, write } : { result: null };
    },
    signal
  );
}
