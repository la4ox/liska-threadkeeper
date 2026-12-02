// @vitest-environment node
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { prepareClaude } from '../../src/account-catalog-owner/codec';
import { SAME_SLOT } from '../../src/lib/slot-preview-contract';
import { openSlotOwners, savePausedBaseline } from '../../src/slot-execution-owner';
import { SLOT_OWNER_DATABASE, STORE } from '../../src/slot-execution-owner/database';
import { openRaw, makeInput, terminal, snapshot } from '../account-catalog-owner/fixture';
import { asText, twelveHolds } from '../slot-preview/fixture';
afterEach(() => vi.restoreAllMocks());
const inputs = (i: number, text: string) => {
  const owner = prepareClaude(makeInput(i, 0, 12)).owner.value;
  return [owner, owner.slotId, SAME_SLOT, text] as const;
};
it.each(['quota', 'abort', 'lost-complete', 'lost-abort'] as const)(
  'does not retry after %s; settles from the terminal event or fences unknown',
  async mode => {
    const indexedDB = new IDBFactory(),
      options = { indexedDB, timeoutMs: 100 },
      text = asText(await twelveHolds());
    await savePausedBaseline(options, ...inputs(0, text));
    const db = await openSlotOwners(options),
      ctrl = new AbortController();
    const original = IDBObjectStore.prototype.add;
    let terminalEvent: Promise<string> | undefined;
    const add = vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function (
      this: IDBObjectStore,
      value,
      key
    ) {
      const tx = this.transaction;
      terminalEvent = terminal(tx);
      if (mode === 'quota') throw new DOMException('PRIVATE', 'QuotaExceededError');
      const req = original.call(this, value, key);
      req.addEventListener(
        'success',
        () => {
          if (mode === 'lost-complete') tx.oncomplete = null;
          else {
            if (mode === 'lost-abort') tx.onabort = null;
            ctrl.abort();
          }
        },
        { once: true }
      );
      return req;
    });
    await expect(db.insertOrReconcile(...inputs(1, text), ctrl.signal)).rejects.toMatchObject({
      code:
        mode === 'quota'
          ? 'quota-exceeded'
          : mode === 'abort'
            ? 'transaction-aborted'
            : 'transaction-outcome-unknown',
    });
    expect(await terminalEvent).toBe(mode === 'lost-complete' ? 'complete' : 'abort');
    expect(add).toHaveBeenCalledTimes(1);
    if (mode.startsWith('lost'))
      await expect(db.insertOrReconcile(...inputs(0, text))).rejects.toMatchObject({
        code: 'transaction-outcome-unknown',
      });
    await db.close();
    add.mockRestore();
    expect((await savePausedBaseline(options, ...inputs(1, text))).kind).toBe(
      mode === 'lost-complete' ? 'already-created' : 'created'
    );
  }
);
describe('schema and rollback isolation', () => {
  it.each(['version', 'wrong-store', 'index', 'auto-increment'])(
    'refuses %s without migration',
    async mode => {
      const indexedDB = new IDBFactory(),
        version = mode === 'version' ? 2 : 1;
      const native = await openRaw(
        indexedDB,
        version,
        db => {
          const store = db.createObjectStore(mode === 'wrong-store' ? 'preserved' : STORE, {
            autoIncrement: mode === 'auto-increment',
          });
          if (mode === 'index') store.createIndex('old', 'old');
        },
        SLOT_OWNER_DATABASE
      );
      native.close();
      await expect(
        savePausedBaseline({ indexedDB }, ...inputs(0, asText(await twelveHolds())))
      ).rejects.toMatchObject({ code: 'unsupported' });
      expect(await indexedDB.databases()).toEqual([{ name: SLOT_OWNER_DATABASE, version }]);
    }
  );
  it('rejects a blocked open, aborts late upgrade and closes late success', async () => {
    const abort = vi.fn(),
      close = vi.fn(),
      createObjectStore = vi.fn();
    const req = {
      transaction: { abort },
      result: { close, createObjectStore, objectStoreNames: [] },
    } as unknown as IDBOpenDBRequest;
    const open = vi.fn(() => req),
      options = { indexedDB: { open } as unknown as IDBFactory };
    const pending = savePausedBaseline(options, ...inputs(0, asText(await twelveHolds())));
    await vi.waitFor(() => expect(open).toHaveBeenCalledOnce());
    req.onblocked!.call(req, {} as IDBVersionChangeEvent);
    await expect(pending).rejects.toMatchObject({ code: 'open-blocked' });
    req.onupgradeneeded!.call(req, { oldVersion: 0 } as IDBVersionChangeEvent);
    req.onsuccess!.call(req, {} as Event);
    expect(abort).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    expect(createObjectStore).not.toHaveBeenCalled();
  });
  it('never opens, mutates or versions other owner DBs', async () => {
    const indexedDB = new IDBFactory(),
      names = [
        'liska-account-catalog-owner-v1',
        'liska-baseline-owner-v1',
        'liska-baseline-owner-v2',
        'liska-claude-account-baseline-owner-v1',
      ];
    for (const name of names) {
      const native = await openRaw(indexedDB, 1, db => db.createObjectStore('old'), name),
        tx = native.transaction('old', 'readwrite');
      tx.objectStore('old').add(new Uint8Array([7, 0, 255]), 'k');
      await terminal(tx);
      native.close();
    }
    const before = await Promise.all(names.map(n => snapshot(indexedDB, ['old'], n)));
    const open = vi.spyOn(indexedDB, 'open');
    await savePausedBaseline({ indexedDB }, ...inputs(0, asText(await twelveHolds())));
    const db = await openSlotOwners({ indexedDB });
    await db.close();
    expect(open.mock.calls).toEqual(Array(2).fill([SLOT_OWNER_DATABASE, 1]));
    expect(await Promise.all(names.map(n => snapshot(indexedDB, ['old'], n)))).toEqual(before);
  });
});
