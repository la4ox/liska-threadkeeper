import { deriveClaudeResponseScopeKey as derive } from '../claude-baseline/account-admission';

/** Browser crypto port only. The pure admission domain owns the single scope recipe. */
export const deriveClaudeResponseScopeKey = (
  organization: string | null,
  workspace: string | null
) =>
  derive(
    organization,
    workspace,
    async text =>
      new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  );
