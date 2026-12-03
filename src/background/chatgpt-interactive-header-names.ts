import {
  HEADER_NAMES_SESSION_UNAVAILABLE,
  headerNamesView,
  type HeaderNamesIdentity,
  type HeaderNamesView,
} from '../lib/chatgpt-interactive-header-names-contract';
import {
  HEADER_NAMES_SCHEMA,
  HEADER_NAMES_WORKER_MS,
  headerNamesOutcome,
  type HeaderNamesTerminal,
} from '../lib/chatgpt-interactive-header-names-evidence';
import {
  selectedChatGptRequestGrammarTarget,
  type ChatGptRequestGrammarTarget,
} from '../lib/chatgpt-request-grammar-contract';
import {
  closeInteractiveHeaderNamesTab,
  confirmedHeaderNamesTabAbsent,
  headerNamesMarker,
} from './chatgpt-interactive-header-names-cleanup';
import {
  closedOutcome,
  finalRecord,
  HeaderNamesSession,
  identityOf,
  type ActiveHeaderNamesRecord,
  type OwnedHeaderNamesTab,
} from './chatgpt-interactive-header-names-session';
import {
  headerNamesStopped,
  headerNamesTimeout,
  pollHeaderNames,
  readPinnedHeaderNames,
  type HeaderNamesRun,
} from './chatgpt-interactive-header-names-probe';
import { interactiveGrammarLeaseClear } from './chatgpt-interactive-grammar';
import { requestScopeLeaseClear } from './chatgpt-interactive-request-scope-session';
import {
  bounded,
  DEADLINE,
  disposableNavigation,
  safeId,
  tryAcquireChatGptGrammarFlight,
  type BrowserApi,
} from './chatgpt-request-grammar-probe';

const INITIAL = { birthVerified: false, mainReaderReached: false, observerReady: false };

function browserApi(): BrowserApi {
  return { tabs: chrome.tabs, scripting: chrome.scripting };
}

function session(): HeaderNamesSession {
  return new HeaderNamesSession(chrome.storage.session);
}

type SessionRecord = Awaited<ReturnType<HeaderNamesSession['read']>>;

function view(record: SessionRecord, live: boolean): HeaderNamesView {
  if (!record) return headerNamesView({ state: 'idle' });
  if (record.phase === 'final') return headerNamesView({ state: 'final', record });
  const runId = record.runId;
  if (!live || record.phase === 'blocked')
    return headerNamesView({
      state: 'interrupted',
      runId,
      cleanup: 'uncertain',
      code: 'cleanup-uncertain',
    });
  const phase =
    record.phase === 'staged' || Date.now() >= record.deadlineAt
      ? 'finishing'
      : record.phase === 'ready'
        ? 'ready'
        : 'preparing';
  return headerNamesView({ state: 'running', runId, phase });
}

