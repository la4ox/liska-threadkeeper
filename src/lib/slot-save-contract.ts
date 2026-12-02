import { collectorFields } from './account-slot-read-contract';
import { PREVIEW_LIMITS } from './slot-preview-contract';

const codes = [
  'created',
  'already-created',
  'invalid-message',
  'invalid-sender',
  'owner-unavailable',
  'catalog-invalid',
  'hash-failed',
  'conflict',
  'outcome-unknown',
  'storage-unavailable',
] as const;
type Code = (typeof codes)[number];
export function saveView(code: Code, counts = { targets: 0, holds: 0, unresolved: 0 }) {
  return Object.freeze({
    schema: 'liska-claude-slot-paused-receipt/1' as const,
    status: code === 'created' || code === 'already-created' ? code : ('stopped' as const),
    code,
    targets: counts.targets,
    holds: counts.holds,
    unresolved: counts.unresolved,
    decisions: 0,
    operations: 0,
    accountComplete: false,
    executionAuthorized: false,
    providerRequests: 0,
    exportDispatches: 0,
  });
}
export function readSaveView(raw: unknown) {
  try {
    const d = collectorFields(raw, Object.keys(saveView('invalid-message')));
    if (!d || !codes.includes(d.code as Code)) return;
    const { targets, holds, unresolved } = d;
    const count = (n: unknown): n is number =>
      typeof n === 'number' &&
      Number.isSafeInteger(n) &&
      !Object.is(n, -0) &&
      n >= 0 &&
      n <= PREVIEW_LIMITS.targets;
    if (!count(targets) || !count(holds) || !count(unresolved) || holds + unresolved !== targets)
      return;
    const view = saveView(d.code as Code, { targets, holds, unresolved });
    if (view.status === 'stopped' && targets !== 0) return;
    if (Object.entries(view).every(([k, v]) => Object.is(d[k], v))) return view;
  } catch {
    /* Never render unchecked replies. */
  }
}
