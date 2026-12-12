import {
  REQUEST_SCOPE_SESSION_UNAVAILABLE,
  requestScopeView,
  type RequestScopeSource,
  type RequestScopeView,
} from '../lib/chatgpt-interactive-request-scope-contract';
import {
  REQUEST_SCOPE_KIND,
  REQUEST_SCOPE_SCHEMA,
  REQUEST_SCOPE_WORKER_MS,
  type RequestScopeTerminal,
} from '../lib/chatgpt-interactive-request-scope-wire';
import {
  selectedChatGptRequestGrammarTarget,
  type ChatGptRequestGrammarTarget,
} from '../lib/chatgpt-request-grammar-contract';
import { interactiveGrammarLeaseClear } from './chatgpt-interactive-grammar';
import { headerNamesLeaseClear } from './chatgpt-interactive-header-names-session';
import {
  closeRequestScopeTab,
  confirmedScopeTabAbsent,
  pollRequestScope,
  readPinnedRequestScope,
  scopeMarker,
  scopePageDeadline,
  scopeStopped,
  type ScopeRun,
} from './chatgpt-interactive-request-scope-probe';
import {
  RequestScopeSession,
  finalScopeReceipt,
  scopeIdentity,
  type ActiveScopeLease,
  type LiveObservedScopeReceipt,
  type OwnedScopeTab,
  type ScopeIdentity,
  type ScopeSessionRecord,
} from './chatgpt-interactive-request-scope-session';
import {
  bounded,
  DEADLINE,
  disposableNavigation,
  safeId,
  tryAcquireChatGptGrammarFlight,
  type BrowserApi,
} from './chatgpt-request-grammar-probe';

const api = (): BrowserApi => ({ tabs: chrome.tabs, scripting: chrome.scripting });
const store = () => new RequestScopeSession(chrome.storage.session);

/** Enumerate public fields explicitly. No private receipt crosses this boundary. */
function publicView(record: ScopeSessionRecord | undefined, live = false): RequestScopeView {
  if (!record) return requestScopeView({ state: 'idle' });
  if (record.phase === 'final') {
    const { status, cleanup } = record.outcome;
    if (status === 'stopped')
      return requestScopeView({ state: 'final', status, cleanup, code: record.outcome.code });
    if (status === 'observed')
      return requestScopeView({ state: 'final', status, cleanup: 'closed' });
    return requestScopeView({ state: 'final', status, cleanup });
  }
  if (!live || record.phase === 'blocked')
    return requestScopeView({ state: 'blocked', code: 'cleanup-uncertain' });
  const phase =
    record.phase === 'closing' || Date.now() >= record.deadlineAt
      ? 'finishing'
      : record.phase === 'ready'
        ? 'ready'
        : 'preparing';
  return requestScopeView({ state: 'running', phase });
}

async function reconcile(
  session: RequestScopeSession,
  lease: ActiveScopeLease
): Promise<ScopeSessionRecord> {
  if (lease.phase === 'creating') return lease; // No exact owned ID survived the create-to-bind gap.
  const owned = 'owner' in lease;
  if (owned) {
    const closed =
      lease.phase === 'blocked'
        ? await confirmedScopeTabAbsent(lease.owner.tabId)
        : await closeRequestScopeTab(api(), lease, lease.owner, true, () =>
            session.assertCurrent(lease)
          );
    if (!closed) {
      if (lease.phase === 'blocked') return lease;
      const blocked = { ...scopeIdentity(lease), phase: 'blocked', owner: lease.owner } as const;
      await session.replace(lease, () => blocked);
      return blocked;
    }
  }
  // No restart path ever reads a MAIN wire or reconstructs/replays observed success.
  const interrupted = finalScopeReceipt(
    lease,
    { status: 'interrupted', cleanup: owned ? 'closed' : 'not-created' },
    Date.now()
  );
  await session.replace(lease, () => interrupted);
  return interrupted;
}

let liveRunId: string | undefined;

