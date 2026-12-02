// @vitest-environment node
import { IDBFactory, IDBDatabase } from 'fake-indexeddb';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { openAccountCatalog } from '../../src/account-catalog-owner';
import { openSelectedSlotReader } from '../../src/account-catalog-owner/selected-reader';
import { collectClaudeAccountCatalog } from '../../src/background/claude-account-collector';
import { checkClaudeUpdates } from '../../src/background/claude-update-check';
import { probeClaudeListsInActiveTab } from '../../src/background/claude-list-probe';
import { savePausedBaseline } from '../../src/slot-execution-owner';
import { openPausedReader } from '../../src/slot-execution-owner/reader';
import { SLOT_OWNER_DATABASE, STORE } from '../../src/slot-execution-owner/database';
import { SAME_SLOT } from '../../src/lib/slot-preview-contract';
import { snapshotUpdateReceipt, updateReceipt } from '../../src/lib/claude-update-check-contract';
import { asText, evidence } from '../slot-preview/fixture';
import { snapshot, openRaw, terminal } from '../account-catalog-owner/fixture';
import { deferred, harness, id, list, newSlot, reply, row, workspace } from './claude-list-fixture';

const uuid = (i: number) => id.slice(0, -2) + i.toString().padStart(2, '0');
const before = [
  row,
  { ...row, uuid: uuid(2) },
  { ...row, uuid: uuid(3) },
  { ...row, uuid: uuid(4) },
];
const after = [
  row,
  { ...before[1], updated_at: 'other token' },
  { uuid: uuid(3), is_archived: false },
  { ...row, uuid: uuid(5) },
];
const counts = {
  baseline: 4,
  observed: 4,
  same: 1,
  changed: 1,
  incomparable: 1,
  new: 1,
  notObserved: 1,
};
const complete = { dispatch: 2, page: 2 };
const allRows = async (db: IDBFactory) => [
  await snapshot(db),
  await snapshot(db, [STORE], SLOT_OWNER_DATABASE),
];
async function setup(save = true) {
  const h = harness(),
    indexedDB = new IDBFactory();
  const options = { indexedDB };
  h.fetch.mockImplementation(async url =>
    reply(url, list(url.includes('archived=true') ? [] : before))
  );
  const collected = await collectClaudeAccountCatalog({
    ...h.deps,
    openCatalog: () => openAccountCatalog(options),
  });
  expect(collected.code).toBe('saved');
  const catalog = await openAccountCatalog(options);
  const [owner] = await catalog.listOwners(newSlot.slotId);
  await catalog.close();
  if (save)
    await savePausedBaseline(options, owner, newSlot.slotId, SAME_SLOT, asText(await evidence()));
  h.fetch
    .mockClear()
    .mockImplementation(async url => reply(url, list(url.includes('archived=true') ? [] : after)));
  const deps = {
    ...h.deps,
    slotId: newSlot.slotId,
    indexedDB,
    openCatalog: openSelectedSlotReader,
  };
  const run = (overrides: Partial<Parameters<typeof checkClaudeUpdates>[0]> = {}) =>
    checkClaudeUpdates({ ...deps, ...overrides });
  return { h, indexedDB, run, deps, owner };
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe('owner-bound update check', () => {
  it('observes two serial /6 pages and partitions durable targets; both databases stay byte-identical', async () => {
    const { h, indexedDB, run } = await setup();
    const rawBefore = await allRows(indexedDB);
    const modes = vi.spyOn(IDBDatabase.prototype, 'transaction');
    const gate = deferred<Response>(),
      started = deferred<string>();
    h.fetch.mockImplementationOnce(url => {
      started.resolve(url);
      return gate.promise;
    });
    const result = run();
    const active = await started.promise;
    expect(active).toContain('archived=false');
    expect(h.fetch).toHaveBeenCalledTimes(1);
    gate.resolve(reply(active, list(after)));
    expect(await result).toEqual(updateReceipt('compared', complete, counts));
    expect(snapshotUpdateReceipt(await result)).toEqual(await result);
    expect(h.fetch.mock.calls.map(([url]) => new URL(url).searchParams.get('archived'))).toEqual([
      'false',
      'true',
    ]);
    expect(modes.mock.calls.every(([, mode]) => mode === 'readonly')).toBe(true);
    expect(await allRows(indexedDB)).toEqual(rawBefore);
    expect(h.deps.operations.size).toBe(0);
  });
  it('does not initialize a missing DB, or read lists for missing or corrupt records', async () => {
    const { h, run, indexedDB, owner } = await setup(false);
    const empty = new IDBFactory();
    expect(await run({ indexedDB: empty })).toEqual(updateReceipt('baseline-unavailable'));
    expect(await empty.databases()).toEqual([]);
    expect(await run()).toEqual(updateReceipt('baseline-unavailable'));
    expect((await indexedDB.databases()).length).toBe(1);
    await savePausedBaseline(
      { indexedDB },
      owner,
      newSlot.slotId,
      SAME_SLOT,
      asText(await evidence())
    );
    const db = await openRaw(indexedDB, 1, undefined, SLOT_OWNER_DATABASE);
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(new Uint8Array([255]), [
      owner.provider,
      owner.slotId,
      owner.scopeKey,
      owner.collectionId,
    ]);
    await terminal(tx);
    db.close();
    expect(await run()).toEqual(updateReceipt('baseline-unavailable'));
    expect(h.fetch).not.toHaveBeenCalled();
  });
  it.each(['owner', 'revision', 'tuple'] as const)(
    'rejects a mismatched initial %s before observing',
    async what => {
      const { h, run } = await setup();
      const result = await run({
        openPaused: async opts => {
          const db = await openPausedReader(opts);
          return {
            close: db.close,
            read: async ref => {
              expect(Object.keys(ref).sort()).toEqual([
                'collectionId',
                'provider',
                'scopeKey',
                'slotId',
              ]);
              const r = (await db.read(ref))!;
              if (what === 'owner')
                return { ...r, sourceOwner: { ...r.sourceOwner, collectionId: 'other' } };
              if (what === 'tuple')
                return { ...r, seed: { ...r.seed, owner: { ...r.seed.owner, slotId: 'other' } } };
              return { ...r, revision: 1 as never };
            },
          };
        },
      });
      expect(result).toEqual(updateReceipt('baseline-unavailable'));
      expect(h.fetch).not.toHaveBeenCalled();
    }
  );
  it.each(['scope', 'scope-header', 'network', 'pagination'] as const)(
    'keeps confirmed transport stages but no comparison on %s',
    async fault => {
      const { h, run } = await setup();
      h.fetch.mockImplementation(async url => {
        if (fault === 'network') throw Error('private exception');
        const archived = url.includes('archived=true');
        return reply(url, list(archived ? [] : after, fault === 'pagination' && archived), {
          workspace:
            fault === 'scope'
              ? 'different-scope'
              : fault === 'scope-header' && archived
                ? null
                : workspace,
        });
      });
      const receipt = await run();
      const expected =
        fault === 'network'
          ? updateReceipt('request-failed', { dispatch: 1, page: 0 })
          : fault === 'scope'
            ? updateReceipt('scope-mismatch', complete)
            : updateReceipt(
                fault === 'pagination' ? 'archived-pagination-unsupported' : 'scope-header-missing',
                { dispatch: 2, page: 1 }
              );
      expect(snapshotUpdateReceipt(receipt)).toEqual(expected);
      expect(h.fetch).toHaveBeenCalledTimes(expected.dispatch);
    }
  );
  it.each(['owner-set', 'slot', 'source', 'revision', 'digest'] as const)(
    'suppresses success on final %s drift',
    async what => {
      const { run } = await setup();
      let accountReads = 0,
        pausedReads = 0;
      const receipt = await run({
        openCatalog: async opts => {
          const db = await openSelectedSlotReader(opts);
          return {
            close: db.close,
            read: async id => {
              const row = (await db.read(id))!;
              if (++accountReads < 2) return row;
              if (what === 'owner-set') return { ...row, owners: [...row.owners, ...row.owners] };
              if (what === 'slot') return { ...row, slot: { ...row.slot, label: 'different' } };
              return row;
            },
          };
        },
        openPaused: async opts => {
          const db = await openPausedReader(opts);
          return {
            close: db.close,
            read: async ref => {
              const r = (await db.read(ref))!;
              if (++pausedReads < 2) return r;
              if (what === 'revision') return { ...r, revision: 1 as never };
              if (what === 'source')
                return { ...r, sourceOwner: { ...r.sourceOwner, collectionId: 'other' } };
              if (what === 'digest')
                return { ...r, seed: { ...r.seed, catalogDigest: 'b'.repeat(64) } };
              return r;
            },
          };
        },
      });
      expect(receipt).toEqual(updateReceipt('baseline-changed', complete));
    }
  );
  it.each(['open', 'read', 'hash'] as const)(
    'holds the shared lock through a late %s, then cleans up exactly once',
    async what => {
      const { h, run } = await setup(),
        entered = deferred<void>(),
        gate = deferred<void>();
      const close = vi.fn();
      const pending = run({
        openCatalog: async opts => {
          const db = await openSelectedSlotReader(opts);
          if (what === 'open') {
            entered.resolve();
            await gate.promise;
          }
          return {
            close: async () => {
              close();
              await db.close();
            },
            read: async id => {
              if (what === 'read') {
                entered.resolve();
                await gate.promise;
              }
              return db.read(id);
            },
          };
        },
        sha256: async () => {
          entered.resolve();
          await gate.promise;
          return new Uint8Array(32);
        },
      });
      await entered.promise;
      h.aba();
      const result = await pending;
      expect(result).toEqual(
        updateReceipt('navigation-changed', what === 'hash' ? complete : undefined)
      );
      expect((await h.run()).code).toBe('operation-in-progress');
      expect(
        await probeClaudeListsInActiveTab({
          chromeApi: h.browser as never,
          operations: h.deps.operations,
        })
      ).toMatchObject({ code: 'operation-in-progress' });
      gate.resolve();
      await vi.waitFor(() => expect(h.deps.operations.size).toBe(0));
      expect(close).toHaveBeenCalledOnce();
      expect(h.fetch).toHaveBeenCalledTimes(what === 'hash' ? 2 : 0);
    }
  );
  it('checks the absolute deadline after a completed observation and final storage close', async () => {
    const { run } = await setup();
    let time = Date.now();
    expect(
      await run({
        now: () => time,
        openPaused: async opts => {
          const db = await openPausedReader(opts);
          return {
            read: db.read,
            close: async () => {
              await db.close();
              time += 20001;
            },
          };
        },
      })
    ).toEqual(updateReceipt('deadline-exceeded', complete));
  });
  it('cannot publish after an observed same-URL document replacement restored to the original tab', async () => {
    const { h, run } = await setup();
    const inject = h.executeScript.getMockImplementation()!;
    const result = await run({
      openPaused: async opts => {
        const db = await openPausedReader(opts);
        return {
          read: db.read,
          close: async () => {
            await db.close();
            h.executeScript.mockImplementationOnce(async i =>
              (await inject(i)).map(item => ({ ...item, documentId: 'replacement_document' }))
            );
          },
        };
      },
    });
    expect(result).toEqual(updateReceipt('document-replaced', complete));
  });
  it.each(['close', 'focus', 'document', 'sticky'] as const)(
    'never publishes comparison after %s failure',
    async what => {
      const { h, run } = await setup();
      const result = await run({
        openPaused: async opts => {
          const db = await openPausedReader(opts);
          return {
            read: db.read,
            close: async () => {
              await db.close();
              if (what === 'focus') {
                h.browser.windows.onFocusChanged.emit(99);
                h.browser.windows.onFocusChanged.emit(h.tab.windowId);
              }
              if (what === 'document') h.replaceDoc();
              if (what === 'sticky') h.aba();
              if (what === 'close' || what === 'sticky') throw Error('must not leave worker');
            },
          };
        },
      });
      const code =
        what === 'close'
          ? 'cleanup-failed'
          : what === 'document'
            ? 'source-verification-unavailable'
            : 'navigation-changed';
      expect(result).toEqual(updateReceipt(code, complete));
    }
  );
});
