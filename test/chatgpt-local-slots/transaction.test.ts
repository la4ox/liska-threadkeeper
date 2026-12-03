// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { transactLocalSlots } from '../../src/chatgpt-local-slots/transaction';

type Handler = () => void;
function wire(writable = true, cursorOpenError?: Error) {
  const request = () => ({
    error: null as DOMException | null,
    onerror: undefined as Handler | undefined,
  });
  const cursor = { ...request(), result: null, onsuccess: undefined as Handler | undefined };
  const writeRequest = request();
  const store = {
    keyPath: null,
    autoIncrement: false,
    indexNames: [],
    openCursor: () => {
      if (cursorOpenError) throw cursorOpenError;
      return cursor;
    },
    add: vi.fn(() => writeRequest),
  };
  const tx = {
    objectStore: () => store,
    durability: 'strict',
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
  const result = transactLocalSlots<string>(
    db as unknown as IDBDatabase,
    writable,
    20,
    (_rows, write) => {
      if (writable) write('add', 'test', Uint8Array.of(1));
      return 'committed';
    },
    code => code
  );
  return { db, tx, cursor, store, writeRequest, result };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('waits for transaction completion before confirming a successful write', async () => {
  const { result, cursor, store, tx, db } = wire();
  const settled = vi.fn();
  void result.then(settled);
  cursor.onsuccess?.();
  expect(store.add).toHaveBeenCalledOnce();
  await Promise.resolve();
  expect(settled).not.toHaveBeenCalled();
  tx.oncomplete?.();
  expect(await result).toBe('committed');
  expect(db.close).toHaveBeenCalledOnce();
});

it('reports timeout when the requested abort is confirmed and never queues a late write', async () => {
  const { result, cursor, store, tx } = wire();
  await vi.advanceTimersByTimeAsync(20);
  cursor.onsuccess?.();
  expect(store.add).not.toHaveBeenCalled();
  expect(tx.abort).toHaveBeenCalledOnce();
  tx.onabort?.();
  expect(await result).toBe('timed-out');
});

it('reports version change after a confirmed abort and fences pending cursor reads', async () => {
  const { result, cursor, store, tx, db } = wire(false);
  db.onversionchange?.();
  cursor.onsuccess?.();
  expect(store.add).not.toHaveBeenCalled();
  expect(tx.abort).toHaveBeenCalledOnce();
  tx.onabort?.();
  expect(await result).toBe('version-changed');
  expect(db.close).toHaveBeenCalledOnce();
});

it.each(['timeout', 'versionchange'])(
  'reports unknown after an enqueued write and missing terminal event (%s)',
  async trigger => {
    const { result, cursor, store, tx, db } = wire();
    tx.abort.mockImplementation(() => {
      throw new DOMException('may already be committed', 'InvalidStateError');
    });
    cursor.onsuccess?.();
    if (trigger === 'versionchange') db.onversionchange?.();
    else await vi.advanceTimersByTimeAsync(20);
    expect(tx.abort).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(250);
    expect(await result).toBe('outcome-unknown');
    tx.oncomplete?.();
    expect(await result).toBe('outcome-unknown');
    expect(db.close).toHaveBeenCalledOnce();
    expect(store.add).toHaveBeenCalledOnce();
  }
);

it('acknowledges completion if commit wins the timeout abort race before the receipt deadline', async () => {
  const { result, cursor, tx } = wire();
  cursor.onsuccess?.();
  await vi.advanceTimersByTimeAsync(20);
  tx.oncomplete?.();
  expect(await result).toBe('committed');
});

it('waits for a confirmed abort after an asynchronous write quota error', async () => {
  const { result, cursor, tx, writeRequest } = wire();
  const settled = vi.fn();
  void result.then(settled);
  cursor.onsuccess?.();
  writeRequest.error = new DOMException('private detail', 'QuotaExceededError');
  writeRequest.onerror?.();
  expect(tx.abort).toHaveBeenCalledOnce();
  await Promise.resolve();
  expect(settled).not.toHaveBeenCalled();
  tx.onabort?.();
  expect(await result).toBe('quota-exceeded');
});

it.each(['request error', 'cursor open error'])(
  'fences a cursor failure without scheduling a write: %s',
  async mode => {
    const fault = new DOMException('private connection detail', 'InvalidStateError');
    const { result, tx, cursor, store } = wire(
      true,
      mode === 'cursor open error' ? fault : undefined
    );
    if (mode === 'request error') {
      cursor.error = fault;
      cursor.onerror?.();
    }
    cursor.onsuccess?.();
    expect(store.add).not.toHaveBeenCalled();
    expect(tx.abort).toHaveBeenCalledOnce();
    tx.onabort?.();
    expect(await result).toBe('aborted');
  }
);

it('keeps the first stop reason when the idle connection is closed and no terminal event arrives', async () => {
  const { result, cursor, store, tx, db } = wire();
  db.onclose?.();
  db.onversionchange?.();
  cursor.onsuccess?.();
  await vi.advanceTimersByTimeAsync(250);
  expect(await result).toBe('unavailable');
  expect(tx.abort).toHaveBeenCalledOnce();
  expect(store.add).not.toHaveBeenCalled();
});

it('surfaces the transaction error when it aborts without a prior local stop', async () => {
  const { result, tx, store } = wire();
  tx.error = new DOMException('private storage detail', 'QuotaExceededError');
  tx.onabort?.();
  expect(await result).toBe('quota-exceeded');
  expect(store.add).not.toHaveBeenCalled();
});
