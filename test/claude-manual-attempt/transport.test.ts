// @vitest-environment node
import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { ARCHIVE_STAGE_CHUNK_BYTES as chunk } from '../../src/lib/archive-stage-contract';
import { deferred } from '../background/claude-list-fixture';
import type { ManualGrant, Descriptor } from '../../src/lib/claude-manual-private';

const ports = vi.hoisted(() => ({
  begin: vi.fn(),
  append: vi.fn(),
  seal: vi.fn(),
  abort: vi.fn(),
  generic: vi.fn(),
}));
vi.mock('../../src/background/archive-stage-handlers', async imp => ({
  ...(await imp<object>()),
  beginArchiveStage: (...args: unknown[]) => ports.begin(...args),
  appendArchiveStage: (...args: unknown[]) => ports.append(...args),
  sealArchiveStage: (...args: unknown[]) => ports.seal(...args),
  abortArchiveStage: (...args: unknown[]) => ports.abort(...args),
  handleArchiveStageMessage: (...args: unknown[]) => ports.generic(...args),
}));
const source = {
    tabId: 5,
    windowId: 4,
    url: 'https://claude.ai/chat/11111111-1111-4111-8111-111111111111',
  },
  doc = 'synthetic-document';
const stageId = 'archive-stage-' + 'Z'.repeat(32),
  otherId = 'archive-stage-' + 'X'.repeat(32);
const grant: ManualGrant = {
  operationId: 'operation-' + crypto.randomUUID(),
  attemptId: 'attempt-' + crypto.randomUUID(),
  captureId: 'capture-claude-' + crypto.randomUUID(),
  generation: crypto.randomUUID(),
};
const sender = () =>
  ({
    id: chrome.runtime.id,
    url: source.url,
    origin: 'https://claude.ai',
    documentId: doc,
    frameId: 0,
    documentLifecycle: 'active',
    tab: { id: 5, windowId: 4, url: source.url },
  }) as chrome.runtime.MessageSender;
