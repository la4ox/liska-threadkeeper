// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { tryAcquireChatGptLocalMutationFlight } from '../../src/background/chatgpt-local-mutation-flight';
import {
  encodeScopeBinding,
  localScopeBinding,
} from '../../src/chatgpt-local-scope-bindings/codec';
import { BINDING_STORE } from '../../src/chatgpt-local-scope-bindings/database';
import {
  transactScopeBindings,
  type BindingOperation,
} from '../../src/chatgpt-local-scope-bindings/transaction';
import { SLOT_PREFIX } from '../../src/lib/chatgpt-local-slot-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../../src/lib/chatgpt-request-scope-contract';

type Handler = () => void;
const slotId = SLOT_PREFIX + '8'.repeat(32);
const bytes = encodeScopeBinding(
  localScopeBinding(slotId, CHATGPT_REQUEST_SCOPE_KEY_PREFIX + '7'.repeat(64))
)!;
const retain = { kind: 'retain', slotId, bytes, consentCurrent: () => true } as const;
const forget = { kind: 'forget', slotId } as const;
const inspect = { kind: 'inspect', slotId } as const;
const fault = (name: string) => new DOMException('private storage detail', name);

function wire(operation: BindingOperation = retain, durability = 'strict', terminal?: () => void) {
  const request = () => ({
    error: null as DOMException | null,
    onerror: undefined as Handler | undefined,
  });
  const cursor = {
    ...request(),
    result: null as { key: string; value: unknown; continue: () => void } | null,
    onsuccess: undefined as Handler | undefined,
  };
  const writeRequest = request();
  const store = {
    keyPath: null,
    autoIncrement: false,
    indexNames: [],
    openCursor: () => cursor,
    add: vi.fn(() => writeRequest),
    delete: vi.fn(() => writeRequest),
  };
  const tx = {
    objectStore: () => store,
    durability,
    abort: vi.fn(),
    error: null as DOMException | null,
    oncomplete: undefined as Handler | undefined,
    onabort: undefined as Handler | undefined,
  };
  const db = {
    transaction: vi.fn(() => tx),
    close: vi.fn(),
    onversionchange: undefined as Handler | undefined,
    onclose: undefined as Handler | undefined,
  };
  const seen = () => {
    cursor.result = { key: slotId, value: bytes, continue: vi.fn() };
    cursor.onsuccess?.();
    cursor.result = null;
  };
  const result = transactScopeBindings(db as unknown as IDBDatabase, operation, 20, terminal);
  return { db, tx, cursor, seen, store, writeRequest, result };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it.each([retain, forget])(
  'confirms $kind only on a strict transaction terminal',
  async operation => {
    const terminal = vi.fn();
    const { db, tx, cursor, store, seen, result } = wire(operation, 'strict', terminal);
    expect(db.transaction).toHaveBeenCalledWith(BINDING_STORE, 'readwrite', {
      durability: 'strict',
    });
    const settled = vi.fn();
    void result.then(settled);
    if (operation.kind === 'forget') seen();
    cursor.onsuccess?.();
    if (operation.kind === 'retain') expect(store.add).toHaveBeenCalledWith(bytes, slotId);
    else expect(store.delete).toHaveBeenCalledWith(slotId);
    await Promise.resolve();
    expect(settled).not.toHaveBeenCalled();
    expect(terminal).not.toHaveBeenCalled();
    tx.oncomplete?.();
    expect(await result).toBe(operation.kind === 'retain' ? 'retained' : 'forgotten');
    expect(terminal).toHaveBeenCalledOnce();
  }
);

it('Inspect scans the existing inventory in a readonly transaction', async () => {
  const { db, tx, seen, cursor, result } = wire(inspect, 'default');
  seen();
  cursor.onsuccess?.();
  tx.oncomplete?.();
  expect(db.transaction).toHaveBeenCalledWith(BINDING_STORE, 'readonly');
  expect(await result).toBe('present');
});

it('refuses a transaction whose durability is not actually strict', async () => {
  const { tx, store, cursor, result } = wire(retain, 'relaxed');
  cursor.onsuccess?.();
  tx.onabort?.();
  expect(store.add).not.toHaveBeenCalled();
  expect(await result).toBe('unsupported');
});

it('rejects expired consent at the actual enqueue boundary', async () => {
  const { tx, store, cursor, result } = wire({ ...retain, consentCurrent: () => false });
  cursor.onsuccess?.();
  tx.oncomplete?.();
  expect(store.add).not.toHaveBeenCalled();
  expect(await result).toBe('consent-invalid');
});

it.each(['timeout', 'versionchange'])(
  'confirmed pre-write %s fences a late cursor',
  async trigger => {
    const { result, db, tx, cursor, store } = wire();
    if (trigger === 'timeout') await vi.advanceTimersByTimeAsync(20);
    else db.onversionchange?.();
    cursor.onsuccess?.();
    expect(store.add).not.toHaveBeenCalled();
    expect(tx.abort).toHaveBeenCalledOnce();
    tx.onabort?.();
    expect(await result).toBe(trigger === 'timeout' ? 'timed-out' : 'version-changed');
  }
);

it.each(['QuotaExceededError', 'AbortError'])(
  'waits for terminal abort after %s with no retry',
  async name => {
    const { result, tx, cursor, store, writeRequest } = wire();
    cursor.onsuccess?.();
    const settled = vi.fn();
    void result.then(settled);
    writeRequest.error = fault(name);
    writeRequest.onerror?.();
    await Promise.resolve();
    expect(settled).not.toHaveBeenCalled();
    expect(tx.abort).toHaveBeenCalledOnce();
    tx.onabort?.();
    expect(await result).toBe(name === 'QuotaExceededError' ? 'quota-exceeded' : 'aborted');
    expect(store.add).toHaveBeenCalledOnce();
  }
);

it.each([retain, forget])(
  'no retry or early exclusion release when $kind has an unknown outcome',
  async operation => {
    const release = tryAcquireChatGptLocalMutationFlight()!;
    try {
      const { result, tx, cursor, seen, store } = wire(operation, 'strict', release);
      if (operation.kind === 'forget') seen();
      cursor.onsuccess?.();
      tx.abort.mockImplementation(() => {
        throw fault('InvalidStateError');
      });
      await vi.advanceTimersByTimeAsync(270);
      expect(await result).toBe('outcome-unknown');
      expect(tryAcquireChatGptLocalMutationFlight()).toBeUndefined();
      expect(operation.kind === 'forget' ? store.delete : store.add).toHaveBeenCalledOnce();
      tx.oncomplete?.();
      expect(await result).toBe('outcome-unknown');
      const later = tryAcquireChatGptLocalMutationFlight();
      expect(later).toBeTypeOf('function');
      later?.();
    } finally {
      release();
    }
  }
);
