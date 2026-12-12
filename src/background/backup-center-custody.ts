import { collectorFields } from '../lib/account-slot-read-contract';
import {
  BACKUP_CAPSULE_SCHEMA,
  capsuleCurrent,
  snapshotBackupCapsule,
  type BackupCapsule,
  type BackupDocument,
} from '../lib/backup-center-contract';
import { isScopeDigest } from '../lib/chatgpt-interactive-request-scope-wire';
import {
  SCOPE_BINDING_ACK,
  SCOPE_BINDING_HANDLE_MS,
  type ScopeBindingTarget,
} from '../lib/chatgpt-local-scope-binding-contract';
import type { ChatGptRequestGrammarTarget } from '../lib/chatgpt-request-grammar-contract';
import {
  RequestScopeSession,
  type LiveObservedScopeReceipt,
} from './chatgpt-interactive-request-scope-session';

const COMMITMENT_KEY = 'chatGptBackupCenterCommitmentV1';

async function commitment(value: readonly unknown[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
}

/** One session-only record; no capsule, source URL or second copy of evidence is stored. */
export async function issueBackupCapsule(
  page: BackupDocument,
  source: ChatGptRequestGrammarTarget,
  target: ScopeBindingTarget,
  receipt: LiveObservedScopeReceipt
): Promise<BackupCapsule | undefined> {
  const capsule = snapshotBackupCapsule({
    schema: BACKUP_CAPSULE_SCHEMA,
    nonce: crypto.randomUUID(),
    runId: receipt.runId,
    finishedAt: receipt.finishedAt,
    expiresAt: receipt.finishedAt + SCOPE_BINDING_HANDLE_MS,
    page,
    source: { tabId: source.tabId, windowId: source.windowId },
    target,
    acknowledgement: SCOPE_BINDING_ACK,
  });
  if (!capsule || !capsuleCurrent(capsule, Date.now())) return;
  const sourceProof = await commitment([capsule.nonce, source.url]);
  const proof = await commitment([capsule, receipt, sourceProof]);
  await chrome.storage.session.set({ [COMMITMENT_KEY]: { proof, sourceProof } });
  return capsule;
}

/** Called under both flights. Absence, change or an uncertain spend never enqueues a write. */
export async function consumeBackupCapsule(
  capsule: BackupCapsule,
  currentSourceUrl: () => Promise<string | undefined>
): Promise<LiveObservedScopeReceipt | undefined> {
  const storage = chrome.storage.session;
  const row = collectorFields(await storage.get(COMMITMENT_KEY), [COMMITMENT_KEY]);
  const proofs = row && collectorFields(row[COMMITMENT_KEY], ['proof', 'sourceProof']);
  if (!proofs || !isScopeDigest(proofs.proof) || !isScopeDigest(proofs.sourceProof)) return;
  const current = await new RequestScopeSession(storage).read();
  if (
    current?.phase !== 'final' ||
    current.outcome.status !== 'observed' ||
    current.runId !== capsule.runId ||
    current.finishedAt !== capsule.finishedAt
  )
    return;
  const receipt: LiveObservedScopeReceipt = { ...current, outcome: current.outcome };
  if (proofs.proof !== (await commitment([capsule, receipt, proofs.sourceProof]))) return;
  await storage.remove(COMMITMENT_KEY);
  // Spend first, even if a browser source event has not reached the page yet.
  // This is a tab snapshot, not an atomic lock through the later IndexedDB commit.
  const url = await currentSourceUrl();
  if (!url || proofs.sourceProof !== (await commitment([capsule.nonce, url]))) return;
  if (capsuleCurrent(capsule, Date.now())) return receipt;
}