export async function readInteractiveRequestScope(): Promise<RequestScopeView> {
  const release = tryAcquireChatGptGrammarFlight();
  try {
    const session = store();
    const record = await session.read();
    if (!record || record.phase === 'final') return publicView(record);
    return release
      ? publicView(await reconcile(session, record))
      : publicView(record, record.runId === liveRunId);
  } catch {
    return REQUEST_SCOPE_SESSION_UNAVAILABLE;
  } finally {
    release?.();
  }
}

async function selected(run: ScopeRun): Promise<ChatGptRequestGrammarTarget | undefined> {
  if (run.remaining() <= 0) throw DEADLINE;
  const result = selectedChatGptRequestGrammarTarget(
    await bounded(run.api.tabs.query({ active: true, currentWindow: true }), run.remaining())
  );
  if (run.remaining() <= 0) throw DEADLINE;
  return result;
}

class InteractiveRequestScopeRun {
  private lease: ActiveScopeLease;
  private owner?: OwnedScopeTab;
  private readonly nonce = crypto.randomUUID();
  private readonly marker: string;

  constructor(
    private readonly source: ChatGptRequestGrammarTarget,
    private readonly session: RequestScopeSession,
    private readonly run: ScopeRun,
    private readonly popupWitness: boolean
  ) {
    this.lease = { ...run.id, phase: 'reserved' };
    this.marker = scopeMarker(run.id, this.nonce);
  }

  async reserve(previous: ScopeSessionRecord | undefined): Promise<void> {
    await this.session.replace(previous, () => {
      if (this.run.remaining() <= 0) throw DEADLINE;
      return this.lease;
    });
  }

  private async transition(next: ActiveScopeLease): Promise<void> {
    await this.session.replace(this.lease, () => next);
    this.lease = next;
  }

  private async noTab(
    code: 'worker-timeout' | 'source-required' | 'tab-unavailable'
  ): Promise<undefined> {
    await this.session.replace(this.lease, () =>
      finalScopeReceipt(
        this.lease,
        {
          status: 'stopped',
          code,
          cleanup: 'not-created',
        },
        Date.now()
      )
    );
  }

  async execute(): Promise<LiveObservedScopeReceipt | undefined> {
    const { id, api } = this.run;
    await this.transition({ ...id, phase: 'creating' });
    let current: ChatGptRequestGrammarTarget | undefined;
    try {
      current = await selected(this.run);
    } catch (error) {
      return this.noTab(error === DEADLINE ? 'worker-timeout' : 'tab-unavailable');
    }
    if (
      current?.tabId !== this.source.tabId ||
      current.windowId !== this.source.windowId ||
      current.url !== this.source.url
    )
      return this.noTab('source-required');
    let tab: Awaited<ReturnType<BrowserApi['tabs']['create']>>;
    try {
      const creation = api.tabs.create({
        windowId: this.source.windowId,
        url: this.marker,
        active: false,
      });
      tab = await this.waitForCreation(creation);
    } catch {
      return this.noTab('tab-unavailable');
    }
    if (!safeId(tab.id) || tab.id === this.source.tabId) return;
    const owner = {
      tabId: tab.id,
      windowId: this.source.windowId,
      nonce: this.nonce,
      documentId: null,
      allowActive: false,
    };
    await this.transition({ ...id, phase: 'bound', owner });
    this.owner = owner;
    let terminal: RequestScopeTerminal;
    try {
      terminal =
        tab.windowId === owner.windowId
          ? await this.observe(owner)
          : scopeStopped('navigation-changed');
    } catch (error) {
      terminal = scopeStopped(error === DEADLINE ? 'worker-timeout' : 'tab-unavailable');
    }
    return this.finish(this.owner, terminal);
  }

  private async waitForCreation(creation: ReturnType<BrowserApi['tabs']['create']>) {
    try {
      return await bounded(creation, this.run.remaining());
    } catch (error) {
      if (error !== DEADLINE) throw error;
      // Keep the exact create operation's ownership for late cleanup, but never grant more observation time.
      return creation;
    }
  }

