import type { CandidateCode } from '../lib/claude-candidate-contract';
export class DecisionError extends Error {
  constructor(readonly code: Exclude<CandidateCode, 'recorded' | 'already-recorded'>) {
    super(code);
  }
}
