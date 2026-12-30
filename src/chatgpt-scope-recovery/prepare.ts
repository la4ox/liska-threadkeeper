import { tryAcquireChatGptLocalMutationFlight } from '../background/chatgpt-local-mutation-flight';
import { equalBytes } from '../chatgpt-local-slots/codec';
import { validRevision, validSlotId } from '../lib/chatgpt-local-slot-contract';
import { ReadonlyStorageError } from '../lib/readonly-existing-idb';
import { encodeScopeCapsule } from './capsule';
import { readScopeRecoveryPair } from './reader';

export const PREPARE_TIMEOUT_MS = 15_000;

type Stop =
  | 'invalid-selection'
  | 'busy'
  | 'pair-unavailable'
  | 'source-changed'
  | 'storage-unavailable'
  | 'timeout'
  | 'prepare-failed';

const stopped = (code: Stop) => ({ status: 'stopped' as const, code });

async function bracket(
  slotId: string,
  revision: number,
  signal: AbortSignal,
  indexedDB?: IDBFactory
) {
  const options = { signal, indexedDB };
  const pair = await readScopeRecoveryPair(slotId, revision, options);
  if (!pair) return stopped('pair-unavailable');
  if (signal.aborted) return stopped('timeout');
  const bytes = await encodeScopeCapsule(pair, slotId, revision);
  if (signal.aborted) return stopped('timeout');
  const check = await readScopeRecoveryPair(slotId, revision, options);
  if (!check || !equalBytes(check.slot, pair.slot) || !equalBytes(check.binding, pair.binding))
    return stopped('source-changed');
  return { status: 'prepared' as const, bytes };
}

/** Worker-internal only. Two matching reads are not an atomic cross-DB snapshot. */
export async function prepareScopeRecovery(slotId: string, revision: number, factory?: IDBFactory) {
  if (!validSlotId(slotId) || !validRevision(revision)) return stopped('invalid-selection');
  const release = tryAcquireChatGptLocalMutationFlight();
  if (!release) return stopped('busy');
  const abort = new AbortController();
  const deadline = performance.now() + PREPARE_TIMEOUT_MS;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<ReturnType<typeof stopped>>(resolve => {
      timer = setTimeout(() => resolve(stopped('timeout')), PREPARE_TIMEOUT_MS);
    });
    const result = await Promise.race([bracket(slotId, revision, abort.signal, factory), timeout]);
    return performance.now() >= deadline ? stopped('timeout') : result;
  } catch (error) {
    if (error instanceof ReadonlyStorageError)
      return stopped(error.code === 'timeout' ? 'timeout' : 'storage-unavailable');
    return stopped('prepare-failed');
  } finally {
    clearTimeout(timer);
    abort.abort();
    release();
  }
}