/** Reconciliation is cleanup-only. The create-to-bind gap has no recoverable tab identity. */
async function reconcile(
  store: HeaderNamesSession,
  record: ActiveHeaderNamesRecord
): Promise<SessionRecord> {
  if (record.phase === 'creating') return record;
  if (record.phase === 'reserved')
    return store.replace(
      record,
      finalRecord(
        record,
        headerNamesOutcome(INITIAL, 'not-created', { status: 'interrupted' }),
        Date.now()
      )
    );
  if (!('owner' in record)) return record;
  const closed =
    record.phase === 'blocked'
      ? await confirmedHeaderNamesTabAbsent(record.owner.tabId)
      : await closeInteractiveHeaderNamesTab(browserApi(), record.owner, true);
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

export async function readInteractiveHeaderNames(): Promise<HeaderNamesView> {
  const release = tryAcquireChatGptGrammarFlight();
  try {
    const store = session();
    const record = await store.read();
    if (!record || record.phase === 'final') return view(record, false);
    return release
      ? view(await reconcile(store, record), false)
      : view(record, record.runId === liveRunId);
  } catch {
    return HEADER_NAMES_SESSION_UNAVAILABLE;
  } finally {
    release?.();
  }
}

async function sourceStillSelected(
  run: HeaderNamesRun,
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

class InteractiveHeaderNamesRun {
  private record: ActiveHeaderNamesRecord;
  private owner?: OwnedHeaderNamesTab;
  private readonly nonce = crypto.randomUUID();
  private readonly marker = headerNamesMarker(this.nonce);

  constructor(
    identity: HeaderNamesIdentity,
    private readonly source: ChatGptRequestGrammarTarget,
    private readonly store: HeaderNamesSession,
    private readonly run: HeaderNamesRun
  ) {
    this.record = { ...identity, phase: 'reserved' };
  }

  async reserve(previous: SessionRecord): Promise<void> {
    await this.store.replace(previous, this.record);
  }

  private async transition(next: ActiveHeaderNamesRecord): Promise<void> {
    await this.store.replace(this.record, next);
    this.record = next;
  }

  private async stopBeforeCreate(code: 'worker-timeout' | 'source-required' | 'tab-unavailable') {
    await this.store.replace(
      this.record,
      finalRecord(
        this.record,
        headerNamesOutcome(INITIAL, 'not-created', headerNamesStopped(code)),
        Date.now()
      )
    );
  }

  async execute(identity: HeaderNamesIdentity): Promise<void> {
    let attempted = false;
    let terminal: HeaderNamesTerminal;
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
        error === DEADLINE
          ? headerNamesTimeout(this.run)
          : { status: 'stopped', code: 'tab-unavailable' };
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

  private observe(identity: HeaderNamesIdentity, owner: OwnedHeaderNamesTab) {
    const { tabId, nonce } = owner;
    return pollHeaderNames(this.run, tabId, nonce, this.marker, {
      pinned: async documentId => {
        this.owner = { ...owner, documentId };
        await this.transition({ ...identity, phase: 'pinned', owner: this.owner });
      },
      ready: async documentId =>
        this.activate(identity, { ...owner, documentId, allowActive: true }),
      allowsActive: () => this.owner?.allowActive === true,
    });
  }

  private async activate(identity: HeaderNamesIdentity, owner: OwnedHeaderNamesTab) {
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
    const main = await readPinnedHeaderNames(this.run, tabId, documentId, nonce);
    if (this.run.remaining() <= 0) throw DEADLINE;
    if (main.kind === 'terminal') return main.terminal;
    if (main.kind !== 'ready') return undefined;
    this.owner = owner;
    await bounded(chrome.tabs.update(tabId, { active: true }), this.run.remaining());
    return undefined;
  }

  private async finish(
    identity: HeaderNamesIdentity,
    owner: OwnedHeaderNamesTab,
    terminal: HeaderNamesTerminal
  ) {
    let staged = false;
    try {
      await this.transition({
        ...identity,
        phase: 'staged',
        owner,
        evidence: { terminal, milestones: this.run.milestones },
      });
      staged = true;
    } catch {
      // Never publish an unstaged observation, but still try to close our in-memory owned tab.
    }
    const closed = await closeInteractiveHeaderNamesTab(this.run.api, owner, false);
    if (!closed) return this.transition({ ...identity, phase: 'blocked', owner });
    await this.store.replace(
      this.record,
      finalRecord(
        this.record,
        staged
          ? closedOutcome(this.record)
          : headerNamesOutcome(
              this.run.milestones,
              'closed',
              headerNamesStopped('stale-completion')
            ),
        Date.now()
      )
    );
  }
}

function executeDetached(
  operation: InteractiveHeaderNamesRun,
  identity: HeaderNamesIdentity,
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

async function foreignLeasesClear(store: HeaderNamesSession): Promise<boolean> {
  const [grammar, legacyHeaders, requestScope] = await Promise.all([
    interactiveGrammarLeaseClear(),
    store.legacyLeaseClear(),
    requestScopeLeaseClear(),
  ]);
  return grammar && legacyHeaders && requestScope;
}

export async function startInteractiveHeaderNames(
  source: ChatGptRequestGrammarTarget,
  permitted: () => Promise<boolean>
): Promise<HeaderNamesView> {
  const release = tryAcquireChatGptGrammarFlight();
  if (!release) return headerNamesView({ state: 'error', code: 'operation-in-progress' });
  let handedOff = false;
  const startedAt = Date.now();
  const deadlineAt = startedAt + HEADER_NAMES_WORKER_MS;
  try {
    const store = session();
    const previous = await store.read();
    if (previous && previous.phase !== 'final')
      return view(await reconcile(store, previous), false);
    if (!(await bounded(foreignLeasesClear(store), deadlineAt - Date.now())))
      return headerNamesView({ state: 'error', code: 'operation-in-progress' });
    const run: HeaderNamesRun = {
      api: browserApi(),
      remaining: () => deadlineAt - Date.now(),
      activeWindowId: source.windowId,
      milestones: { ...INITIAL },
    };
    if (run.remaining() <= 0) throw DEADLINE;
    if (!(await bounded(permitted(), run.remaining())))
      return headerNamesView({ state: 'error', code: 'permission-unavailable' });
    if (!(await sourceStillSelected(run, source)))
      return headerNamesView({ state: 'error', code: 'source-required' });
    const runId = crypto.randomUUID();
    if (previous?.runId === runId) return HEADER_NAMES_SESSION_UNAVAILABLE;
    const identity = {
      schema: HEADER_NAMES_SCHEMA,
      kind: 'interactive-header-names',
      runId,
      startedAt,
      deadlineAt,
    } as const;
    const operation = new InteractiveHeaderNamesRun(identity, source, store, run);
    await operation.reserve(previous);
    handedOff = true;
    executeDetached(operation, identity, release);
    return headerNamesView({ state: 'running', runId, phase: 'preparing' });
  } catch (error) {
    return error === DEADLINE
      ? headerNamesView({ state: 'error', code: 'worker-timeout' })
      : HEADER_NAMES_SESSION_UNAVAILABLE;
  } finally {
    if (!handedOff) release();
  }
}
