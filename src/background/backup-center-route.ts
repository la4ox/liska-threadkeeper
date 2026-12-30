import { runLocalSlotRequest } from '../chatgpt-local-slots/registry';
import {
  BACKUP_FORGET,
  BACKUP_INSPECT,
  BACKUP_LIST,
  BACKUP_OBSERVE,
  BACKUP_REOPEN_REQUIRED,
  BACKUP_RETAIN,
  backupPrepared,
  capsuleCurrent,
  isBackupAction,
  snapshotBackupDocument,
  snapshotBackupPrepared,
  snapshotBackupRequest,
  type BackupAction,
  type BackupDocument,
  type BackupRequest,
} from '../lib/backup-center-contract';
import { BACKUP_CENTER_PATH, backupLaunchFragment } from '../lib/backup-center-launch';
import type { RequestScopeSource } from '../lib/chatgpt-interactive-request-scope-contract';
import {
  FORGET_SCOPE_BINDING,
  INSPECT_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  scopeBindingResult,
  snapshotScopeBindingResult,
} from '../lib/chatgpt-local-scope-binding-contract';
import {
  LIST_LOCAL_SLOTS,
  localSlotInventory,
  snapshotLocalSlotInventory,
} from '../lib/chatgpt-local-slot-contract';
import { selectedChatGptRequestGrammarTarget } from '../lib/chatgpt-request-grammar-contract';
import { consumeBackupCapsule, issueBackupCapsule } from './backup-center-custody';
import { replyChannel, type Send } from './catalog-popup-channel';
import { observeRequestScopeForBackupCenter } from './chatgpt-interactive-request-scope';
import {
  forgetScopeBinding,
  inspectScopeBinding,
  retainScopeBindingWithEvidence,
} from './chatgpt-local-scope-binding';
import { bounded } from './chatgpt-request-grammar-probe';

const TAB_CHECK_MS = 1000;

function exactBackupDocument(sender: chrome.runtime.MessageSender): BackupDocument | undefined {
  const id = chrome.runtime.id;
  if (
    id &&
    sender.id === id &&
    sender.origin === 'chrome-extension://' + id &&
    sender.frameId === 0 &&
    sender.documentLifecycle === 'active'
  )
    return snapshotBackupDocument(sender.tab?.id, sender.documentId);
}

// Chromium can keep the script context's launch URL in sender.url after
// replaceState. Only the exact fragment generated for this request's source
// may differ, and the browser must independently confirm the cleaned page.
function matchesPageUrl(sender: chrome.runtime.MessageSender, source: RequestScopeSource) {
  const canonical = chrome.runtime.getURL(BACKUP_CENTER_PATH);
  const tab = sender.tab;
  if (!tab || tab.discarded || (tab.pendingUrl !== undefined && tab.pendingUrl !== canonical))
    return false;
  if (tab.url !== undefined && tab.url !== canonical) return false;
  return sender.url === canonical || sender.url === canonical + backupLaunchFragment(source);
}

function sameWindow(
  source: RequestScopeSource,
  page: BackupDocument,
  tab: chrome.tabs.Tab | undefined
): boolean {
  return source.tabId !== page.tabId && source.windowId === tab?.windowId;
}

async function readSource(source: RequestScopeSource) {
  try {
    const tab = await bounded(chrome.tabs.get(source.tabId), TAB_CHECK_MS);
    if (
      tab.id !== source.tabId ||
      tab.windowId !== source.windowId ||
      tab.discarded ||
      tab.status === 'loading'
    )
      return;
    return selectedChatGptRequestGrammarTarget([{ ...tab, active: true }]);
  } catch {
    // Closed, moved, changed, or inaccessible is not an eligible source.
  }
}

async function isCurrentPage(
  page: BackupDocument,
  source: RequestScopeSource,
  requireActive = false
): Promise<boolean> {
  const canonical = chrome.runtime.getURL(BACKUP_CENTER_PATH);
  const tab = await bounded(chrome.tabs.get(page.tabId), TAB_CHECK_MS);
  if (
    tab.id !== page.tabId ||
    !sameWindow(source, page, tab) ||
    (tab.url !== undefined && tab.url !== canonical) ||
    tab.discarded ||
    tab.pendingUrl ||
    (requireActive && !tab.active)
  )
    return false;
  // getContexts is optional before Chrome 116. The one-shot response remains bound
  // to the sender document even on older Chrome, where refocusing is best-effort.
  if (!chrome.runtime.getContexts)
    return tab.url === canonical || (requireActive && tab.url === undefined);
  const contexts = await bounded(
    chrome.runtime.getContexts({
      tabIds: [page.tabId],
      documentIds: [page.documentId],
      documentUrls: [canonical],
      frameIds: [0],
    }),
    TAB_CHECK_MS
  );
  return contexts.length === 1;
}

async function refocus(page: BackupDocument, source: RequestScopeSource): Promise<void> {
  try {
    if (await isCurrentPage(page, source))
      await bounded(chrome.tabs.update(page.tabId, { active: true }), TAB_CHECK_MS);
  } catch {
    // A moved/closed page cannot revive observation or receive a new delivery.
  }
}

