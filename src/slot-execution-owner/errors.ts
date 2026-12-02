export type SlotOwnerErrorCode =
  | 'invalid-input'
  | 'invalid-options'
  | 'limit-exceeded'
  | 'capacity'
  | 'unavailable'
  | 'unsupported'
  | 'corrupt'
  | 'open-failed'
  | 'open-blocked'
  | 'open-timeout'
  | 'closed'
  | 'version-changed'
  | 'conflict'
  | 'quota-exceeded'
  | 'transaction-aborted'
  | 'transaction-outcome-unknown';

export class SlotOwnerError extends Error {
  constructor(readonly code: SlotOwnerErrorCode) {
    super(code);
    this.name = 'SlotOwnerError';
  }
}
