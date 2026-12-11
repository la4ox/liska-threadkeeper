import { sameBytes } from '../account-catalog-owner/codec';
import { readRecoveryAccount } from '../account-catalog-owner/recovery-reader';
import { ReadonlyStorageError, type ReadonlyStorageOptions } from '../lib/readonly-existing-idb';
import { readRecoveryExecution } from '../slot-execution-owner/recovery-reader';
import { observeAttemptAbsence, observeCandidateAbsence } from './absence';
import { encodeCapsule, exactBinding, type RecoveryRecords } from './capsule';
import { prepared, stopped, type StopCode } from './contract';

export const PREPARE_TIMEOUT_MS = 15_000;
class Stop extends Error {
  constructor(readonly code: StopCode) {
    super(code);
  }
}

async function source(slotId: string, options: ReadonlyStorageOptions) {
  const account = await readRecoveryAccount(slotId, options);
  if (!account || account.owners.length !== 1) throw new Stop('owner-unavailable');
  const owner = account.owners[0];
  const { provider, scopeKey, collectionId } = owner.value;
  const ref = { provider, slotId, scopeKey, collectionId };
  const paused = await readRecoveryExecution(ref, options);
  if (!paused || !exactBinding(owner, paused, paused.key)) throw new Stop('owner-unavailable');
  const records = [{ key: slotId, bytes: account.slot.bytes }, owner, paused] as const;
  return { ref, records };
}

type Source = Awaited<ReturnType<typeof source>>;
async function absence(ref: Source['ref'], options: ReadonlyStorageOptions) {
  const results = await Promise.all([
    observeCandidateAbsence(ref, options),
    observeAttemptAbsence(ref, options),
  ]);
  if (results.some(observation => observation.selectedRows !== 0)) throw new Stop('retained-state');
  return results;
}

function exact(first: RecoveryRecords, second: RecoveryRecords) {
  return first.every(
    (record, i) =>
      JSON.stringify(record.key) === JSON.stringify(second[i].key) &&
      sameBytes(record.bytes, second[i].bytes)
  );
}

async function observedSnapshot(
  slotId: string,
  options: ReadonlyStorageOptions,
  check: () => void
) {
  const first = await source(slotId, options);
  check();
  const earlier = await absence(first.ref, options);
  check();
  const bytes = await encodeCapsule(first.records);
  check();
  const later = await absence(first.ref, options);
  check();
  const last = await source(slotId, options);
  check();
  if (
    !exact(first.records, last.records) ||
    earlier.some(
      (row, i) => row.presence !== later[i].presence || row.selectedRows !== later[i].selectedRows
    )
  )
    throw new Stop('source-changed');
  return bytes;
}

/** Participate in in-worker Claude exclusion without constructing a provider session.
 * Read-only observations are bracketed, not an atomic cross-database snapshot. */
export async function prepareRecovery(
  slotId: string,
  tabId: number,
  operations: Set<number>,
  factory?: IDBFactory
) {
  if (operations.size) return stopped('busy');
  operations.add(tabId);
  const controller = new AbortController();
  const deadline = performance.now() + PREPARE_TIMEOUT_MS;
  const check = () => {
    if (controller.signal.aborted || performance.now() >= deadline) throw new Stop('timeout');
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Stop('timeout')), PREPARE_TIMEOUT_MS);
  });
  try {
    const bytes = await Promise.race([
      observedSnapshot(slotId, { indexedDB: factory, signal: controller.signal }, check),
      timeout,
    ]);
    check();
    // Extension messaging carries JSON, not transferable typed arrays. Envelope
    // JSON is ASCII; UTF-8 encoding recovers the exact bytes on the private page.
    return { receipt: prepared(bytes.length), capsule: new TextDecoder().decode(bytes) };
  } catch (error) {
    return stopped(
      error instanceof Stop
        ? error.code
        : error instanceof ReadonlyStorageError
          ? error.code === 'timeout'
            ? 'timeout'
            : 'storage-unavailable'
          : 'prepare-failed'
    );
  } finally {
    clearTimeout(timer);
    controller.abort();
    operations.delete(tabId);
  }
}
