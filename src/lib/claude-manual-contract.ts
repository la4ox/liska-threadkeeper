import { collectorFields, isSlotId } from './account-slot-read-contract';
import { snapshotCollectorSource, type CollectorSource } from './claude-account-collector-contract';

export const MANUAL_ACTION = 'claudeManualBaseline';
export const MANUAL_ASSERTION = 'same-visible-personal-claude-context';
type Command = 'inspect' | 'start' | 'recover';
export type ManualRequest = {
  action: typeof MANUAL_ACTION;
  command: Command;
  slotId: string;
  source: CollectorSource;
  assertion?: typeof MANUAL_ASSERTION;
};
export function readManualRequest(raw: unknown): ManualRequest | undefined {
  const base = ['action', 'command', 'slotId', 'source'];
  const v = collectorFields(raw, base) ?? collectorFields(raw, [...base, 'assertion']);
  if (!v || v.action !== MANUAL_ACTION || !isSlotId(v.slotId)) return;
  if (v.command !== 'inspect' && v.command !== 'start' && v.command !== 'recover') return;
  if (v.command === 'start' ? v.assertion !== MANUAL_ASSERTION : 'assertion' in v) return;
  const source = snapshotCollectorSource(v.source);
  if (source)
    return {
      action: MANUAL_ACTION,
      command: v.command,
      slotId: v.slotId,
      source,
      ...(v.command === 'start' ? { assertion: MANUAL_ASSERTION } : {}),
    };
}
export const MANUAL_STATES = [
  'none',
  'eligible',
  'reserved',
  'in-flight',
  'confirmed',
  'confirmed-empty',
  'destination-unverified',
  'partial',
  'scope-stopped',
  'unknown',
  'stopped',
] as const;
export type ManualState = (typeof MANUAL_STATES)[number];
export function manualReceipt(state: ManualState, charged: 0 | 1 = 0, verifiedArtifacts = 0) {
  return {
    schema: 'liska-claude-manual-progress/1' as const,
    state,
    charged,
    verifiedArtifacts,
    paused: true as const,
    accountComplete: false as const,
  };
}
export type ManualReceipt = ReturnType<typeof manualReceipt>;
function validCounts(state: ManualState, charge: number, count: number) {
  if (charge === 0)
    return ['none', 'eligible', 'stopped', 'unknown'].includes(state) && count === 0;
  switch (state) {
    case 'confirmed':
      return count === 3;
    case 'confirmed-empty':
      return count === 2;
    case 'destination-unverified':
      return count === 0 || count === 2 || count === 3;
    case 'reserved':
    case 'scope-stopped':
      return count === 0;
    case 'partial':
    case 'stopped':
    case 'unknown':
    case 'in-flight':
      return true;
    default:
      return false;
  }
}
export function readManualReceipt(raw: unknown): ManualReceipt | undefined {
  const v = collectorFields(raw, [
    'schema',
    'state',
    'charged',
    'verifiedArtifacts',
    'paused',
    'accountComplete',
  ]);
  if (
    !v ||
    v.schema !== 'liska-claude-manual-progress/1' ||
    v.paused !== true ||
    v.accountComplete !== false ||
    !MANUAL_STATES.includes(v.state as ManualState) ||
    (v.charged !== 0 && v.charged !== 1) ||
    typeof v.verifiedArtifacts !== 'number' ||
    !Number.isInteger(v.verifiedArtifacts) ||
    v.verifiedArtifacts < 0 ||
    v.verifiedArtifacts > 3
  )
    return;
  const state = v.state as ManualState;
  if (!validCounts(state, v.charged, v.verifiedArtifacts)) return;
  return manualReceipt(state, v.charged, v.verifiedArtifacts);
}
