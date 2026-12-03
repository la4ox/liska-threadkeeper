import { collectorFields, isSlotId } from '../lib/account-slot-read-contract';
import { ARCHIVE_STAGE_MAX_BYTES } from '../lib/archive-stage-contract';
import { ARCHIVE_COMPANION_RELATIVE_PATHS } from '../lib/types';
import type { Descriptor, PreparedSnapshot, ManualIntent } from '../lib/claude-manual-private';
import type { Binding } from './source';

const schema = 'liska-claude-manual-attempt/1';
const digest = /^[a-f0-9]{64}$/u;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const str = (v: unknown, pattern: RegExp) => typeof v === 'string' && pattern.test(v);
export const phases = [
  'reserved',
  'issued',
  'prepared',
  'writing',
  'confirmed',
  'confirmed-empty',
  'partial',
  'scope-stopped',
  'unknown',
] as const;
export type Phase = (typeof phases)[number];
export type Attempt = {
  schema: typeof schema;
  binding: Binding;
  destinationPlanDigest: string;
  operationId: string;
  attemptId: string;
  captureId: string;
  destination: 'obsidian';
  charge: 1;
  revision: number;
  phase: Phase;
  prepared: PreparedSnapshot | null;
  readbacks: Array<{ kind: 'byte-readback-sha256'; byteLength: number; sha256: string }>;
};
export const ownerTuple = (
  b: Pick<Binding, 'provider' | 'slotId' | 'scopeKey' | 'collectionId' | 'seedDigest'>
) => [b.provider, b.slotId, b.scopeKey, b.collectionId, b.seedDigest];
export const keyFor = (b: Binding) => [...ownerTuple(b), b.conversationKey];
export function initial(binding: Binding, destinationPlanDigest: string): Attempt {
  return {
    schema,
    binding,
    destinationPlanDigest,
    destination: 'obsidian',
    operationId: 'operation-' + crypto.randomUUID(),
    attemptId: 'attempt-' + crypto.randomUUID(),
    captureId: 'capture-claude-' + crypto.randomUUID(),
    charge: 1,
    revision: 0,
    phase: 'reserved',
    prepared: null,
    readbacks: [],
  };
}
export function intentFor(a: Attempt): ManualIntent {
  const { operationId, attemptId, captureId } = a;
  const { provider, conversationId, conversationKey, catalogDigest } = a.binding;
  return {
    operationId,
    attemptId,
    captureId,
    provider,
    conversationId,
    conversationKey,
    catalogSha256: catalogDigest,
    requiredDestinations: ['obsidian'],
  };
}
function validBinding(b: Binding) {
  return (
    !!collectorFields(b, [
      'provider',
      'slotId',
      'scopeKey',
      'collectionId',
      'seedDigest',
      'ownerDigest',
      'pausedDigest',
      'selectedDigest',
      'catalogDigest',
      'conversationId',
      'conversationKey',
      'basis',
      'candidateDigest',
      'observationDigest',
    ]) &&
    b.provider === 'claude' &&
    isSlotId(b.slotId) &&
    str(b.scopeKey, /^claude-list-scope\/1:[0-9a-f]{64}$/u) &&
    str(b.collectionId, /^claude-account-collection\/1:[0-9a-f]{32}$/u) &&
    str(b.conversationId, uuid) &&
    str(b.conversationKey, /^liska-conversation-key\/1:[0-9a-f]{64}$/u) &&
    [
      b.seedDigest,
      b.ownerDigest,
      b.pausedDigest,
      b.selectedDigest,
      b.catalogDigest,
      b.observationDigest,
    ].every(v => str(v, digest)) &&
    (b.basis === 'unresolved'
      ? b.candidateDigest === null
      : b.basis === 'candidate' && str(b.candidateDigest, digest))
  );
}
function validArtifact(d: Descriptor, index: number) {
  return (
    !!collectorFields(d, ['kind', 'relativePath', 'sha256', 'byteLength']) &&
    d.kind === ['raw', 'manifest', 'canonical'][index] &&
    d.relativePath === ARCHIVE_COMPANION_RELATIVE_PATHS[d.kind] &&
    str(d.sha256, digest) &&
    Number.isSafeInteger(d.byteLength) &&
    d.byteLength > 0 &&
    d.byteLength <= ARCHIVE_STAGE_MAX_BYTES
  );
}
export function validPrepared(p: unknown, captureId: string): p is PreparedSnapshot {
  const v = collectorFields(p, [
    'status',
    'shape',
    'captureId',
    'legacyRoutingDigest',
    'capturedAt',
    'artifacts',
  ]);
  if (
    !v ||
    v.status !== 'prepared' ||
    v.captureId !== captureId ||
    !str(v.legacyRoutingDigest, digest) ||
    typeof v.capturedAt !== 'string' ||
    !str(v.capturedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u) ||
    !Number.isFinite(Date.parse(v.capturedAt)) ||
    new Date(v.capturedAt).toISOString() !== v.capturedAt ||
    !Array.isArray(v.artifacts) ||
    ![2, 3].includes(v.artifacts.length)
  )
    return false;
  if (
    v.shape === 'empty'
      ? v.artifacts.length !== 2
      : v.shape === 'nonempty'
        ? v.artifacts.length !== 3
        : v.shape !== 'partial'
  )
    return false;
  return Array.from(v.artifacts).every(validArtifact);
}
const recordFields = [
  'schema',
  'binding',
  'destinationPlanDigest',
  'destination',
  'operationId',
  'attemptId',
  'captureId',
  'charge',
  'revision',
  'phase',
  'prepared',
  'readbacks',
];
const beforePreparation: Partial<Record<Phase, number>> = {
  reserved: 0,
  issued: 1,
  'scope-stopped': 2,
  unknown: 2,
};
const fullPhase: Record<PreparedSnapshot['shape'], Phase> = {
  nonempty: 'confirmed',
  empty: 'confirmed-empty',
  partial: 'partial',
};
function reachable(a: Attempt, p: PreparedSnapshot) {
  const n = a.readbacks.length,
    prefix = 2 + 2 * n;
  if (n > p.artifacts.length) return false;
  if (n === p.artifacts.length) return a.phase === fullPhase[p.shape] && a.revision === prefix;
  switch (a.phase) {
    case 'prepared':
      return a.revision === prefix;
    case 'writing':
      return a.revision === prefix + 1;
    case 'unknown':
    case 'partial':
      return a.revision === prefix + 1 || a.revision === prefix + 2;
    default:
      return false;
  }
}
function validProgress(a: Attempt) {
  if (a.prepared === null)
    return a.readbacks.length === 0 && a.revision === beforePreparation[a.phase];
  if (!validPrepared(a.prepared, a.captureId) || !reachable(a, a.prepared)) return false;
  return a.readbacks.every(
    (v, i) =>
      !!collectorFields(v, ['kind', 'byteLength', 'sha256']) &&
      v.kind === 'byte-readback-sha256' &&
      v.byteLength === a.prepared!.artifacts[i].byteLength &&
      v.sha256 === a.prepared!.artifacts[i].sha256
  );
}
function validHeader(a: Attempt, key: unknown) {
  return (
    !!collectorFields(a, recordFields) &&
    a.schema === schema &&
    validBinding(a.binding) &&
    JSON.stringify(keyFor(a.binding)) === JSON.stringify(key) &&
    a.charge === 1 &&
    a.destination === 'obsidian' &&
    str(a.destinationPlanDigest, digest) &&
    phases.includes(a.phase)
  );
}
/** Strict private record. Bounded JSON, physical tuple and lifecycle/evidence shape are checked on every CAS. */
export function decodeAttempt(raw: unknown, key: unknown): Attempt {
  if (typeof raw !== 'string' || raw.length > 8192) throw Error('corrupt');
  const a = JSON.parse(raw) as Attempt;
  if (
    !validHeader(a, key) ||
    !Number.isSafeInteger(a.revision) ||
    a.revision < 0 ||
    a.revision > 12 ||
    (a.phase === 'reserved') !== (a.revision === 0) ||
    !Array.isArray(a.readbacks) ||
    !validProgress(a) ||
    JSON.stringify(a) !== raw
  )
    throw Error('corrupt');
  for (const [prefix, id] of [
    ['operation-', a.operationId],
    ['attempt-', a.attemptId],
    ['capture-claude-', a.captureId],
  ]) {
    if (typeof id !== 'string' || !id.startsWith(prefix) || !uuid.test(id.slice(prefix.length)))
      throw Error('corrupt');
  }
  return a;
}
