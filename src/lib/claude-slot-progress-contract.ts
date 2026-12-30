import { collectorFields, isSlotId } from './account-slot-read-contract';

export const CLAUDE_PROGRESS_ACTION = 'inspectClaudeSlotProgress';
const schema = 'liska-claude-slot-progress/1';
const stops = [
  'unavailable',
  'busy',
  'changed',
  'conflict',
  'invalid-request',
  'invalid-sender',
] as const;
const categories = [
  'confirmed',
  'confirmedEmpty',
  'partial',
  'reserved',
  'uncertain',
  'scopeStopped',
  'destinationUnverified',
] as const;
const counts = [
  'seedTargets',
  'held',
  'candidates',
  'untouched',
  'charged',
  ...categories,
] as const;
type Stop = (typeof stops)[number];
export type ProgressCounts = Record<(typeof counts)[number], number>;
const base = { schema, paused: true, accountComplete: false, executionAuthorized: false } as const;
export type ProgressReceipt = typeof base &
  ({ status: Stop } | ({ status: 'observed'; newWorkBlocked: boolean } & ProgressCounts));

export function progressStopped(status: Stop): ProgressReceipt {
  return { ...base, status };
}

export function progressObserved(totals: ProgressCounts, newWorkBlocked: boolean): ProgressReceipt {
  return { ...base, status: 'observed', ...totals, newWorkBlocked };
}

export function readProgressSlot(raw: unknown, action: PropertyDescriptor) {
  try {
    const row = collectorFields(raw, ['action', 'slotId'], action);
    if (row?.action === CLAUDE_PROGRESS_ACTION && isSlotId(row.slotId)) return row.slotId;
  } catch {
    // No target, tab, destination, credentials or caller-supplied counts.
  }
}

// Up to 30 seed rows and 64 later candidate decisions, none caller-selected here.
function boundedCount(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && !Object.is(n, -0) && n >= 0 && n <= 94;
}

function readCounts(row: Record<string, unknown>) {
  const totals = {} as ProgressCounts;
  for (const key of counts) {
    const n = row[key];
    if (!boundedCount(n)) return;
    totals[key] = n;
  }
  const { seedTargets, held, candidates, untouched, charged, reserved, uncertain, scopeStopped } =
    totals;
  if (
    seedTargets > 30 ||
    held > seedTargets ||
    candidates > 64 ||
    charged > 64 ||
    reserved > 1 ||
    charged !== categories.reduce((sum, key) => sum + totals[key], 0) ||
    untouched + charged !== seedTargets - held + candidates ||
    ((reserved || uncertain || scopeStopped || charged === 64) && !row.newWorkBlocked)
  )
    return;
  return totals;
}

/** Separate counters for historical holds and operations. No count implies permission to start. */
export function readProgressReceipt(raw: unknown): ProgressReceipt | undefined {
  try {
    const keys = [...Object.keys(base), 'status'];
    const row =
      collectorFields(raw, keys) ?? collectorFields(raw, [...keys, ...counts, 'newWorkBlocked']);
    if (!row || !Object.entries(base).every(([key, value]) => row[key] === value)) return;
    if (row.status !== 'observed') {
      const code = stops.find(stop => stop === row.status);
      if (code && Object.keys(row).length === keys.length) return progressStopped(code);
      return;
    }
    if (typeof row.newWorkBlocked !== 'boolean') return;
    const totals = readCounts(row);
    if (totals) return progressObserved(totals, row.newWorkBlocked);
  } catch {
    // Only the closed aggregate projection may be displayed.
  }
}
