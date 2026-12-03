import {
  INTERACTIVE_GRAMMAR_SCHEMA,
  SESSION_UNAVAILABLE,
  type InteractiveGrammarView,
  type InteractiveIdentity,
} from '../lib/chatgpt-interactive-grammar-contract';
import {
  CHATGPT_GRAMMAR_WORKER_MS,
  selectedChatGptRequestGrammarTarget,
  stopChatGptRequestGrammar,
  type ChatGptRequestGrammarTarget,
} from '../lib/chatgpt-request-grammar-contract';
import {
  closeInteractiveGrammarTab,
  confirmedGrammarTabAbsent,
  grammarMarker,
} from './chatgpt-interactive-grammar-cleanup';
import {
  closedOutcome,
  finalRecord,
  GrammarSession,
  identityOf,
  type ActiveGrammarRecord,
  type OwnedGrammarTab,
} from './chatgpt-interactive-grammar-session';
import { headerNamesLeaseClear } from './chatgpt-interactive-header-names-session';
import { requestScopeLeaseClear } from './chatgpt-interactive-request-scope-session';
import {
  bounded,
  DEADLINE,
  disposableNavigation,
  poll,
  POLL_MS,
  readPinnedMain,
  safeId,
  timeout,
  tryAcquireChatGptGrammarFlight,
  type BrowserApi,
  type Run,
  type Terminal,
} from './chatgpt-request-grammar-probe';

function browserApi(): BrowserApi {
  return { tabs: chrome.tabs, scripting: chrome.scripting };
}

function session(): GrammarSession {
  return new GrammarSession(chrome.storage.session);
}

type SessionRecord = Awaited<ReturnType<GrammarSession['read']>>;

function view(record: SessionRecord, live: boolean): InteractiveGrammarView {
  if (!record) return { state: 'idle' };
  if (record.phase === 'final') return { state: 'final', record };
  const runId = record.runId;
  if (!live || record.phase === 'blocked')
    return { state: 'interrupted', runId, cleanup: 'uncertain' };
  const phase =
    record.phase === 'staged' || Date.now() >= record.deadlineAt
      ? 'finishing'
      : record.phase === 'ready'
        ? 'ready'
        : 'preparing';
  return { state: 'running', runId, phase };
}

/** Reconciliation is cleanup-only. The create-to-bind gap has no recoverable tab identity. */
async function reconcile(
  store: GrammarSession,
  record: ActiveGrammarRecord
): Promise<SessionRecord> {
  if (record.phase === 'creating') return record;
  if (record.phase === 'reserved')
    return store.replace(
      record,
      finalRecord(record, { status: 'interrupted', cleanup: 'not-created' }, Date.now())
    );
  if (!('owner' in record)) return record;
  const closed =
    record.phase === 'blocked'
      ? await confirmedGrammarTabAbsent(record.owner.tabId)
      : await closeInteractiveGrammarTab(browserApi(), record.owner, true);
  if (!closed)
    return record.phase === 'blocked'
      ? record
      : store.replace(record, {
          ...identityOf(record),
          phase: 'blocked',
          owner: record.owner,
        });
  return store.replace(record, finalRecord(record, closedOutcome(record), Date.now()));
}

let liveRunId: string | undefined;

/** Read-only admission under the shared flight. Only our own start/read may reconcile. */
export async function interactiveGrammarLeaseClear(): Promise<boolean> {
  try {
    const record = await session().read();
    return !record || record.phase === 'final';
  } catch {
    // An invalid lease must not authorize another tab.
  }
  return false;
}

async function otherObservationLeasesClear(): Promise<boolean> {
  return (await Promise.all([headerNamesLeaseClear(), requestScopeLeaseClear()])).every(Boolean);
}

export async function readInteractiveGrammar(): Promise<InteractiveGrammarView> {
  const release = tryAcquireChatGptGrammarFlight();
  try {
    const store = session();
    const record = await store.read();
    if (!record || record.phase === 'final') return view(record, false);
    return release
      ? view(await reconcile(store, record), false)
      : view(record, record.runId === liveRunId);
  } catch {
    return SESSION_UNAVAILABLE;
  } finally {
    release?.();
  }
}

