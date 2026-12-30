// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import {
  encodeScopeBinding,
  localScopeBinding,
} from '../../src/chatgpt-local-scope-bindings/codec';
import { runScopeBindingStore } from '../../src/chatgpt-local-scope-bindings/registry';
import { encodeLocalSlot } from '../../src/chatgpt-local-slots/codec';
import { DATABASE as SLOT_DATABASE } from '../../src/chatgpt-local-slots/database';
import { runLocalSlotRequest } from '../../src/chatgpt-local-slots/registry';
import { encodeScopeCapsule } from '../../src/chatgpt-scope-recovery/capsule';
import {
  listScopeRecoverySlots,
  prepareScopeRecoveryBytes,
} from '../../src/chatgpt-scope-recovery/contract';
import {
  LIST_SCOPE_RECOVERY,
  PREPARE_SCOPE_RECOVERY,
  SCOPE_RECOVERY_CONSENT,
  SCOPE_RECOVERY_PAGE,
  prepareRequest,
} from '../../src/chatgpt-scope-recovery/protocol';
import {
  CREATE_LOCAL_SLOT,
  RENAME_LOCAL_SLOT,
  SLOT_PREFIX,
  localSlot,
  localSlotInventory,
} from '../../src/lib/chatgpt-local-slot-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../../src/lib/chatgpt-request-scope-contract';

const extension = 'test-extension';
const origin = 'chrome-extension://' + extension;
const page = origin + '/' + SCOPE_RECOVERY_PAGE;
const sender = {
  id: extension,
  origin,
  url: page,
  frameId: 0,
  documentLifecycle: 'active',
  documentId: 'original-document',
  tab: { id: 17, url: page } as chrome.tabs.Tab,
};
const slotId = SLOT_PREFIX + '1'.repeat(32);
const otherId = SLOT_PREFIX + '2'.repeat(32);
const slot = localSlot(slotId, 'Синтетика 🚀', 1);
const binding = (key: string) =>
  encodeScopeBinding(localScopeBinding(key, CHATGPT_REQUEST_SCOPE_KEY_PREFIX + 'a'.repeat(64)))!;
const list = { action: LIST_SCOPE_RECOVERY };
const prepare = prepareRequest(slotId, slot.revision);
const sendMessage = vi.fn<(message: unknown) => Promise<unknown>>();
const sendToTab = vi.fn();
const download = vi.fn();

let factory: IDBFactory;
let listen: Parameters<typeof chrome.runtime.onMessage.addListener>[0];

const wireCopy = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

// The registered worker, not a reconstruction of its dispatch order.
function deliver(message: unknown, from: chrome.runtime.MessageSender = sender) {
  const { promise: reply, resolve } = Promise.withResolvers<unknown>();
  const respond = vi.fn((value: unknown) => resolve(wireCopy(value)));
  const handled = listen(message, from, respond);
  if (handled !== true && !respond.mock.calls.length) resolve(undefined);
  return { handled, reply };
}

async function seed(keepBinding = true) {
  const created = await runLocalSlotRequest(
    { action: CREATE_LOCAL_SLOT, slotId, label: 'Previous synthetic label' },
    factory
  );
  const renamed = await runLocalSlotRequest(
    { action: RENAME_LOCAL_SLOT, slotId, expectedRevision: 0, label: slot.label },
    factory
  );
  expect(created.code).toBe('created');
  expect(renamed.slot).toEqual(slot);
  if (keepBinding)
    expect(
      await runScopeBindingStore(
        { kind: 'retain', slotId, bytes: binding(slotId), consentCurrent: () => true },
        factory
      )
    ).toBe('retained');
}

beforeAll(async () => {
  vi.stubGlobal('chrome', {
    runtime: {
      id: extension,
      getURL: (path: string) => origin + '/' + path,
      sendMessage,
      onMessage: {
        addListener: (listener: typeof listen) => {
          listen = listener;
        },
      },
    },
    storage: { local: { get: async () => ({}) } },
    tabs: { sendMessage: sendToTab },
    downloads: { download, onChanged: { addListener: vi.fn() } },
  });
  await import('../../src/background/service-worker');
});

beforeEach(() => {
  factory = new IDBFactory();
  vi.stubGlobal('indexedDB', factory);
  // Chrome's runtime message wire is JSON; references and typed arrays aren't carried through.
  sendMessage.mockReset().mockImplementation(message => deliver(wireCopy(message)).reply);
});

