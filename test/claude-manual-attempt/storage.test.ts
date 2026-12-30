// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { setup } from './fixture';
import {
  advanceAttempt,
  inspectAttempt,
  reserveAttempt,
  ATTEMPT_CAPACITY,
} from '../../src/claude-manual-attempt/storage';
import {
  ATTEMPT_DB,
  ATTEMPT_STORE,
  openStore,
  runStore,
} from '../../src/claude-manual-attempt/database';
import {
  decodeAttempt,
  keyFor,
  initial,
  validPrepared,
  type Attempt,
} from '../../src/claude-manual-attempt/codec';
import { readManualSource } from '../../src/claude-manual-attempt/source';
import { openRaw, terminal } from '../account-catalog-owner/fixture';
import { deriveClaudeResponseScopeKey } from '../../src/lib/claude-response-scope';
import { hashText } from '../../src/claude-manual-attempt/source';
const plan = '7'.repeat(64);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function start() {
  const t = await setup(),
    source = await readManualSource(t.factory, t.owner.slotId, t.id),
    binding = source.binding!;
  return {
    ...t,
    binding,
    source,
    reserve: (prior?: Attempt | null) => reserveAttempt(t.factory, binding, plan, undefined, prior),
  };
}
it('uses exactly the historical scope recipe with a validated fresh header pair', async () => {
  const org = '12345678-1234-4321-a321-123456789abc',
    workspace = 'foo-1.local';
  expect(await deriveClaudeResponseScopeKey(org, workspace)).toBe(
    'claude-list-scope/1:' +
      (await hashText(
        JSON.stringify([
          'liska-claude-account-catalog-scope/1',
          'https://claude.ai',
          'anthropic-organization-id',
          org,
          'anthropic-workspace-id',
          workspace,
        ])
      ))
  );
  for (const [o, w] of [
    [null, workspace],
    ['bad', workspace],
    [org, null],
    [org, 'too long /'],
  ])
    expect(await deriveClaudeResponseScopeKey(o, w)).toBeNull();
});
it('strict race, stale tokens and wrong owner tuple cannot consume; reopen resumes only a previously observed reservation', async () => {
  const t = await start();
  const [a, b] = await Promise.all([t.reserve(), t.reserve()]);
  const r = (a ?? b)!;
  for (const kind of ['scope-stopped', 'begin-write', 'verified', 'partial', 'unknown'] as const)
    expect(await advanceAttempt(t.factory, r, { kind })).toBeNull();
  expect(
    await advanceAttempt(t.factory, r, { kind: 'prepared', snapshot: t.prep(r.captureId) })
  ).toBeNull();
  expect([a, b].filter(Boolean)).toHaveLength(1);
  expect(await t.reserve()).toBeNull();
  expect(await t.reserve(r)).toEqual(r);
  const issued = (await advanceAttempt(t.factory, r, { kind: 'issue' }))!;
  expect(await advanceAttempt(t.factory, r, { kind: 'issue' })).toBeNull();
  expect(
    await advanceAttempt(
      t.factory,
      { ...issued, attemptId: 'attempt-' + crypto.randomUUID() },
      { kind: 'unknown' }
    )
  ).toBeNull();
  for (const field of ['slotId', 'scopeKey', 'collectionId', 'seedDigest'] as const) {
    const modified = { ...issued.binding, [field]: issued.binding[field].replace(/.$/u, 'f') };
    expect(
      await advanceAttempt(t.factory, { ...issued, binding: modified }, { kind: 'unknown' })
    ).toBeNull();
  }
  const fenced = (await advanceAttempt(t.factory, issued, { kind: 'unknown' }))!;
  expect(fenced).toMatchObject({
    phase: 'unknown',
    captureId: r.captureId,
    operationId: r.operationId,
    attemptId: r.attemptId,
    charge: 1,
  });
  expect(await advanceAttempt(t.factory, issued, { kind: 'scope-stopped' })).toBeNull();
  expect(await advanceAttempt(t.factory, fenced, { kind: 'issue' })).toBeNull();
  const other = {
    ...t.binding,
    conversationId: t.id.replace(/a$/u, 'b'),
    conversationKey: 'liska-conversation-key/1:' + '8'.repeat(64),
  } as typeof t.binding;
  expect(await reserveAttempt(t.factory, other, plan)).toBeNull();
  expect(await t.reserve(fenced)).toBeNull();
});
it('a different slot cannot see or claim an outstanding reservation even for exactly the same conversation', async () => {
  const t = await start(),
    reserved = await t.reserve();
  const other = await setup(false, 10, t.factory, 1, 1);
  for (const cmd of ['inspect', 'start', 'recover'] as const)
    expect(await other.run(cmd)).toMatchObject({ state: 'stopped', charged: 0 });
  expect(other.arm).not.toHaveBeenCalled();
  expect(other.send).not.toHaveBeenCalled();
  expect(await inspectAttempt(t.factory, t.source.identity)).toEqual(reserved);
});
it.each([
  'reservation',
  'issued',
  'provider-response',
  'before-write',
  'after-sink',
  'evidence',
] as const)(
  'restart at %s is read-only, preserves IDs and lifetime charge, never guesses delivery',
  async cut => {
    const t = await start();
    let a = (await t.reserve())!;
    const { attemptId, captureId, operationId } = a;
    const snap = t.prep(captureId);
    if (cut !== 'reservation') a = (await advanceAttempt(t.factory, a, { kind: 'issue' }))!;
    if (['before-write', 'after-sink', 'evidence'].includes(cut))
      a = (await advanceAttempt(t.factory, a, { kind: 'prepared', snapshot: snap }))!;
    if (['after-sink', 'evidence'].includes(cut))
      a = (await advanceAttempt(t.factory, a, { kind: 'begin-write' }))!;
    if (cut === 'evidence') a = (await advanceAttempt(t.factory, a, { kind: 'verified' }))!;
    const inspected = await t.run('inspect');
    // The test reservation was created with a different destination-plan digest.
    expect(inspected.state).toBe(cut === 'reservation' ? 'destination-unverified' : 'unknown');
    expect(inspected.verifiedArtifacts).toBe(cut === 'evidence' ? 1 : 0);
    expect((await inspectAttempt(t.factory, t.source.identity))!.phase).toBe(a.phase);
    expect((await t.run('recover')).state).toBe(inspected.state);
    expect(t.send).not.toHaveBeenCalled();
    expect(t.write).not.toHaveBeenCalled();
    const current = await inspectAttempt(t.factory, t.source.identity);
    expect(current).toMatchObject({ attemptId, captureId, operationId, charge: 1 });
    if (cut !== 'reservation') {
      expect(await advanceAttempt(t.factory, a, { kind: 'prepared', snapshot: snap })).toBeNull();
      expect(await t.run('start')).toEqual(inspected);
    } else {
      // Different destination configuration cannot adopt a paused reservation.
      expect((await t.run('start')).state).toBe('destination-unverified');
      expect(t.arm).not.toHaveBeenCalled();
      expect(await t.reserve(current)).toEqual(a);
    }
  }
);
it('at capacity existing state remains inspectable but no eviction, overwrite or mint on existing-key reconciliation', async () => {
  const t = await start(),
    r = (await t.reserve())!;
  const db = await openRaw(t.factory, 1, undefined, ATTEMPT_DB),
    tx = db.transaction(ATTEMPT_STORE, 'readwrite');
  for (let i = 1; i < ATTEMPT_CAPACITY; i++) {
    const b = { ...t.binding, slotId: 'account-slot/1:' + i.toString(16).padStart(32, '0') };
    const a = { ...initial(b, plan), phase: 'unknown', revision: 2 };
    tx.objectStore(ATTEMPT_STORE).add(JSON.stringify(a), keyFor(b));
  }
  await terminal(tx);
  db.close();
  expect(await t.reserve(r)).toEqual(r);
  const issued = (await advanceAttempt(t.factory, r, { kind: 'issue' }))!;
  await advanceAttempt(t.factory, issued, { kind: 'scope-stopped' });
  const next = { ...t.binding, slotId: 'account-slot/1:' + 'e'.repeat(32) };
  expect(await reserveAttempt(t.factory, next, plan)).toBeNull();
  expect(await inspectAttempt(t.factory, next)).toBeNull();
});
it('strict private codec refuses physically displaced, malformed, inconsistent or over-budget records', async () => {
  const t = await start(),
    a = (await t.reserve())!,
    key = keyFor(t.binding);
  const snap = t.prep(a.captureId);
  for (const invalid of [
    null,
    'x'.repeat(8193),
    '{',
    JSON.stringify({ ...a, extra: true }),
    JSON.stringify({ ...a, charge: 0 }),
    JSON.stringify({ ...a, binding: { ...a.binding, basis: 'candidate' } }),
    JSON.stringify({ ...a, operationId: 'x' }),
    JSON.stringify({ ...a, prepared: snap }),
    JSON.stringify({ ...a, phase: 'unknown' }),
    JSON.stringify({ ...a, revision: 14 }),
    JSON.stringify({ ...a, phase: 'confirmed', revision: 2 }),
    JSON.stringify({ ...a, phase: 'confirmed', revision: 3, prepared: snap }),
    JSON.stringify({
      ...a,
      phase: 'prepared',
      revision: 3,
      prepared: snap,
      readbacks: [{ kind: 'byte-readback-sha256', sha256: plan, byteLength: 41 }],
    }),
  ])
    expect(() => decodeAttempt(invalid, key)).toThrow();
  expect(() => decodeAttempt(JSON.stringify(a), key.slice(1))).toThrow();
  for (const invalid of [
    { ...snap, shape: 'empty' },
    { ...snap, shape: 'other' },
    { ...snap, capturedAt: '2026-02-31T00:00:00.000Z' },
    { ...snap, captureId: 'wrong' },
    { ...snap, artifacts: [snap.artifacts[1], snap.artifacts[0]] },
    {
      ...snap,
      artifacts: [{ ...snap.artifacts[0], relativePath: '../raw' }, ...snap.artifacts.slice(1)],
    },
  ])
    expect(validPrepared(invalid, a.captureId)).toBe(false);
});
it('optional existing-only rejects wrong schema/version, foreign write authority and aborted transactions', async () => {
  const f = new IDBFactory();
  expect(await openStore(f, ATTEMPT_DB, ATTEMPT_STORE)).toBeNull();
  expect(await f.databases()).toEqual([]);
  await expect(openStore(f, 'foreign', 'foreign', true)).rejects.toThrow();
  const foreign = await openRaw(f, 1, d => d.createObjectStore('foreign'), 'foreign');
  await expect(runStore(foreign, 'foreign', 'readwrite', () => {})).rejects.toThrow();
  const wrong = await openRaw(f, 1, d => d.createObjectStore('wrong'), ATTEMPT_DB);
  wrong.close();
  await expect(openStore(f, ATTEMPT_DB, ATTEMPT_STORE)).rejects.toThrow();
  const newer = await openRaw(f, 2, undefined, ATTEMPT_DB);
  newer.close();
  await expect(openStore(f, ATTEMPT_DB, ATTEMPT_STORE)).rejects.toThrow();
  const fresh = new IDBFactory();
  const db = (await openStore(fresh, ATTEMPT_DB, ATTEMPT_STORE, true))!;
  const c = new AbortController();
  c.abort();
  await expect(runStore(db, ATTEMPT_STORE, 'readwrite', () => {}, c.signal)).rejects.toThrow();
});