let listener: (m: unknown, s: chrome.runtime.MessageSender, send: (r: unknown) => void) => unknown;
function deliver(m: unknown, s = sender()) {
  return new Promise<unknown>((resolve, reject) => {
    try {
      listener(m, s, resolve);
    } catch (e) {
      reject(e);
    }
  });
}
async function worker() {
  vi.mocked(chrome.runtime.onMessage.addListener).mockImplementation(l => {
    listener = l;
  });
  vi.resetModules();
  await import('../../src/background/service-worker');
  return (await import('../../src/background/claude-manual-transport')).workerManualAuthority;
}
beforeEach(() => {
  vi.clearAllMocks();
  ports.begin.mockImplementation(async (_d, allocated) => {
    allocated(stageId);
    return stageId;
  });
  ports.append.mockResolvedValue(true);
  ports.seal.mockResolvedValue(true);
  ports.abort.mockResolvedValue(true);
});
afterEach(() => vi.restoreAllMocks());
const msg = (step: string, payload: object = {}, g = grant) => ({
  action: 'claudeManualStage',
  step,
  grant: g,
  ...payload,
});
const guard = (g = grant) => ({ action: 'claudeManualBeforeDetail', grant: g });
const descriptor = (kind: 'raw' | 'canonical', hash = '1'.repeat(64)): Descriptor => ({
  kind,
  byteLength: (kind === 'raw' ? 16 : 32) * 1024 * 1024 + 1,
  sha256: hash,
  relativePath: kind === 'raw' ? 'responses/conversation.json' : 'canonical/liska-thread-1.json',
});
it.each(['raw', 'canonical'] as const)(
  'registered SW route > ordinary %s threshold permits only sequential exact bytes, same last retry, matching seal',
  async kind => {
    const a = await worker(),
      verify = vi.fn(async () => {}),
      run = a.open(grant, source, doc, verify, new AbortController().signal);
    expect(await deliver(guard())).toEqual({ allowed: true });
    expect(await deliver(guard())).toEqual({ allowed: false });
    expect(run.endDetail()).toBe(true);
    const block = Buffer.alloc(chunk, 23),
      last = Buffer.from([7]),
      hash = createHash('sha256'),
      outputHash = createHash('sha256');
    const count = (descriptor(kind).byteLength - 1) / chunk;
    for (let i = 0; i < count; i++) hash.update(block);
    const d = descriptor(kind, hash.update(last).digest('hex'));
    ports.append.mockImplementation(async (_id, _offset, chunkBase64) => {
      outputHash.update(Buffer.from(chunkBase64, 'base64'));
      return true;
    });
    ports.seal.mockImplementation(async (_id, v) => outputHash.digest('hex') === v.sha256);
    const begin = msg('begin', { descriptor: d }),
      seal = msg('seal', { descriptor: d, stageId });
    const encoded = block.toString('base64');
    const append = (offset: number, chunkBase64 = encoded) =>
      msg('append', { kind, stageId, offset, chunkBase64 });
    expect(await deliver(begin)).toEqual({ success: false });
    run.take(d);
    for (const forged of [
      { ...begin, exportOperationId: crypto.randomUUID() },
      msg('begin', { descriptor: { ...d, byteLength: 9 } }),
      msg('begin', { descriptor: { ...d, sha256: '0'.repeat(64) } }),
    ])
      expect(await deliver(forged)).toEqual({ success: false });
    for (const s of [
      { ...sender(), id: 'foreign' },
      { ...sender(), frameId: 1 },
      { ...sender(), documentId: 'other-doc' },
      { ...sender(), documentLifecycle: 'cached' },
      { ...sender(), tab: { ...sender().tab!, windowId: 14 } },
      { ...sender(), url: source.url + '?x' },
    ])
      expect(await deliver(begin, s)).toEqual({ success: false });
    expect(ports.begin).not.toHaveBeenCalled();
    expect(verify).toHaveBeenCalledTimes(1); // Detail guard only; rejected messages had no effects.
    expect(await deliver(begin)).toEqual({ success: true, stageId });
    expect(await deliver(begin)).toEqual({ success: true, stageId });
    expect(ports.begin).toHaveBeenCalledOnce();
    expect(verify).toHaveBeenCalledTimes(2); // Identical re-ack did not reissue any browser work.
    for (const forged of [
      append(1),
      append(0, 'A='),
      append(-0),
      append(0, 'AQ=='),
      { ...append(0), stageId: otherId },
      { ...append(0), kind: 'manifest' },
      seal,
    ])
      expect(await deliver(forged)).toEqual({ success: false });
    expect(ports.append).not.toHaveBeenCalled();
    // A normal export token is not a manual generation and cannot append to this private stage.
    const ordinary = await deliver({
      action: 'appendStagedArchiveArtifact',
      source: 'claude',
      stageId,
      offset: 0,
      chunkBase64: 'AQ==',
      exportOperationId: 'export-' + crypto.randomUUID(),
    });
    expect(ordinary).not.toMatchObject({ success: true });
    expect(ports.generic).not.toHaveBeenCalled();
    for (let i = 0; i < count; i++) {
      expect(await deliver(append(i * chunk))).toEqual({ success: true });
      if (!i) {
        expect(await deliver(append(0))).toEqual({ success: true });
        expect(await deliver(append(0, Buffer.alloc(chunk, 19).toString('base64')))).toEqual({
          success: false,
        });
      }
    }
    expect(await deliver(append(count * chunk, last.toString('base64')))).toEqual({
      success: true,
    });
    expect(ports.append).toHaveBeenCalledTimes(count + 1);
    expect(await deliver(seal)).toEqual({ success: true });
    expect(await deliver(seal)).toEqual({ success: true });
    expect(ports.seal).toHaveBeenCalledOnce();
    expect(
      run.endTake(d, { ...d, transport: 'staged', stageId, mediaType: 'application/json' })
    ).toBe(true);
    expect(await deliver(begin)).toEqual({ success: false });
    await a.close(run);
    expect(ports.abort).toHaveBeenCalledExactlyOnceWith(stageId);
  }
);
it('another generation/worker cannot adopt a partial stage, canceling settles an in-flight append before cleanup', async () => {
  const a = await worker(),
    controller = new AbortController(),
    run = a.open(grant, source, doc, async () => {}, controller.signal);
  const d = descriptor('raw');
  expect(() => run.take(d)).toThrow();
  expect(await deliver(guard())).toEqual({ allowed: true });
  run.endDetail();
  run.take(d);
  const begin = msg('begin', { descriptor: d });
  expect(await deliver({ ...begin, grant: { ...grant, generation: crypto.randomUUID() } })).toEqual(
    { success: false }
  );
  expect(await deliver(begin)).toEqual({ success: true, stageId });
  const b = deferred<boolean>(),
    issued = deferred<void>();
  ports.append.mockImplementationOnce(() => {
    issued.resolve();
    return b.promise;
  });
  const append = msg('append', {
    stageId,
    kind: 'raw',
    offset: 0,
    chunkBase64: Buffer.alloc(chunk).toString('base64'),
  });
  const pending = deliver(append);
  await issued.promise;
  expect(await deliver(append)).toEqual({ success: false });
  expect(ports.append).toHaveBeenCalledOnce();
  controller.abort();
  const release = a.close(run);
  expect(ports.abort).not.toHaveBeenCalled();
  b.resolve(true);
  expect(await pending).toEqual({ success: false });
  await release;
  expect(ports.abort).toHaveBeenCalledExactlyOnceWith(stageId);
  await worker();
  expect(await deliver(begin)).toEqual({ success: false });
  expect(await deliver(append)).toEqual({ success: false });
});
it('unknown begin/append or premature handoff never grants a staged artifact', async () => {
  const a = await worker(),
    d = descriptor('raw');
  const run = a.open(grant, source, doc, async () => {}, new AbortController().signal);
  expect(await deliver(guard())).toEqual({ allowed: true });
  run.endDetail();
  run.take(d);
  ports.begin.mockImplementationOnce(async (_d, allocated) => {
    allocated(stageId);
    return undefined;
  });
  const begin = msg('begin', { descriptor: d });
  expect(await deliver(begin)).toEqual({ success: false });
  expect(await deliver(begin)).toEqual({ success: false });
  expect(
    run.endTake(d, { ...d, transport: 'staged', stageId, mediaType: 'application/json' })
  ).toBe(false);
  await a.close(run);
  expect(ports.abort).toHaveBeenCalledExactlyOnceWith(stageId);
});
it('stale and superseded arms are never transferable to a new document, generation or detail lease', async () => {
  const a = await worker(),
    c = new AbortController(),
    wait = deferred<void>();
  const finish = a.arm('first', source, doc, () => wait.promise, c.signal);
  expect(() => a.arm('first', source, doc, async () => {}, c.signal)).toThrow();
  const other = a.arm('second', source, doc, async () => {}, c.signal);
  expect(() => a.arm('third', source, doc, async () => {}, c.signal)).toThrow();
  const echo = { action: 'claudeManualArmEcho', generation: 'first' };
  expect(await deliver({ ...echo, extra: true })).toEqual({ compatible: false });
  const late = deliver(echo);
  expect(await deliver(echo)).toEqual({ compatible: false });
  expect(finish()).toBe(false);
  wait.resolve();
  expect(await late).toEqual({ compatible: false });
  other();
  expect(await deliver(guard())).toEqual({ allowed: false });
  expect(ports.begin).not.toHaveBeenCalled();
});
it.each(['retire', 'permission'] as const)(
  'a delayed JIT check cannot grant after %s',
  async cut => {
    const a = await worker(),
      entered = deferred<void>(),
      wait = deferred<void>();
    const run = a.open(
      grant,
      source,
      doc,
      async () => {
        entered.resolve();
        await wait.promise;
        if (cut === 'permission') throw Error('private');
      },
      new AbortController().signal
    );
    const pending = deliver(guard());
    await entered.promise;
    if (cut === 'retire') await a.close(run);
    wait.resolve();
    expect(await pending).toEqual({ allowed: false });
    expect(run.endDetail()).toBe(false);
    expect(() => run.take(descriptor('raw'))).toThrow();
    expect(ports.begin).not.toHaveBeenCalled();
    await a.close(run);
  }
);
it.each(['mismatched-allocation', 'append-unknown', 'exception', 'permission'] as const)(
  'transport stops on %s and never grants an unsealed ID',
  async mode => {
    const a = await worker(),
      c = new AbortController(),
      verify = vi.fn(async () => {});
    const run = a.open(grant, source, doc, verify, c.signal);
    expect(() => a.open(grant, source, doc, verify, c.signal)).toThrow();
    expect(await deliver({ ...guard(), exportOperationId: 'other' })).toEqual({ allowed: false });
    expect(await deliver(guard())).toEqual({ allowed: true });
    expect(run.endDetail()).toBe(true);
    const d = descriptor('raw'),
      begin = msg('begin', { descriptor: d });
    run.take(d);
    expect(() => run.take(d)).toThrow();
    if (mode === 'mismatched-allocation')
      ports.begin.mockImplementationOnce(async (_d, allocated) => {
        allocated(stageId);
        return otherId;
      });
    if (mode === 'exception') ports.begin.mockRejectedValueOnce(Error('private'));
    if (mode === 'permission') verify.mockRejectedValueOnce(Error('private'));
    if (mode === 'append-unknown') {
      expect(await deliver(begin)).toEqual({ success: true, stageId });
      ports.append.mockResolvedValueOnce(false);
      const append = msg('append', {
        kind: 'raw',
        stageId,
        offset: 0,
        chunkBase64: Buffer.alloc(chunk).toString('base64'),
      });
      expect(await deliver(append)).toEqual({ success: false });
      expect(await deliver(append)).toEqual({ success: false });
      expect(ports.append).toHaveBeenCalledOnce();
    } else {
      expect(await deliver(begin)).toEqual({ success: false });
    }
    expect(
      run.endTake(d, { ...d, transport: 'staged', stageId: otherId, mediaType: 'application/json' })
    ).toBe(false);
    expect(ports.seal).not.toHaveBeenCalled();
    await a.close(run);
    await a.close(run);
    expect(ports.abort).not.toHaveBeenCalledWith(otherId);
  }
);
