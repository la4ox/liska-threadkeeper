// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  REQUEST_SCOPE_SESSION_KEY,
  RequestScopeSession,
  finalScopeReceipt,
  type ActiveScopeLease,
  type ScopeSessionRecord,
} from '../../src/background/chatgpt-interactive-request-scope-session';
import { routeChatGptLocalScopeBinding } from '../../src/background/chatgpt-local-scope-binding-route';
import { routeChatGptLocalSlots } from '../../src/background/chatgpt-local-slots-route';
import { tryAcquireChatGptGrammarFlight } from '../../src/background/chatgpt-request-grammar-probe';
import { BINDING_DATABASE } from '../../src/chatgpt-local-scope-bindings/database';
import { DATABASE as SLOT_DATABASE } from '../../src/chatgpt-local-slots/database';
import {
  CREATE_LOCAL_SLOT,
  LIST_LOCAL_SLOTS,
  RENAME_LOCAL_SLOT,
  SLOT_PREFIX,
  localSlot,
  localSlotInventory,
  localSlotMutation,
} from '../../src/lib/chatgpt-local-slot-contract';
import {
  FORGET_SCOPE_BINDING,
  INSPECT_SCOPE_BINDING,
  PREPARE_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  SCOPE_BINDING_ACK,
  SCOPE_BINDING_HANDLE_MS,
  scopeBindingResult,
  snapshotScopeBindingResult,
} from '../../src/lib/chatgpt-local-scope-binding-contract';
import {
  REQUEST_SCOPE_KIND,
  REQUEST_SCOPE_SCHEMA,
  REQUEST_SCOPE_WORKER_MS,
} from '../../src/lib/chatgpt-interactive-request-scope-wire';

const extension = 'test-extension';
const popup = {
  url: `chrome-extension://${extension}/src/popup/index.html`,
  origin: `chrome-extension://${extension}`,
  id: extension,
  frameId: 0,
  documentLifecycle: 'active',
  documentId: 'popupDocument1',
};
const slotId = SLOT_PREFIX + '1'.repeat(32);
const otherSlotId = SLOT_PREFIX + '2'.repeat(32);
const target = { slotId, expectedRevision: 0 };
const inspect = { action: INSPECT_SCOPE_BINDING, ...target };
const prepare = { action: PREPARE_SCOPE_BINDING, ...target };
const forget = { action: FORGET_SCOPE_BINDING, ...target };
const rename = { action: RENAME_LOCAL_SLOT, ...target, label: 'New label' };
const hash = 'a'.repeat(64);
const observed = { status: 'observed', carrier: 'init-record', digest: hash } as const;
const lease = (id: number): ActiveScopeLease => ({
  schema: REQUEST_SCOPE_SCHEMA,
  kind: REQUEST_SCOPE_KIND,
  runId: `aaaaaaaa-aaaa-4aaa-8aaa-${String(id).padStart(12, '0')}`,
  startedAt: 100,
  deadlineAt: 100 + REQUEST_SCOPE_WORKER_MS,
  phase: 'reserved',
});

let factory: IDBFactory;
let session: RequestScopeSession;
let raw: Record<string, unknown>;
const getSession = vi.fn(async () => structuredClone(raw));
const setSession = vi.fn(async (record: Record<string, unknown>) => {
  raw = structuredClone(record);
});
const createTab = vi.fn();
const scripting = vi.fn();

function invoke(
  message: object,
  sender: chrome.runtime.MessageSender = popup,
  route = routeChatGptLocalScopeBinding
) {
  const channel = Promise.withResolvers<unknown>();
  const handled = route(
    message,
    Object.getOwnPropertyDescriptor(message, 'action'),
    sender,
    channel.resolve
  );
  return { handled, receipt: channel.promise };
}

async function addSlot(id = slotId) {
  expect(
    await invoke(
      { action: CREATE_LOCAL_SLOT, slotId: id, label: 'Local label' },
      popup,
      routeChatGptLocalSlots
    ).receipt
  ).toEqual(localSlotMutation('created', localSlot(id, 'Local label', 0)));
}

