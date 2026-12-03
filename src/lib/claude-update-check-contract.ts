import { collectorFields, isSlotId } from './account-slot-read-contract';
import {
  matchesCollectorStage,
  PAGE_STOP_CODES,
  snapshotCollectorSource,
  type CollectorSource,
} from './claude-account-collector-contract';

export const CHECK_CLAUDE_UPDATES = 'checkClaudeUpdates';
const schema = 'liska-claude-manual-update-check/1';
export interface UpdateCheckRequest {
  action: typeof CHECK_CLAUDE_UPDATES;
  source: CollectorSource;
  slotId: string;
}
export function readUpdateCheck(
  value: unknown,
  entry?: PropertyDescriptor
): UpdateCheckRequest | undefined {
  try {
    const row = collectorFields(value, ['action', 'source', 'slotId'], entry);
    if (row?.action !== CHECK_CLAUDE_UPDATES || !isSlotId(row.slotId)) return;
    const source = snapshotCollectorSource(row.source);
    if (source) return { action: CHECK_CLAUDE_UPDATES, source, slotId: row.slotId };
  } catch {
    return;
  }
}
const codes = [
  ...PAGE_STOP_CODES,
  'invalid-message',
  'invalid-sender',
  'result-invalid',
  'operation-in-progress',
  'permission-unavailable',
  'document-unavailable',
  'document-replaced',
  'active-tab-required',
  'claude-route-required',
  'baseline-unavailable',
  'baseline-changed',
  'scope-mismatch',
  'hash-failed',
  'admission-rejected',
  'cleanup-failed',
  'compared',
] as const;
export type UpdateCode = (typeof codes)[number];
export const isUpdateCode = (value: unknown): value is UpdateCode =>
  codes.includes(value as UpdateCode);
const empty = {
  baseline: 0,
  observed: 0,
  same: 0,
  changed: 0,
  incomparable: 0,
  new: 0,
  notObserved: 0,
};
export type Comparison = typeof empty;
export function updateReceipt(
  code: UpdateCode,
  transport = { dispatch: 0, page: 0 },
  counts: Comparison = empty
) {
  return {
    schema,
    status: code === 'compared' ? ('compared' as const) : ('stopped' as const),
    code,
    dispatch: transport.dispatch,
    page: transport.page,
    ...(code === 'compared' ? counts : empty),
    detailRequests: 0 as const,
    exportDispatches: 0 as const,
    downloads: 0 as const,
  };
}
export type UpdateReceipt = ReturnType<typeof updateReceipt>;
const count = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && !Object.is(v, -0) && v >= 0 && v <= max;
function stage(code: UpdateCode, dispatch: number, page: number) {
  switch (code) {
    case 'baseline-unavailable':
      return dispatch === 0 && page === 0;
    case 'baseline-changed':
    case 'scope-mismatch':
    case 'cleanup-failed':
    case 'compared':
      return dispatch === 2 && page === 2;
    default:
      return matchesCollectorStage(code, { dispatch, page, target: 0, marker: 0 });
  }
}
export function snapshotUpdateReceipt(raw: unknown): UpdateReceipt | undefined {
  try {
    const d = collectorFields(raw, Object.keys(updateReceipt('result-invalid')));
    if (
      !d ||
      !isUpdateCode(d.code) ||
      !count(d.dispatch, 2) ||
      !count(d.page, 2) ||
      !stage(d.code, d.dispatch, d.page)
    )
      return;
    const counts = { ...empty };
    for (const key of Object.keys(counts) as (keyof Comparison)[]) {
      const n = d[key];
      if (!count(n, d.code === 'compared' ? 30 : 0)) return;
      counts[key] = n;
    }
    const intersection = counts.same + counts.changed + counts.incomparable;
    if (
      counts.baseline !== intersection + counts.notObserved ||
      counts.observed !== intersection + counts.new ||
      (d.code === 'compared' && !counts.observed)
    )
      return;
    const canonical = updateReceipt(d.code, { dispatch: d.dispatch, page: d.page }, counts);
    if (Object.entries(canonical).every(([k, v]) => Object.is(d[k], v))) return canonical;
  } catch {
    return;
  }
}
