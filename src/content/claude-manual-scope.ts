import { deriveClaudeResponseScopeKey } from '../lib/claude-response-scope';

/** The route ID was only a hint. Both bindings must come from this response. */
export async function matchesClaudeManualScope(
  headers: Headers,
  organization: string,
  expectedScopeKey: string
): Promise<boolean> {
  const observedOrganization = headers.get('anthropic-organization-id');
  const observedWorkspace = headers.get('anthropic-workspace-id');
  if (observedOrganization !== organization) return false;
  return (
    (await deriveClaudeResponseScopeKey(observedOrganization, observedWorkspace)) ===
    expectedScopeKey
  );
}