async function issue(record: ScopeSessionRecord = finalScopeReceipt(lease(1), observed, 123)) {
  await session.replace(await session.read(), () => record);
}

async function consent(input = prepare): Promise<string> {
  const response = await invoke(input).receipt;
  const result = snapshotScopeBindingResult(response, PREPARE_SCOPE_BINDING);
  expect(result?.code).toBe('prepared');
  expect(Object.keys(response as object).sort()).toEqual(['code', 'handle', 'schema']);
  if (result?.code === 'prepared') return result.handle;
  throw new Error('test consent did not prepare');
}

function retain(handle: string, requested = target) {
  return { action: RETAIN_SCOPE_BINDING, handle, acknowledgement: SCOPE_BINDING_ACK, ...requested };
}

beforeEach(() => {
  vi.clearAllMocks();
  factory = new IDBFactory();
  const storage = { get: getSession, set: setSession };
  raw = {};
  session = new RequestScopeSession(storage);
  vi.stubGlobal('indexedDB', factory);
  vi.stubGlobal('chrome', {
    runtime: { id: extension, getURL: (path: string) => `chrome-extension://${extension}/${path}` },
    storage: { session: storage },
    tabs: { create: createTab },
    scripting: { executeScript: scripting },
  });
});

afterEach(() => {
  expect(createTab).not.toHaveBeenCalled();
  expect(scripting).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('original popup binding envelope', () => {
  it('rejects invalid sender and extra/getter fields without touching either storage domain', async () => {
    const open = vi.spyOn(factory, 'open');
    const getter = vi.fn(() => target.slotId);
    for (const sender of [
      { ...popup, url: popup.url + '?fallback' },
      { ...popup, documentLifecycle: 'prerender' as const },
      { ...popup, origin: 'https://chatgpt.com' },
      { ...popup, id: 'foreign' },
      { ...popup, frameId: 1 },
    ]) {
      expect(await invoke(prepare, sender).receipt).toEqual(scopeBindingResult('invalid-sender'));
      expect(invoke(inspect, sender).handled).toBe(false);
    }
    for (const invalid of [
      { ...inspect, [Symbol()]: 'extra' },
      { ...prepare, label: 'never admitted' },
      { ...forget, expectedRevision: -0 },
      { ...inspect, exportOperationId: 'not normalized away' },
      { ...retain('a'.repeat(32)), acknowledgement: true },
      { ...retain('a'.repeat(32)), scopeKey: hash },
      { ...retain('a'.repeat(32)), handle: 'A'.repeat(32) },
      Object.defineProperty({ ...prepare }, 'slotId', { get: getter }),
      Object.defineProperty({ ...prepare }, 'action', { enumerable: false }),
    ]) {
      const { handled, receipt } = invoke(invalid);
      expect(handled).toBe(false);
      expect(await receipt).toEqual(scopeBindingResult('invalid-message'));
    }
    expect(getter).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it('rejects private fields and action-inappropriate reply variants', () => {
    const hidden = { ...scopeBindingResult('present'), scopeKey: hash };
    expect(snapshotScopeBindingResult(hidden, INSPECT_SCOPE_BINDING)).toBeUndefined();
    expect(
      snapshotScopeBindingResult(scopeBindingResult('retained'), INSPECT_SCOPE_BINDING)
    ).toBeUndefined();
    expect(
      snapshotScopeBindingResult(scopeBindingResult('evidence-changed'), PREPARE_SCOPE_BINDING)
    ).toBeUndefined();
    expect(
      snapshotScopeBindingResult(scopeBindingResult('outcome-unknown'), INSPECT_SCOPE_BINDING)
    ).toBeUndefined();
  });
});

describe('manual association of exactly one live private observation generation', () => {
  it('inspects and forgets absent state without initialization, then retains only from explicit consent', async () => {
    await addSlot();
    await issue();
    const open = vi.spyOn(factory, 'open');
    expect(await invoke(inspect).receipt).toEqual(scopeBindingResult('absent'));
    expect(await invoke(forget).receipt).toEqual(scopeBindingResult('absent'));
    const handle = await consent();
    expect(open.mock.calls.every(([name]) => name === SLOT_DATABASE)).toBe(true);
    expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('retained'));
    expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('consent-invalid'));
    expect(await invoke(inspect).receipt).toEqual(scopeBindingResult('present'));
    expect(await invoke(retain(await consent())).receipt).toEqual(scopeBindingResult('unchanged'));
    expect(await invoke(forget).receipt).toEqual(scopeBindingResult('forgotten'));
    expect(await invoke(inspect).receipt).toEqual(scopeBindingResult('absent'));
    expect(
      await invoke({ action: LIST_LOCAL_SLOTS }, popup, routeChatGptLocalSlots).receipt
    ).toEqual(localSlotInventory('listed', [localSlot(slotId, 'Local label', 0)]));
    expect(
      open.mock.calls
        .filter(([name]) => name !== SLOT_DATABASE)
        .every(([name]) => name === BINDING_DATABASE)
    ).toBe(true);
  });

  it.each([
    'no receipt',
    'string receipt',
    'restarted receipt',
    'stopped',
    'interrupted',
    'blocked',
  ])('cannot prepare %s', async kind => {
    await addSlot();
    if (kind === 'string receipt' || kind === 'restarted receipt')
      raw[REQUEST_SCOPE_SESSION_KEY] =
        kind === 'string receipt' ? hash : finalScopeReceipt(lease(1), observed, 123);
    if (kind === 'stopped')
      await issue(
        finalScopeReceipt(
          lease(1),
          { status: 'stopped', code: 'header-absent', cleanup: 'closed' },
          123
        )
      );
    if (kind === 'interrupted')
      await issue(finalScopeReceipt(lease(1), { status: 'interrupted', cleanup: 'closed' }, 123));
    if (kind === 'blocked')
      await issue({
        ...lease(1),
        phase: 'blocked',
        owner: {
          nonce: lease(2).runId,
          tabId: 1,
          windowId: 1,
          documentId: null,
          allowActive: false,
        },
      });
    expect(await invoke(prepare).receipt).toEqual(scopeBindingResult('evidence-unavailable'));
    expect(await factory.databases()).toEqual([{ name: SLOT_DATABASE, version: 1 }]);
  });

  it.each(['replaced by equal scope', 'deleted', 'malformed', 'stopped successor'])(
    'will not substitute after Prepare: %s',
    async change => {
      await addSlot();
      await issue();
      const handle = await consent();
      if (change === 'replaced by equal scope')
        await issue(finalScopeReceipt(lease(2), observed, 123));
      if (change === 'deleted') raw = {};
      if (change === 'malformed')
        raw[REQUEST_SCOPE_SESSION_KEY] = { phase: 'final', outcome: observed };
      if (change === 'stopped successor')
        await issue(
          finalScopeReceipt(
            lease(2),
            { status: 'stopped', code: 'header-absent', cleanup: 'closed' },
            123
          )
        );
      expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('evidence-changed'));
      expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('consent-invalid'));
      expect(await factory.databases()).toEqual([{ name: SLOT_DATABASE, version: 1 }]);
    }
  );

  it('requires the frozen slot and revision, popup document, current live handle and expiry', async () => {
    await addSlot();
    await addSlot(otherSlotId);
    await issue();
    const handle = await consent();
    expect(
      await invoke(retain(handle), { ...popup, documentId: 'popupDocument2' }).receipt
    ).toEqual(scopeBindingResult('consent-invalid'));
    expect(
      await invoke(retain(handle, { slotId: otherSlotId, expectedRevision: 0 })).receipt
    ).toEqual(scopeBindingResult('consent-invalid'));
    expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('consent-invalid'));
    const stale = await consent();
    const fresh = await consent();
    expect(stale).not.toBe(fresh);
    expect(await invoke(retain(stale)).receipt).toEqual(scopeBindingResult('consent-invalid'));
    expect(await invoke(retain(fresh, { slotId, expectedRevision: 1 })).receipt).toEqual(
      scopeBindingResult('consent-invalid')
    );
    const expired = await consent();
    const now = performance.now();
    vi.spyOn(performance, 'now').mockReturnValue(now + SCOPE_BINDING_HANDLE_MS);
    expect(await invoke(retain(expired)).receipt).toEqual(scopeBindingResult('consent-invalid'));
    expect(await factory.databases()).toEqual([{ name: SLOT_DATABASE, version: 1 }]);
  });

  it('treats a new worker as a lost handle even if the session receipt persists unchanged', async () => {
    await addSlot();
    await issue();
    const handle = await consent();
    vi.resetModules();
    const { routeChatGptLocalScopeBinding: restarted } =
      await import('../../src/background/chatgpt-local-scope-binding-route');
    expect(await invoke(retain(handle), popup, restarted).receipt).toEqual(
      scopeBindingResult('consent-invalid')
    );
    expect(await invoke(prepare, popup, restarted).receipt).toEqual(
      scopeBindingResult('evidence-unavailable')
    );
  });

  it('does not borrow a busy grammar flight or reuse a consent attempt', async () => {
    await addSlot();
    await issue();
    const handle = await consent();
    const release = tryAcquireChatGptGrammarFlight()!;
    try {
      expect(await invoke(retain(handle)).receipt).toEqual(
        scopeBindingResult('operation-in-progress')
      );
      expect(await invoke(prepare).receipt).toEqual(scopeBindingResult('operation-in-progress'));
    } finally {
      release();
    }
    expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('consent-invalid'));
  });

  it('fences Rename while Retain revalidates and Rename follows immutable ID on later Inspect', async () => {
    await addSlot();
    await issue();
    const handle = await consent();
    const saving = invoke(retain(handle));
    expect(await invoke(rename, popup, routeChatGptLocalSlots).receipt).toEqual(
      localSlotMutation('unavailable')
    );
    expect(await invoke(forget).receipt).toEqual(scopeBindingResult('operation-in-progress'));
    expect(await saving.receipt).toEqual(scopeBindingResult('retained'));
    expect(await invoke(rename, popup, routeChatGptLocalSlots).receipt).toEqual(
      localSlotMutation('renamed', localSlot(slotId, rename.label, 1))
    );
    expect(await invoke(inspect).receipt).toEqual(scopeBindingResult('slot-changed'));
    expect(await invoke({ ...inspect, expectedRevision: 1 }).receipt).toEqual(
      scopeBindingResult('present')
    );
  });

  it('revalidates revision after earlier Rename and holds Forget outside in-flight Rename', async () => {
    await addSlot();
    await issue();
    const handle = await consent();
    const renaming = invoke(rename, popup, routeChatGptLocalSlots);
    expect(await invoke(forget).receipt).toEqual(scopeBindingResult('operation-in-progress'));
    expect(await renaming.receipt).toEqual(
      localSlotMutation('renamed', localSlot(slotId, rename.label, 1))
    );
    const afterRename = await consent({ ...prepare, expectedRevision: 1 });
    expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('consent-invalid'));
    expect(await invoke(retain(afterRename, { slotId, expectedRevision: 1 })).receipt).toEqual(
      scopeBindingResult('retained')
    );
    expect(await invoke(forget).receipt).toEqual(scopeBindingResult('slot-changed'));
    expect(await invoke({ ...forget, expectedRevision: 1 }).receipt).toEqual(
      scopeBindingResult('forgotten')
    );
  });

  it('a prepared stale revision cannot create the binding DB even if no competing write is active', async () => {
    await addSlot();
    await issue();
    const handle = await consent();
    await invoke(rename, popup, routeChatGptLocalSlots).receipt;
    expect(await invoke(retain(handle)).receipt).toEqual(scopeBindingResult('slot-changed'));
    expect(await factory.databases()).toEqual([{ name: SLOT_DATABASE, version: 1 }]);
  });
});
