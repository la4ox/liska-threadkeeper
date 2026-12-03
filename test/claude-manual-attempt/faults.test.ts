// @vitest-environment node
import { afterEach, it, vi, expect } from 'vitest';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { setup } from './fixture';
import {
  ATTEMPT_DB,
  ATTEMPT_STORE,
  openStore,
  runStore,
} from '../../src/claude-manual-attempt/database';
import { terminal, openRaw } from '../account-catalog-owner/fixture';
import { deferred } from '../background/claude-list-fixture';
import {
  advanceAttempt,
  inspectAttempt,
  reserveAttempt,
} from '../../src/claude-manual-attempt/storage';
import { readManualSource } from '../../src/claude-manual-attempt/source';
import { readManualReceipt } from '../../src/lib/claude-manual-contract';
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it.each(['abort', 'lost-abort', 'lost-complete'] as const)(
  'Recover %s retains the observed charge and verified prefix without dispatch',
  async cut => {
    const t = await setup(),
      source = await readManualSource(t.factory, t.owner.slotId, t.id);
    let a = (await reserveAttempt(t.factory, source.binding!, '7'.repeat(64)))!;
    a = (await advanceAttempt(t.factory, a, { kind: 'issue' }))!;
    a = (await advanceAttempt(t.factory, a, { kind: 'prepared', snapshot: t.prep(a.captureId) }))!;
    a = (await advanceAttempt(t.factory, a, { kind: 'begin-write' }))!;
    const before = (await advanceAttempt(t.factory, a, { kind: 'verified' }))!;
    expect(before).toMatchObject({
      phase: 'prepared',
      charge: 1,
      readbacks: [{ kind: 'byte-readback-sha256' }],
    });
    const inventory = await t.factory.databases(),
      didEnd = deferred<string>();
    const add = vi.spyOn(IDBObjectStore.prototype, 'add'),
      nativePut = IDBObjectStore.prototype.put;
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      value,
      key
    ) {
      const req = nativePut.call(this, value, key);
      if (this.name === ATTEMPT_STORE && cut === 'lost-complete') {
        const tx = this.transaction;
        req.addEventListener(
          'success',
          () => {
            tx.oncomplete = null;
          },
          { once: true }
        );
        void terminal(tx).then(didEnd.resolve);
      }
      return req;
    });
    const cursor = IDBObjectStore.prototype.openCursor;
    vi.spyOn(IDBObjectStore.prototype, 'openCursor').mockImplementation(function (
      this: IDBObjectStore,
      ...args
    ) {
      const req = cursor.call(this, ...args),
        tx = this.transaction;
      if (cut !== 'lost-complete' && this.name === ATTEMPT_STORE && tx.mode === 'readwrite') {
        void terminal(tx).then(didEnd.resolve);
        req.addEventListener(
          'success',
          event => {
            event.stopImmediatePropagation();
            if (cut === 'lost-abort') tx.onabort = null;
            tx.abort();
          },
          { once: true }
        );
      }
      return req;
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const work = t.run('recover');
    expect(await didEnd.promise).toBe(cut === 'lost-complete' ? 'complete' : 'abort');
    await vi.advanceTimersByTimeAsync(10_010);
    const result = await work;
    expect(result).toMatchObject({ state: 'unknown', charged: 1, verifiedArtifacts: 1 });
    expect(readManualReceipt(result)).toEqual(result);
    vi.useRealTimers();
    expect(await inspectAttempt(t.factory, source.identity)).toEqual(
      cut === 'lost-complete'
        ? { ...before, phase: 'unknown', revision: before.revision + 1 }
        : before
    );
    expect(await t.factory.databases()).toEqual(inventory);
    expect(add).not.toHaveBeenCalled();
    expect(put).toHaveBeenCalledTimes(cut === 'lost-complete' ? 1 : 0);
    for (const noEffect of [t.arm, t.send, t.write, t.disarm])
      expect(noEffect).not.toHaveBeenCalled();
  }
);
it.each(['reservation', 'issued', 'prepared', 'writing', 'confirmed'] as const)(
  'actual commit with a lost terminal receipt at %s: independent reopen observes truth, never resends',
  async cut => {
    const t = await setup();
    const didCommit = deferred<void>();
    const method = cut === 'reservation' ? 'add' : 'put',
      fn = IDBObjectStore.prototype[method];
    const spy = vi.spyOn(IDBObjectStore.prototype, method).mockImplementation(function (
      this: IDBObjectStore,
      value,
      key
    ) {
      const request = fn.call(this, value, key);
      if (
        this.name === ATTEMPT_STORE &&
        JSON.parse(value).phase === (cut === 'reservation' ? 'reserved' : cut)
      ) {
        const tx = this.transaction;
        request.addEventListener(
          'success',
          () => {
            tx.oncomplete = null;
          },
          { once: true }
        );
        void terminal(tx).then(() => didCommit.resolve());
      }
      return request;
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const work = t.run('start');
    await didCommit.promise;
    await vi.advanceTimersByTimeAsync(10_010);
    expect(await work).toMatchObject({ state: 'unknown', charged: cut === 'reservation' ? 0 : 1 });
    vi.useRealTimers();
    spy.mockRestore();
    const reopened = await t.run('inspect');
    expect(reopened.state).toBe(
      cut === 'reservation' ? 'reserved' : cut === 'confirmed' ? 'confirmed' : 'unknown'
    );
    const count = t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualPrepare').length;
    expect(count).toBe(cut === 'reservation' || cut === 'issued' ? 0 : 1);
    if (cut === 'reservation') expect((await t.run('start')).state).toBe('confirmed');
    else {
      expect((await t.run('start')).state).toBe(reopened.state);
      expect(
        t.send.mock.calls.filter(([, , m]) => m.action === 'claudeManualPrepare')
      ).toHaveLength(count);
    }
  }
);
it('quota or duplicate abort is not a receipt; late open after blocked/timeout cannot create or keep a handle', async () => {
  const f = new IDBFactory(),
    db = (await openStore(f, ATTEMPT_DB, ATTEMPT_STORE, true))!;
  await runStore(db, ATTEMPT_STORE, 'readwrite', ({ store, request, finish }) =>
    request(store.add('x', 'k'), () => finish(true))
  );
  const again = (await openStore(f, ATTEMPT_DB, ATTEMPT_STORE))!;
  await expect(
    runStore(again, ATTEMPT_STORE, 'readwrite', ({ store, request, finish }) =>
      request(store.add('y', 'k'), () => finish(true))
    )
  ).rejects.toThrow();
  const q = (await openStore(f, ATTEMPT_DB, ATTEMPT_STORE))!;
  await expect(
    runStore(q, ATTEMPT_STORE, 'readwrite', () => {
      throw new DOMException('private', 'QuotaExceededError');
    })
  ).rejects.toThrow();
  const r = {
    result: { objectStoreNames: [], createObjectStore: vi.fn(), close: vi.fn() },
    transaction: { abort: vi.fn() },
  } as never as IDBOpenDBRequest;
  const pending = openStore({ open: () => r } as never, ATTEMPT_DB, ATTEMPT_STORE, true);
  r.onblocked!.call(r, {} as never);
  await expect(pending).rejects.toThrow();
  r.onupgradeneeded!.call(r, { oldVersion: 0 } as never);
  r.onsuccess!.call(r, {} as never);
  expect(r.result.createObjectStore).not.toHaveBeenCalled();
  expect(r.result.close).toHaveBeenCalledOnce();
});
it('unsupported keyPath and indices are rejected without repair', async () => {
  const f = new IDBFactory();
  const old = await openRaw(
    f,
    1,
    d => d.createObjectStore(ATTEMPT_STORE, { keyPath: 'key' }),
    ATTEMPT_DB
  );
  old.close();
  await expect(openStore(f, ATTEMPT_DB, ATTEMPT_STORE)).rejects.toThrow();
});