async function sourceStillSelected(
  run: Run,
  source: ChatGptRequestGrammarTarget
): Promise<boolean> {
  if (run.remaining() <= 0) throw DEADLINE;
  const selected = selectedChatGptRequestGrammarTarget(
    await bounded(run.api.tabs.query({ active: true, currentWindow: true }), run.remaining())
  );
  if (run.remaining() <= 0) throw DEADLINE;
  return (
    selected?.tabId === source.tabId &&
    selected.windowId === source.windowId &&
    selected.url === source.url
  );
}

class InteractiveGrammarRun {
  private record: ActiveGrammarRecord;
  private owner?: OwnedGrammarTab;
  private readonly nonce = crypto.randomUUID();
  private readonly marker = grammarMarker(this.nonce);

  constructor(
    identity: InteractiveIdentity,
    private readonly source: ChatGptRequestGrammarTarget,
    private readonly store: GrammarSession,
    private readonly run: Run
  ) {
    this.record = { ...identity, phase: 'reserved' };
  }

  async reserve(previous: SessionRecord): Promise<void> {
    await this.store.replace(previous, this.record);
  }

  private async transition(next: ActiveGrammarRecord): Promise<void> {
    await this.store.replace(this.record, next);
    this.record = next;
  }

  private async stopBeforeCreate(code: 'worker-timeout' | 'source-required' | 'tab-unavailable') {
    await this.store.replace(
      this.record,
      finalRecord(this.record, stopChatGptRequestGrammar(code), Date.now())
    );
  }

  async execute(identity: InteractiveIdentity): Promise<void> {
    let attempted = false;
    let terminal: Terminal;
    try {
      await this.transition({ ...identity, phase: 'creating' });
      if (!(await sourceStillSelected(this.run, this.source)))
        return await this.stopBeforeCreate('source-required');
      attempted = true;
      let tab: Awaited<ReturnType<BrowserApi['tabs']['create']>>;
      try {
        const creation = this.run.api.tabs.create({
          windowId: this.source.windowId,
          url: this.marker,
          active: false,
        });
        tab = await this.waitForCreation(creation);
      } catch {
        // A rejected create promise is definitive no-tab evidence. Only a
        // never-settled or resolved-unusable create keeps the ownership gap.
        return await this.stopBeforeCreate('tab-unavailable');
      }
      // Never replace the source tab or guess an ID if the create result is unusable.
      if (!safeId(tab.id) || tab.id === this.source.tabId) return;
      this.owner = {
        tabId: tab.id,
        windowId: this.source.windowId,
        nonce: this.nonce,
        documentId: null,
        allowActive: false,
      };
      await this.transition({ ...identity, phase: 'bound', owner: this.owner });
      terminal =
        tab.windowId === this.owner.windowId
          ? await this.observe(identity, this.owner)
          : { status: 'stopped', code: 'navigation-changed' };
    } catch (error) {
      if (!attempted) {
        await this.stopBeforeCreate(error === DEADLINE ? 'worker-timeout' : 'tab-unavailable');
        return;
      }
      terminal =
        error === DEADLINE ? timeout(this.run) : { status: 'stopped', code: 'tab-unavailable' };
    }
    if (this.owner) await this.finish(identity, this.owner, terminal);
  }

  private async waitForCreation(creation: ReturnType<BrowserApi['tabs']['create']>) {
    try {
      return await bounded(creation, this.run.remaining());
    } catch (error) {
      if (error !== DEADLINE) throw error;
      // Do not observe after the deadline, but keep ownership until the exact late ID settles.
      return creation;
    }
  }

  private observe(identity: InteractiveIdentity, owner: OwnedGrammarTab) {
    const { tabId, nonce } = owner;
    return poll(this.run, tabId, nonce, this.marker, {
      pinned: async documentId => {
        this.owner = { ...owner, documentId };
        await this.transition({ ...identity, phase: 'pinned', owner: this.owner });
      },
      ready: async documentId =>
        this.activate(identity, { ...owner, documentId, allowActive: true }),
      allowsActive: () => this.owner?.allowActive === true,
    });
  }