afterEach(() => {
  expect(sendToTab).not.toHaveBeenCalled();
  expect(download).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

afterAll(() => vi.unstubAllGlobals());

it('lists slots without opening the association store, then delivers the exact pair only on the requesting channel', async () => {
  await seed();
  const open = vi.spyOn(factory, 'open');
  expect(await listScopeRecoverySlots()).toEqual([slot]);
  expect(open).toHaveBeenCalledExactlyOnceWith(SLOT_DATABASE);

  const pending = prepareScopeRecoveryBytes(slotId, slot.revision);
  const other = deliver(list, {
    ...sender,
    documentId: 'second-document',
    tab: { ...sender.tab, id: 18 },
  });
  expect(await other.reply).toEqual(localSlotInventory('listed', [slot]));
  const result = await pending;
  if (!('bytes' in result)) throw new Error(result.code);
  const capsule = JSON.parse(new TextDecoder().decode(result.bytes));
  expect(capsule.records).toEqual([
    expect.objectContaining({
      key: slotId,
      role: 'local-slot',
      base64: Buffer.from(encodeLocalSlot(slot)!).toString('base64'),
    }),
    expect.objectContaining({
      key: slotId,
      role: 'scope-binding',
      base64: Buffer.from(binding(slotId)).toString('base64'),
    }),
  ]);
  expect(sendMessage.mock.calls).toEqual([
    [list],
    [
      {
        action: PREPARE_SCOPE_RECOVERY,
        slotId,
        expectedRevision: slot.revision,
        consent: SCOPE_RECOVERY_CONSENT,
      },
    ],
  ]);
});

it('rejects senders outside the exact top-level active recovery tab before opening storage', async () => {
  const open = vi.spyOn(factory, 'open');
  const popup = origin + '/src/popup/index.html';
  for (const overrides of [
    { id: 'foreign-extension' },
    { origin: 'https://chatgpt.com' },
    { url: popup, tab: { ...sender.tab, url: popup } },
    { url: page + '?query' },
    { frameId: 1 },
    { documentLifecycle: 'prerender' },
    { documentId: undefined },
    { tab: undefined },
    { tab: { ...sender.tab, url: undefined } },
    { tab: { ...sender.tab, pendingUrl: page + '#moving' } },
    { tab: { ...sender.tab, discarded: true } },
  ]) {
    for (const request of [list, prepare]) {
      const { handled, reply } = deliver(request, { ...sender, ...overrides });
      expect(handled, JSON.stringify(overrides)).toBe(false);
      expect(await reply).toEqual({ status: 'stopped', code: 'invalid-sender' });
    }
  }
  expect(open).not.toHaveBeenCalled();
});

it('rejects invalid consent, revisions, extras and accessors before storage or generic detachment', async () => {
  const open = vi.spyOn(factory, 'open');
  const getter = vi.fn(() => SCOPE_RECOVERY_CONSENT);
  const generation = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  for (const request of [
    { ...prepare, consent: true },
    { ...prepare, expectedRevision: -0 },
    { ...prepare, expectedRevision: 1.5 },
    { ...prepare, expectedRevision: Number.MAX_SAFE_INTEGER + 1 },
    { ...prepare, extra: true },
    { ...prepare, exportOperationId: generation },
    { ...list, textPreviewCaptureId: generation },
    Object.defineProperty({ ...prepare }, 'consent', { enumerable: true, get: getter }),
  ]) {
    const { handled, reply } = deliver(request);
    expect(handled).toBe(false);
    expect(await reply).toEqual({ status: 'stopped', code: 'invalid-request' });
  }
  expect(await prepareScopeRecoveryBytes(slotId, -0)).toEqual({ code: 'invalid-selection' });
  expect(sendMessage).not.toHaveBeenCalled();
  expect(getter).not.toHaveBeenCalled();
  expect(open).not.toHaveBeenCalled();
});

it.each([
  ['missing association', 'pair-unavailable'],
  ['stale revision', 'pair-unavailable'],
  ['storage exception', 'storage-unavailable'],
] as const)('returns a code without private bytes for %s', async (failure, code) => {
  await seed(failure !== 'missing association');
  const expectedRevision = failure === 'stale revision' ? 0 : slot.revision;
  if (failure === 'storage exception')
    vi.spyOn(factory, 'open').mockImplementation(() => {
      throw new Error('synthetic private storage detail');
    });

  const { handled, reply } = deliver(prepareRequest(slotId, expectedRevision));
  expect(handled).toBe(true);
  expect(await reply).toEqual({ status: 'stopped', code });
  expect(await prepareScopeRecoveryBytes(slotId, expectedRevision)).toEqual({ code });
});

it('does not accept malformed envelopes or capsules for a different slot or revision on the page', async () => {
  const prepared = async (key: string, revision: number) => ({
    status: 'prepared',
    capsule: new TextDecoder().decode(
      await encodeScopeCapsule(
        { slot: encodeLocalSlot(localSlot(key, slot.label, revision))!, binding: binding(key) },
        key,
        revision
      )
    ),
  });
  const exact = await prepared(slotId, slot.revision);
  const getter = vi.fn(() => exact.capsule);
  const replies = [
    { ...exact, capsule: exact.capsule + '\n' },
    { ...exact, extra: true },
    { ...exact, status: 'stopped', code: 'pair-unavailable' },
    Object.defineProperty({ ...exact }, 'capsule', { enumerable: true, get: getter }),
    await prepared(otherId, slot.revision),
    await prepared(slotId, 0),
  ];
  for (const raw of replies) {
    sendMessage.mockResolvedValueOnce(raw);
    expect(await prepareScopeRecoveryBytes(slotId, slot.revision)).toEqual({
      code: 'prepare-failed',
    });
  }
  expect(sendMessage).toHaveBeenCalledTimes(replies.length);
  expect(getter).not.toHaveBeenCalled();

  sendMessage.mockResolvedValueOnce({
    ...localSlotInventory('listed', [slot]),
    capsule: exact.capsule,
  });
  await expect(listScopeRecoverySlots()).rejects.toThrow(/^inventory-unavailable$/u);
});

it('does not retry or reroute delivery when the original receiver disconnects', async () => {
  await seed();
  const receiver = vi.fn();
  sendMessage.mockImplementation(message => {
    const { promise, reject } = Promise.withResolvers<unknown>();
    const handled = listen(wireCopy(message), sender, value => {
      receiver(value);
      const disconnected = new Error('synthetic closed message channel');
      reject(disconnected);
      throw disconnected;
    });
    if (handled !== true) reject(new Error('worker did not hold the message channel'));
    return promise;
  });

  expect(await prepareScopeRecoveryBytes(slotId, slot.revision)).toEqual({
    code: 'prepare-failed',
  });
  await new Promise<void>(resolve => setImmediate(resolve));
  expect(sendMessage).toHaveBeenCalledOnce();
  expect(receiver).toHaveBeenCalledExactlyOnceWith({
    status: 'prepared',
    capsule: expect.any(String),
  });
});
