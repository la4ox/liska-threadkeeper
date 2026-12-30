// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tryAcquireChatGptLocalMutationFlight } from '../../src/background/chatgpt-local-mutation-flight';
import {
  encodeScopeBinding,
  localScopeBinding,
} from '../../src/chatgpt-local-scope-bindings/codec';
import { runScopeBindingStore } from '../../src/chatgpt-local-scope-bindings/registry';
import { encodeLocalSlot } from '../../src/chatgpt-local-slots/codec';
import { runLocalSlotRequest } from '../../src/chatgpt-local-slots/registry';
import {
  CREATE_LOCAL_SLOT,
  SLOT_PREFIX,
  localSlot,
} from '../../src/lib/chatgpt-local-slot-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../../src/lib/chatgpt-request-scope-contract';
import { ReadonlyStorageError } from '../../src/lib/readonly-existing-idb';
import { prepareScopeRecovery, PREPARE_TIMEOUT_MS } from '../../src/chatgpt-scope-recovery/prepare';
import * as reader from '../../src/chatgpt-scope-recovery/reader';
import * as codec from '../../src/chatgpt-scope-recovery/capsule';

const slotId = SLOT_PREFIX + '1'.repeat(32);
const makeBytes = (digit: string) =>
  encodeScopeBinding(
    localScopeBinding(slotId, CHATGPT_REQUEST_SCOPE_KEY_PREFIX + digit.repeat(64))
  )!;

async function seed() {
  const factory = new IDBFactory();
  const slot = await runLocalSlotRequest(
    { action: CREATE_LOCAL_SLOT, slotId, label: 'Synthetic' },
    factory
  );
  expect(slot.code).toBe('created');
  const code = await runScopeBindingStore(
    { kind: 'retain', slotId, bytes: makeBytes('a'), consentCurrent: () => true },
    factory
  );
  expect(code).toBe('retained');
  return factory;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('offline ChatGPT scope preparation', () => {
  it('prepares verifiable exact bytes only after both reads agree, leaving both inputs unchanged', async () => {
    const factory = await seed();
    const before = await reader.readScopeRecoveryPair(slotId, 0, { indexedDB: factory });
    const reads = vi.spyOn(reader, 'readScopeRecoveryPair');
    const encoded = vi.spyOn(codec, 'encodeScopeCapsule');
    const result = await prepareScopeRecovery(slotId, 0, factory);
    expect(reads).toHaveBeenCalledTimes(2);
    expect(encoded).toHaveBeenCalledOnce();
    expect(reads.mock.invocationCallOrder[0]).toBeLessThan(encoded.mock.invocationCallOrder[0]);
    expect(reads.mock.invocationCallOrder[1]).toBeGreaterThan(encoded.mock.invocationCallOrder[0]);
    if (result.status !== 'prepared') throw new Error(result.code);
    await codec.verifyScopeCapsule(result.bytes, slotId, 0);
    expect(await reader.readScopeRecoveryPair(slotId, 0, { indexedDB: factory })).toEqual(before);
  });

  it.each(['missing', 'renamed', 'different'] as const)(
    'rejects a %s pair across the hash interval',
    async change => {
      const factory = await seed();
      const original = (await reader.readScopeRecoveryPair(slotId, 0, { indexedDB: factory }))!;
      const changed =
        change === 'missing'
          ? undefined
          : change === 'renamed'
            ? { ...original, slot: encodeLocalSlot(localSlot(slotId, 'Other', 1))! }
            : { ...original, binding: makeBytes('b') };
      vi.spyOn(reader, 'readScopeRecoveryPair')
        .mockResolvedValueOnce(original)
        .mockResolvedValueOnce(changed);
      expect(await prepareScopeRecovery(slotId, 0, factory)).toEqual({
        status: 'stopped',
        code: 'source-changed',
      });
    }
  );

  it('does not open a DB for an invalid target or compete with a current mutation', async () => {
    const factory = new IDBFactory();
    const open = vi.spyOn(factory, 'open');
    expect(await prepareScopeRecovery(slotId, -0, factory)).toEqual({
      status: 'stopped',
      code: 'invalid-selection',
    });
    const release = tryAcquireChatGptLocalMutationFlight()!;
    try {
      expect(await prepareScopeRecovery(slotId, 0, factory)).toEqual({
        status: 'stopped',
        code: 'busy',
      });
      expect(open).not.toHaveBeenCalled();
    } finally {
      release();
    }
    expect(await prepareScopeRecovery(slotId, 0, factory)).toEqual({
      status: 'stopped',
      code: 'pair-unavailable',
    });
    expect(await factory.databases()).toEqual([]);
  });

  it('aborts a late read, releases exclusion and never passes the late pair to the encoder', async () => {
    const factory = await seed();
    const original = await reader.readScopeRecoveryPair(slotId, 0, { indexedDB: factory });
    vi.useFakeTimers();
    let finish!: (value: typeof original) => void;
    const reads = vi.spyOn(reader, 'readScopeRecoveryPair').mockImplementationOnce(
      () =>
        new Promise(resolve => {
          finish = resolve;
        })
    );
    const encoded = vi.spyOn(codec, 'encodeScopeCapsule');
    const waiting = prepareScopeRecovery(slotId, 0, factory);
    expect(tryAcquireChatGptLocalMutationFlight()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(PREPARE_TIMEOUT_MS);
    expect(await waiting).toEqual({ status: 'stopped', code: 'timeout' });
    expect(reads.mock.calls[0][2].signal?.aborted).toBe(true);
    finish(original);
    await vi.advanceTimersByTimeAsync(0);
    expect(encoded).not.toHaveBeenCalled();
    const release = tryAcquireChatGptLocalMutationFlight();
    expect(release).toBeDefined();
    release?.();
  });

  it.each(['encoding', 'reread'])('drops results arriving after timeout during %s', async stage => {
    const factory = await seed();
    const pair = (await reader.readScopeRecoveryPair(slotId, 0, { indexedDB: factory }))!;
    const bytes = await codec.encodeScopeCapsule(pair, slotId, 0);
    vi.useFakeTimers();
    const reads = vi.spyOn(reader, 'readScopeRecoveryPair').mockResolvedValueOnce(pair);
    const encode = vi.spyOn(codec, 'encodeScopeCapsule');
    let resume!: () => void;
    const gate = new Promise<void>(resolve => {
      resume = resolve;
    });
    if (stage === 'encoding') encode.mockReturnValueOnce(gate.then(() => bytes));
    else {
      encode.mockResolvedValueOnce(bytes);
      reads.mockReturnValueOnce(gate.then(() => pair));
    }
    const waiting = prepareScopeRecovery(slotId, 0, factory);
    await vi.advanceTimersByTimeAsync(PREPARE_TIMEOUT_MS);
    expect(await waiting).toEqual({ status: 'stopped', code: 'timeout' });
    expect(reads.mock.calls.at(-1)?.[2].signal?.aborted).toBe(true);
    resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(reads).toHaveBeenCalledTimes(stage === 'encoding' ? 1 : 2);
    expect(encode).toHaveBeenCalledOnce();
  });

  it.each([
    [new Error('synthetic private detail'), 'prepare-failed'],
    [new ReadonlyStorageError('unavailable'), 'storage-unavailable'],
    [new ReadonlyStorageError('timeout'), 'timeout'],
  ] as const)('does not disclose private causes (%#)', async (error, code) => {
    vi.spyOn(reader, 'readScopeRecoveryPair').mockRejectedValueOnce(error);
    expect(await prepareScopeRecovery(slotId, 0, new IDBFactory())).toEqual({
      status: 'stopped',
      code,
    });
  });
});