  private async activate(identity: InteractiveIdentity, owner: OwnedGrammarTab) {
    // The ready checkpoint precedes any user-facing activation. A terminal wire skips this path.
    await this.transition({ ...identity, phase: 'ready', owner });
    if (this.run.remaining() <= 0) throw DEADLINE;
    const { tabId, windowId, nonce, documentId } = owner;
    if (documentId === null) return { status: 'stopped', code: 'result-invalid' } as const;
    const tab = await bounded(this.run.api.tabs.get(tabId), this.run.remaining());
    if (
      tab.id !== tabId ||
      disposableNavigation(tab, this.marker, windowId, false, true) !== 'target'
    )
      return { status: 'stopped', code: 'navigation-changed' } as const;
    if (this.run.remaining() <= 0) throw DEADLINE;
    // Keep the document-pinned MAIN read as the last awaited validation before
    // activation; the following poll revalidates the same document afterwards.
    const terminal = await readPinnedMain(this.run, tabId, documentId, nonce);
    if (this.run.remaining() <= 0) throw DEADLINE;
    if (terminal) return terminal;
    this.owner = owner;
    await bounded(chrome.tabs.update(tabId, { active: true }), this.run.remaining());
    return undefined;
  }

  private async finish(identity: InteractiveIdentity, owner: OwnedGrammarTab, terminal: Terminal) {
    try {
      await this.transition({
        ...identity,
        phase: 'staged',
        owner,
        evidence: { terminal, milestones: this.run.milestones },
      });
    } catch {
      // Never publish an unstaged observation, but still try to close our in-memory owned tab.
    }
    const closed = await closeInteractiveGrammarTab(this.run.api, owner, false);
    if (!closed) return this.transition({ ...identity, phase: 'blocked', owner });
    await this.store.replace(
      this.record,
      finalRecord(this.record, closedOutcome(this.record), Date.now())
    );
  }
}

function executeDetached(
  operation: InteractiveGrammarRun,
  identity: InteractiveIdentity,
  release: () => void
) {
  liveRunId = identity.runId;
  // No popup callback or port owns this lifecycle. Losing sendResponse cannot cancel it.
  void operation
    .execute(identity)
    .catch(() => {
      // The last durable lease is reconciled on the next read; never retry the action.
    })
    .finally(() => {
      liveRunId = undefined;
      release();
    });
}

export async function startInteractiveGrammar(
  source: ChatGptRequestGrammarTarget,
  permitted: () => Promise<boolean>
): Promise<InteractiveGrammarView> {
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return { state: 'error', code: 'operation-in-progress' };
  let handedOff = false;
  const startedAt = Date.now();
  const deadlineAt = startedAt + CHATGPT_GRAMMAR_WORKER_MS;
  try {
    const store = session();
    const previous = await store.read();
    if (previous && previous.phase !== 'final')
      return view(await reconcile(store, previous), false);
    const run: Run = {
      api: browserApi(),
      remaining: () => deadlineAt - Date.now(),
      pollMs: POLL_MS,
      activeWindowId: source.windowId,
      milestones: { birthVerified: false, mainReaderReached: false, observerReady: false },
    };
    if (run.remaining() <= 0) throw DEADLINE;
    if (!(await bounded(permitted(), run.remaining())))
      return { state: 'error', code: 'permission-unavailable' };
    if (!(await sourceStillSelected(run, source)))
      return { state: 'error', code: 'source-required' };
    const runId = crypto.randomUUID();
    if (previous?.runId === runId) return SESSION_UNAVAILABLE;
    if (!(await bounded(otherObservationLeasesClear(), run.remaining())))
      return { state: 'error', code: 'operation-in-progress' };
    if (run.remaining() <= 0) throw DEADLINE;
    const identity = {
      schema: INTERACTIVE_GRAMMAR_SCHEMA,
      kind: 'interactive-show-more',
      runId,
      startedAt,
      deadlineAt,
    } as const;
    const operation = new InteractiveGrammarRun(identity, source, store, run);
    await operation.reserve(previous);
    handedOff = true;
    executeDetached(operation, identity, release);
    return { state: 'running', runId, phase: 'preparing' };
  } catch (error) {
    return error === DEADLINE ? { state: 'error', code: 'worker-timeout' } : SESSION_UNAVAILABLE;
  } finally {
    if (!handedOff) release();
  }
}
