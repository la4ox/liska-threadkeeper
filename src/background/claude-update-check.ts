import { openSelectedSlotReader } from '../account-catalog-owner/selected-reader';
import { openPausedReader } from '../slot-execution-owner/reader';
import { admitClaudeAccountCatalog } from '../claude-baseline/account-admission';
import {
  CLAUDE_MANUAL_VISIBLE_PERSONAL_CONTEXT,
  type ClaudeAccountScopeSha256,
} from '../claude-baseline/account-admission-contracts';
import { compareClaudeListTokens, observeClaudeTerminalListPage } from '../update-discovery/claude';
import {
  CHECK_CLAUDE_UPDATES,
  isUpdateCode,
  readUpdateCheck,
  updateReceipt,
  type UpdateCode,
  type UpdateCheckRequest,
} from '../lib/claude-update-check-contract';
import {
  CollectorSession,
  CollectorStop,
  type CollectorBrowser,
} from './claude-account-collector-lifecycle';
import { collectClaudeAccountPages } from './claude-account-collector-page';
import { snapshotCollectorProjection } from './claude-account-collector-projection';

interface Dependencies extends Omit<UpdateCheckRequest, 'action'> {
  operations: Set<number>;
  permitted: () => Promise<boolean>;
  browser?: CollectorBrowser;
  now?: () => number;
  timeoutMs?: number;
  indexedDB?: IDBFactory;
  openCatalog?: typeof openSelectedSlotReader;
  openPaused?: typeof openPausedReader;
  sha256?: ClaudeAccountScopeSha256;
}
type Catalog = Awaited<ReturnType<typeof openSelectedSlotReader>>;
type Paused = Awaited<ReturnType<typeof openPausedReader>>;
type Record = NonNullable<Awaited<ReturnType<Paused['read']>>>;
type Projection = Extract<ReturnType<typeof snapshotCollectorProjection>, { kind: 'projected' }>;
class CheckStop extends Error {
  constructor(readonly code: UpdateCode) {
    super(code);
  }
}
const hashScope: ClaudeAccountScopeSha256 = async text =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

async function selected(reader: Catalog, slotId: string) {
  const data = await reader.read(slotId);
  if (
    !data ||
    data.slot.provider !== 'claude' ||
    data.slot.slotId !== slotId ||
    data.owners.length !== 1
  )
    return;
  const owner = data.owners[0];
  if (
    owner.provider !== 'claude' ||
    owner.slotId !== slotId ||
    owner.revision !== 0 ||
    owner.phase !== 'paused'
  )
    return;
  const { provider, scopeKey, collectionId } = owner;
  return { owner, ref: { provider, slotId, scopeKey, collectionId }, bytes: JSON.stringify(data) };
}
function bound(record: Record | null, row: NonNullable<Awaited<ReturnType<typeof selected>>>) {
  // Both readers return detached, canonical native rows. Compare complete canonical
  // serializations (the UTF-8 byte encoder used by both codecs is deterministic).
  return (
    record !== null &&
    record.phase === 'paused' &&
    record.revision === 0 &&
    JSON.stringify(record.sourceOwner) === JSON.stringify(row.owner) &&
    JSON.stringify(record.seed.owner) === JSON.stringify(row.ref)
  );
}
function comparison(scopeKey: string, projection: Projection, record: Record) {
  const page = observeClaudeTerminalListPage({
    request: {
      method: 'GET',
      route: 'chat_conversations_v2',
      query: { limit: 30, offset: 0, archived: false, consistency: 'strong' },
    },
    scope: { key: scopeKey, organizationBinding: 'resolved', workspaceBinding: 'resolved' },
    response: { status: 200, body: projection.input.activePage.body },
  });
  if (page.kind !== 'observed_page') throw new CheckStop('admission-rejected');
  const targets = new Map(record.seed.targets.map(target => [target.conversationId, target]));
  const counts = {
    baseline: targets.size,
    observed: page.records.length,
    same: 0,
    changed: 0,
    incomparable: 0,
    new: 0,
    notObserved: targets.size,
  };
  for (const current of page.records) {
    const prior = targets.get(current.conversationId);
    if (!prior) {
      counts.new++;
      continue;
    }
    counts.notObserved--;
    const result = compareClaudeListTokens(
      {
        scopeKey: record.seed.owner.scopeKey,
        conversationId: prior.conversationId,
        ...(prior.marker ? { marker: prior.marker } : {}),
      },
      { scopeKey: page.scopeKey, ...current }
    );
    if (result.kind === 'same_token') counts.same++;
    else if (result.kind === 'different_token') counts.changed++;
    else counts.incomparable++;
  }
  return counts;
}
function stopCode(error: unknown, fallback: UpdateCode): UpdateCode {
  return (error instanceof CollectorStop || error instanceof CheckStop) && isUpdateCode(error.code)
    ? error.code
    : fallback;
}