  private observe(owner: OwnedScopeTab) {
    return pollRequestScope(this.run, owner, {
      pin: async documentId => {
        const pinned = { ...owner, documentId };
        await this.transition({ ...this.run.id, phase: 'pinned', owner: pinned });
        this.owner = pinned;
      },
      activate: pinned => this.activate(pinned),
      allowsActive: () => this.owner?.allowActive === true,
    });
  }

  private async activate(pinned: OwnedScopeTab & { documentId: string }) {
    const { id, api, remaining } = this.run;
    const { tabId, windowId } = pinned;
    const owner = { ...pinned, allowActive: true };
    await this.transition({ ...id, phase: 'ready', owner });
    if (remaining() <= 0) throw DEADLINE;
    const tab = await bounded(api.tabs.get(tabId), remaining());
    if (
      tab.id !== tabId ||
      disposableNavigation(tab, this.marker, windowId, false, true) !== 'target'
    )
      return scopeStopped('navigation-changed');
    if (Date.now() >= scopePageDeadline(id)) return scopeStopped('page-timeout');
    // The exact document-pinned read is the last awaited validation before activation.
    if (remaining() <= 0) throw DEADLINE;
    const check = await readPinnedRequestScope(this.run, pinned);
    if (typeof check !== 'string') return check;
    if (check !== 'ready') return undefined;
    if (Date.now() >= scopePageDeadline(id)) return scopeStopped('page-timeout');
    this.owner = owner;
    await bounded(chrome.tabs.update(tabId, { active: true }), remaining());
    return undefined;
  }

  private async finish(
    owner: OwnedScopeTab,
    terminal: RequestScopeTerminal
  ): Promise<LiveObservedScopeReceipt | undefined> {
    const { id, api } = this.run;
    // This checkpoint describes tab ownership ONLY. Digest remains in this execution closure.
    await this.transition({ ...id, phase: 'closing', owner });
    if (
      !(await closeRequestScopeTab(api, id, owner, false, () =>
        this.session.assertCurrent(this.lease)
      ))
    ) {
      await this.transition({ ...id, phase: 'blocked', owner });
      return;
    }
    const record = await this.session.replace(
      this.lease,
      () => {
        const finishedAt = Date.now();
        const boundedTerminal =
          finishedAt < id.deadlineAt ? terminal : scopeStopped('worker-timeout');
        return finalScopeReceipt(
          this.lease,
          boundedTerminal.status === 'observed'
            ? boundedTerminal
            : { ...boundedTerminal, cleanup: 'closed' },
          finishedAt
        );
      },
      this.popupWitness
    );
    if (record.phase === 'final' && record.outcome.status === 'observed')
      return record as LiveObservedScopeReceipt;
  }
}

function detach(operation: InteractiveRequestScopeRun, id: ScopeIdentity, release: () => void) {
  liveRunId = id.runId;
  void operation
    .execute()
    .catch(() => {
      // Last durable lease remains for cleanup-only recovery. Do not log exceptions or restart.
    })
    .finally(() => {
      liveRunId = undefined;
      release();
    });
}

async function foreignLeasesClear(): Promise<boolean> {
  const checks = await Promise.all([interactiveGrammarLeaseClear(), headerNamesLeaseClear()]);
  return checks.every(Boolean);
}

export async function startInteractiveRequestScope(
  source: RequestScopeSource,
  permitted: () => Promise<boolean>
): Promise<RequestScopeView> {
  const result = await runInteractiveRequestScope(source, permitted);
  return result.view;
}

interface BackupHandoff<T> {
  select: (remaining: () => number) => Promise<boolean>;
  accept: (
    receipt: LiveObservedScopeReceipt,
    source: ChatGptRequestGrammarTarget
  ) => Promise<T | undefined>;
}