async function observe(
  request: Extract<BackupRequest, { action: typeof BACKUP_OBSERVE }>,
  page: BackupDocument,
  permitted: () => Promise<boolean>
) {
  const { source, target } = request;
  let activated = false;
  try {
    const capsule = await observeRequestScopeForBackupCenter(source, permitted, {
      select: async remaining => {
        if ((await inspectScopeBinding(target)) !== 'absent') return false;
        const before = await readSource(source);
        if (!before || !(await isCurrentPage(page, source, true)) || remaining() <= 0) return false;
        activated = true;
        const tab = await bounded(
          chrome.tabs.update(source.tabId, { active: true }),
          Math.min(TAB_CHECK_MS, remaining())
        );
        const active = selectedChatGptRequestGrammarTarget([tab]);
        return (
          active?.tabId === source.tabId &&
          active.windowId === source.windowId &&
          active.url === before.url
        );
      },
      accept: (receipt, observedSource) =>
        issueBackupCapsule(page, observedSource, target, receipt),
    });
    return capsule ? backupPrepared(capsule) : scopeBindingResult('evidence-unavailable');
  } finally {
    if (activated) await refocus(page, source);
  }
}

const noEvidence = () => scopeBindingResult('evidence-unavailable');

async function listSlots(source: RequestScopeSource) {
  return (await readSource(source))
    ? runLocalSlotRequest({ action: LIST_LOCAL_SLOTS })
    : localSlotInventory('invalid-message'); // Source is no longer an eligible launch target.
}

async function changeBinding(
  request: Exclude<BackupRequest, { action: typeof BACKUP_LIST | typeof BACKUP_OBSERVE }>
) {
  if (request.action === BACKUP_RETAIN) {
    const { capsule } = request;
    return scopeBindingResult(
      await retainScopeBindingWithEvidence(
        capsule.target,
        () => capsuleCurrent(capsule, Date.now()),
        () => consumeBackupCapsule(capsule, async () => (await readSource(capsule.source))?.url)
      )
    );
  }
  if (!(await readSource(request.source))) return scopeBindingResult('unavailable');
  const change = request.action === BACKUP_FORGET ? forgetScopeBinding : inspectScopeBinding;
  return scopeBindingResult(await change(request.target));
}

function snapshotBindingResult(
  raw: unknown,
  action: typeof BACKUP_RETAIN | typeof BACKUP_FORGET | typeof BACKUP_INSPECT
) {
  if (action === BACKUP_RETAIN) return snapshotScopeBindingResult(raw, RETAIN_SCOPE_BINDING);
  if (action === BACKUP_FORGET) return snapshotScopeBindingResult(raw, FORGET_SCOPE_BINDING);
  return snapshotScopeBindingResult(raw, INSPECT_SCOPE_BINDING);
}

type Rejection = 'invalid-sender' | 'invalid-message';
interface Admission {
  page: BackupDocument;
  request: BackupRequest;
  linked: boolean;
}

function admit(
  message: unknown,
  entry: PropertyDescriptor,
  sender: chrome.runtime.MessageSender
): Admission | Rejection {
  const page = exactBackupDocument(sender);
  if (!page) return 'invalid-sender';
  const request = snapshotBackupRequest(message, entry);
  if (!request) return 'invalid-message';
  const source = request.action === BACKUP_RETAIN ? request.capsule.source : request.source;
  if (!matchesPageUrl(sender, source)) return 'invalid-sender';
  if (!sameWindow(source, page, sender.tab)) return 'invalid-message';
  if (request.action === BACKUP_RETAIN) {
    const holder = request.capsule.page;
    if (holder.tabId !== page.tabId || holder.documentId !== page.documentId)
      return 'invalid-sender';
  }
  const linked = source.tabId === sender.tab?.openerTabId;
  if (request.action === BACKUP_LIST && !linked) return 'invalid-message';
  return { page, request, linked };
}

function respond(send: Send, result: unknown): false {
  try {
    send(result);
  } catch {
    /* document disconnected */
  }
  return false;
}

function reject(send: Send, action: BackupAction, code: Rejection): false {
  return respond(
    send,
    action === BACKUP_LIST
      ? localSlotInventory(code)
      : scopeBindingResult(action === BACKUP_OBSERVE ? 'evidence-unavailable' : code)
  );
}

/** Own-action routing before generic transport handling. The only private reply is one-shot. */
export function routeBackupCenter(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  permitted: () => Promise<boolean>
): boolean | undefined {
  if (!entry || !isBackupAction(entry.value)) return;
  const result = admit(message, entry, sender);
  if (typeof result === 'string') return reject(send, entry.value, result);
  const { request, page } = result;
  if (sender.tab?.url === undefined && sender.url !== chrome.runtime.getURL(BACKUP_CENTER_PATH)) {
    const source = request.action === BACKUP_RETAIN ? request.capsule.source : request.source;
    void isCurrentPage(page, source).then(
      current =>
        current
          ? dispatch(result, send, permitted)
          : reject(send, request.action, 'invalid-sender'),
      () => reject(send, request.action, 'invalid-sender')
    );
    return true;
  }
  return dispatch(result, send, permitted);
}

function dispatch(
  { request, page, linked }: Admission,
  send: Send,
  permitted: () => Promise<boolean>
) {
  if (request.action === BACKUP_LIST) {
    return replyChannel(send, snapshotLocalSlotInventory, localSlotInventory).run(
      listSlots(request.source)
    );
  }
  if (request.action === BACKUP_OBSERVE) {
    // Switching tabs can clear the opener. Never start a new observation
    // without it; an already issued capsule has its own document binding.
    if (!linked) return respond(send, BACKUP_REOPEN_REQUIRED);
    return replyChannel<Awaited<ReturnType<typeof observe>>>(
      send,
      snapshotBackupPrepared,
      noEvidence
    ).run(observe(request, page, permitted));
  }
  return replyChannel(
    send,
    raw => {
      const result = snapshotBindingResult(raw, request.action);
      return request.action === BACKUP_INSPECT && result?.code === 'absent' && !linked
        ? BACKUP_REOPEN_REQUIRED
        : result;
    },
    scopeBindingResult
  ).run(changeBinding(request));
}
