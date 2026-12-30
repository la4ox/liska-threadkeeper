import { CHATGPT_CAPTURE_ERROR_CODES } from './chatgpt-capture-contract';
import { CHATGPT_OPAQUE_REPLAY_ERROR_CODES } from './chatgpt-opaque-replay-contract';

// Explicit local-only stops. Shared operation metadata must not import
// the content capture implementation or change the isolated owner's inputs.
const localStops = [
  'route-unavailable',
  'capture-response-invalid',
  'capture-payload-invalid',
  'capture-id-unavailable',
  'capture-id-invalid',
  'runtime-message-failed',
  'capture-integrity-failed',
  'normalization-failed',
  'projection-failed',
] as const;

const replayStops = [
  ...CHATGPT_OPAQUE_REPLAY_ERROR_CODES,
  'runtime-message-timeout',
  'runtime-message-failed',
  'capture-response-invalid',
] as const;

/** A reason for a missing graph, never a receipt for a destination or arbitrary error text. */
export type ChatGptGraphIssue =
  | (typeof CHATGPT_CAPTURE_ERROR_CODES)[number]
  | (typeof localStops)[number]
  | `opaque-replay-${(typeof replayStops)[number]}`;

const graphIssues = new Set<string>([
  ...CHATGPT_CAPTURE_ERROR_CODES,
  ...localStops,
  ...replayStops.map(code => 'opaque-replay-' + code),
]);

export function isChatGptGraphIssue(value: unknown): value is ChatGptGraphIssue {
  return typeof value === 'string' && graphIssues.has(value);
}