/** Only this invocation's final, closed observation can be handed off, under the same flight. */
export async function observeRequestScopeForBackupCenter<T>(
  source: RequestScopeSource,
  permitted: () => Promise<boolean>,
  handoff: BackupHandoff<T>
): Promise<T | undefined> {
  return (await runInteractiveRequestScope(source, permitted, handoff)).handoff;
}

async function finishBackupHandoff<T>(
  operation: InteractiveRequestScopeRun,
  session: RequestScopeSession,
  run: ScopeRun,
  handoff: BackupHandoff<T>,
  source: ChatGptRequestGrammarTarget
): Promise<T | undefined> {
  liveRunId = run.id.runId;
  try {
    const receipt = await operation.execute();
    if (receipt?.runId !== run.id.runId || run.remaining() <= 0) return;
    await bounded(session.assertCurrent(receipt), run.remaining());
    if (run.remaining() <= 0) return;
    // Keep ownership through the commitment write, but do not deliver it past the run budget.
    const accepted = await handoff.accept(receipt, source);
    if (run.remaining() > 0) return accepted;
  } finally {
    liveRunId = undefined;
  }
}

const viewOnly = (view: RequestScopeView) => ({ view });
const inProgress = requestScopeView({ state: 'error', code: 'operation-in-progress' });

async function admissionIssue(
  permitted: () => Promise<boolean>,
  left: () => number,
  select?: BackupHandoff<unknown>['select']
): Promise<RequestScopeView | undefined> {
  if (!(await bounded(foreignLeasesClear(), left()))) return inProgress;
  if (!(await bounded(permitted(), left())))
    return requestScopeView({ state: 'error', code: 'permission-unavailable' });
  if (select && !(await bounded(select(left), left())))
    return requestScopeView({ state: 'error', code: 'source-required' });
}

async function runInteractiveRequestScope<T>(
  source: RequestScopeSource,
  permitted: () => Promise<boolean>,
  handoff?: BackupHandoff<T>
): Promise<{ view: RequestScopeView; handoff?: T }> {
  const startedAt = Date.now();
  const deadlineAt = startedAt + REQUEST_SCOPE_WORKER_MS;
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return viewOnly(inProgress);
  let detached = false;
  try {
    const session = store();
    const left = () => deadlineAt - Date.now();
    const previous = await bounded(session.read(), left());
    if (previous && previous.phase !== 'final')
      return viewOnly(publicView(await reconcile(session, previous)));
    const issue = await admissionIssue(permitted, left, handoff?.select);
    if (issue) return viewOnly(issue);
    const id: ScopeIdentity = {
      schema: REQUEST_SCOPE_SCHEMA,
      kind: REQUEST_SCOPE_KIND,
      startedAt,
      deadlineAt,
      runId: crypto.randomUUID(),
    };
    if (id.runId === previous?.runId) return viewOnly(REQUEST_SCOPE_SESSION_UNAVAILABLE);
    const run: ScopeRun = { api: api(), id, windowId: source.windowId, remaining: left };
    const target = await selected(run);
    if (target?.tabId !== source.tabId || target.windowId !== source.windowId)
      return viewOnly(requestScopeView({ state: 'error', code: 'source-required' }));
    const operation = new InteractiveRequestScopeRun(target, session, run, !handoff);
    await operation.reserve(previous);
    if (handoff)
      return {
        view: REQUEST_SCOPE_SESSION_UNAVAILABLE, // This invocation answers only the private route.
        handoff: await finishBackupHandoff(operation, session, run, handoff, target),
      };
    detached = true;
    detach(operation, id, release);
    return viewOnly(requestScopeView({ state: 'running', phase: 'preparing' }));
  } catch (error) {
    return viewOnly(
      error === DEADLINE
        ? requestScopeView({ state: 'error', code: 'worker-timeout' })
        : REQUEST_SCOPE_SESSION_UNAVAILABLE
    );
  } finally {
    if (!detached) release();
  }
}