/** One manual observation. The account reader and execution reader have no write methods. */
// eslint-disable-next-line max-lines-per-function, complexity -- One deadline and cleanup owner spans both read handles and the pinned observation.
export async function checkClaudeUpdates(deps: Dependencies) {
  const request = readUpdateCheck({
    action: CHECK_CLAUDE_UPDATES,
    source: deps.source,
    slotId: deps.slotId,
  });
  if (!request) return updateReceipt('invalid-message');
  const now = deps.now ?? Date.now,
    deadline = now() + Math.min(20000, Math.max(1, deps.timeoutMs ?? 20000));
  const sessionToken = crypto.randomUUID();
  const session = new CollectorSession(
    deps.browser ?? chrome,
    deps.operations,
    deadline,
    now,
    sessionToken,
    request.source
  );
  let catalog: Catalog | undefined, paused: Paused | undefined;
  const closeStores = async () => {
    const a = catalog,
      b = paused;
    catalog = undefined;
    paused = undefined;
    const closed = await Promise.allSettled([a, b].map(async handle => handle?.close()));
    if (closed.some(result => result.status === 'rejected')) throw new CheckStop('cleanup-failed');
  };
  const options = () => ({
    indexedDB: deps.indexedDB,
    timeoutMs: Math.min(5000, Math.max(1, deadline - now())),
  });
  let progress = { dispatch: 0, page: 0 },
    fallback: UpdateCode = 'document-unavailable';
  let result = updateReceipt('result-invalid');
  try {
    await session.select();
    fallback = 'permission-unavailable';
    if (!(await session.wait(deps.permitted))) throw new CheckStop(fallback);
    await session.verify();
    fallback = 'baseline-unavailable';
    await session.wait(async () => {
      catalog = await (deps.openCatalog ?? openSelectedSlotReader)(options());
    });
    const before = await session.wait(() => selected(catalog!, request.slotId));
    if (!before) throw new CheckStop(fallback);
    await session.wait(async () => {
      paused = await (deps.openPaused ?? openPausedReader)(options());
    });
    const record = await session.wait(() => paused!.read(before.ref));
    if (!record || !bound(record, before)) throw new CheckStop(fallback);
    const initial = JSON.stringify(record);
    fallback = 'source-verification-unavailable';
    await session.verify();
    await session.arm();
    await session.verify();
    const projection = snapshotCollectorProjection(
      await session.pinned(collectClaudeAccountPages, [request.source.url, deadline, sessionToken]),
      request.source.url.slice(-36)
    );
    if (!projection) throw new CheckStop('result-invalid');
    progress = projection.progress;
    await session.disarm();
    await session.verify();
    if (projection.kind === 'stopped') throw new CheckStop(projection.code);
    const admitted = await session.wait(() =>
      admitClaudeAccountCatalog(
        { ...projection.input, manualAttestation: CLAUDE_MANUAL_VISIBLE_PERSONAL_CONTEXT },
        deps.sha256 ?? hashScope
      )
    );
    if (admitted.kind !== 'admitted')
      throw new CheckStop(admitted.reason === 'hash-failed' ? 'hash-failed' : 'admission-rejected');
    const scope = admitted.catalog.scopeKey;
    if (scope !== before.owner.scopeKey || scope !== record.seed.owner.scopeKey)
      throw new CheckStop('scope-mismatch');
    const counts = comparison(scope, projection, record);
    fallback = 'baseline-changed';
    const after = await session.wait(() => selected(catalog!, request.slotId));
    if (!after || after.bytes !== before.bytes) throw new CheckStop(fallback);
    const final = await session.wait(() => paused!.read(after.ref));
    if (!bound(final, after) || JSON.stringify(final) !== initial) throw new CheckStop(fallback);
    await session.wait(closeStores);
    await session.verify();
    result = updateReceipt('compared', progress, counts);
  } catch (error) {
    result = updateReceipt(stopCode(error, fallback), progress);
  } finally {
    if (!(await session.close(closeStores)) && result.status === 'compared')
      result = updateReceipt('cleanup-failed', progress);
  }
  try {
    session.check();
  } catch (error) {
    return updateReceipt(stopCode(error, 'source-verification-unavailable'), progress);
  }
  return result;
}
