// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { describe, it, expect } from 'vitest';
import { prepareClaude } from '../../src/account-catalog-owner/codec';
import { SAME_SLOT } from '../../src/lib/slot-preview-contract';
import { openSlotOwners, savePausedBaseline } from '../../src/slot-execution-owner';
import { decodeRecord, LIMITS, ownerKey, recordBytes } from '../../src/slot-execution-owner/codec';
import { SLOT_OWNER_DATABASE, STORE } from '../../src/slot-execution-owner/database';
import { deriveSlotPreview } from '../../src/slot-preview/seed';
import {
  bytes,
  expectDeepFrozen,
  makeInput,
  openRaw,
  snapshot,
  terminal,
} from '../account-catalog-owner/fixture';
import { asText, evidence, twelveHolds } from '../slot-preview/fixture';

const source = (slot = 0, scope = 0, collection = 'a') =>
  prepareClaude({
    ...makeInput(slot, scope, 12),
    collectionId: 'claude-account-collection/1:' + collection.repeat(32),
  }).owner.value;
const ref = ({ provider, slotId, scopeKey, collectionId }: ReturnType<typeof source>) => ({
  provider,
  slotId,
  scopeKey,
  collectionId,
});
describe('isolated private execution owner', () => {
  it('preserves the full accepted seed and source bytes, holds, empty history and uncertainty after close/reopen', async () => {
    const indexedDB = new IDBFactory(),
      options = { indexedDB },
      owner = source(),
      text = asText(await twelveHolds());
    await expect(openSlotOwners(options)).rejects.toMatchObject({ code: 'open-failed' });
    expect(await indexedDB.databases()).toEqual([]);
    const { seed } = await deriveSlotPreview(owner, owner.slotId, SAME_SLOT, text);
    expect(await savePausedBaseline(options, owner, owner.slotId, SAME_SLOT, text)).toMatchObject({
      kind: 'created',
      view: { holds: 12, unresolved: 0 },
    });
    const db = await openSlotOwners(options);
    const stored = (await db.read(ref(owner)))!;
    expect(stored).toEqual({
      schema: 'liska-claude-slot-execution-owner/1',
      sourceOwner: owner,
      seed,
      phase: 'paused',
      revision: 0,
      accountComplete: false,
      executionAuthorized: false,
      decisions: [],
      operations: [],
    });
    expectDeepFrozen(stored);
    expect(stored.seed.targets.every(t => t.disposition === 'preserved-manual-hold')).toBe(true);
    expect(stored.sourceOwner.admission.catalog.coverage.archived).toBe('unobserved');
    const key = ownerKey(ref(owner)),
      wire = recordBytes(stored);
    expect((await snapshot(indexedDB, [STORE], SLOT_OWNER_DATABASE))[STORE]).toEqual([[key, wire]]);
    expect(await decodeRecord(wire, key)).toEqual(stored);
    const padded = new Uint8Array(wire.length + 1);
    padded.set(wire, 1);
    for (const invalid of [
      padded.subarray(1),
      new Uint8Array(LIMITS.initialBytes + 1),
      wire.buffer,
      new Uint8Array([255]),
    ])
      await expect(decodeRecord(invalid, key)).rejects.toMatchObject({ code: 'corrupt' });
    for (const mutation of [
      (r: typeof stored) => ({ ...r, seed: { ...r.seed, ownerDigest: '0'.repeat(64) } }),
      (r: typeof stored) => ({ ...r, seed: { ...r.seed, seedDigest: '0'.repeat(64) } }),
      (r: typeof stored) => ({
        ...r,
        seed: { ...r.seed, inventory: { ...r.seed.inventory, targets: [] } },
      }),
      (r: typeof stored) => ({
        ...r,
        seed: { ...r.seed, targets: r.seed.targets.map(t => ({ ...t, conversationKey: 'wrong' })) },
      }),
      (r: typeof stored) => ({
        ...r,
        seed: { ...r.seed, targets: r.seed.targets.map(t => ({ ...t, disposition: 'pending' })) },
      }),
      (r: typeof stored) => ({ ...r, operations: [{}] }),
      (r: typeof stored) => ({ ...r, accountComplete: true }),
      (r: typeof stored) => ({
        ...r,
        sourceOwner: { ...r.sourceOwner, collectionId: source(0, 0, 'b').collectionId },
      }),
    ])
      await expect(decodeRecord(bytes(mutation(stored)), key)).rejects.toMatchObject({
        code: 'corrupt',
      });
    for (const other of [source(1), source(0, 1), source(0, 0, 'c')]) {
      await expect(decodeRecord(wire, ownerKey(ref(other)))).rejects.toMatchObject({
        code: 'corrupt',
      });
      expect(await db.read(ref(other))).toBeNull();
      expect(await db.insertOrReconcile(other, other.slotId, SAME_SLOT, text)).toBe('created');
      expect((await db.read(ref(other)))?.seed.seedDigest).not.toBe(seed.seedDigest);
    }
    expect(await db.insertOrReconcile(owner, owner.slotId, SAME_SLOT, text)).toBe(
      'already-created'
    );
    await db.close();
    await expect(db.read(ref(owner))).rejects.toMatchObject({ code: 'closed' });
  });
  it('does not reconcile a noncanonical stored view, even when its visible contents match', async () => {
    const indexedDB = new IDBFactory(),
      options = { indexedDB },
      owner = source(),
      text = asText(await twelveHolds());
    await savePausedBaseline(options, owner, owner.slotId, SAME_SLOT, text);
    const db = await openSlotOwners(options),
      stored = (await db.read(ref(owner)))!,
      wire = recordBytes(stored);
    const raw = await openRaw(indexedDB, 1, undefined, SLOT_OWNER_DATABASE),
      tx = raw.transaction(STORE, 'readwrite');
    const padded = new Uint8Array(wire.length + 1);
    padded.set(wire, 1);
    tx.objectStore(STORE).put(padded.subarray(1), ownerKey(ref(owner)));
    expect(await terminal(tx)).toBe('complete');
    raw.close();
    await expect(db.read(ref(owner))).rejects.toMatchObject({ code: 'corrupt' });
    await expect(db.insertOrReconcile(owner, owner.slotId, SAME_SLOT, text)).rejects.toMatchObject({
      code: 'conflict',
    });
    await db.close();
  });
  it('serializes competing strict writes across two handles without overwriting equal or changed evidence', async () => {
    const options = { indexedDB: new IDBFactory() },
      text = asText(await twelveHolds()),
      other = asText(await evidence());
    const first = source(),
      a = source(1),
      b = source(2);
    await savePausedBaseline(options, first, first.slotId, SAME_SLOT, text);
    const left = await openSlotOwners(options),
      right = await openSlotOwners(options);
    expect(
      (
        await Promise.all(
          [left, right].map(db => db.insertOrReconcile(a, a.slotId, SAME_SLOT, text))
        )
      ).sort()
    ).toEqual(['already-created', 'created']);
    const result = await Promise.allSettled([
      left.insertOrReconcile(b, b.slotId, SAME_SLOT, text),
      right.insertOrReconcile(b, b.slotId, SAME_SLOT, other),
    ]);
    expect(result).toContainEqual({ status: 'fulfilled', value: 'created' });
    expect(result).toContainEqual({
      status: 'rejected',
      reason: expect.objectContaining({ code: 'conflict' }),
    });
    const winner = result[0].status === 'fulfilled' ? text : other;
    expect((await right.read(ref(b)))?.seed).toEqual(
      (await deriveSlotPreview(b, b.slotId, SAME_SLOT, winner)).seed
    );
    await Promise.all([left.close(), right.close()]);
  });
  it('allows exact reconciliation at capacity and refuses to insert beyond the cap', async () => {
    const indexedDB = new IDBFactory(),
      options = { indexedDB },
      a = source(),
      b = source(1),
      text = asText(await twelveHolds());
    await savePausedBaseline(options, a, a.slotId, SAME_SLOT, text);
    const raw = await openRaw(indexedDB, 1, undefined, SLOT_OWNER_DATABASE),
      tx = raw.transaction(STORE, 'readwrite');
    for (let i = 1; i < LIMITS.owners; i++)
      tx.objectStore(STORE).add(new Uint8Array([i]), ownerKey(ref(source(i + 1))));
    expect(await terminal(tx)).toBe('complete');
    raw.close();
    const db = await openSlotOwners(options);
    expect(await db.insertOrReconcile(a, a.slotId, SAME_SLOT, text)).toBe('already-created');
    await expect(db.insertOrReconcile(b, b.slotId, SAME_SLOT, text)).rejects.toMatchObject({
      code: 'capacity',
    });
    expect(await db.read(ref(b))).toBeNull();
    await db.close();
  });
});
