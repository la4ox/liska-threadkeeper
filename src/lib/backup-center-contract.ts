import { collectorFields } from './account-slot-read-contract';
import { backupSource } from './backup-center-launch';
import type { RequestScopeSource } from './chatgpt-interactive-request-scope-contract';
import {
  REQUEST_SCOPE_MAX_TIMESTAMP,
  isRequestScopeNonce,
} from './chatgpt-interactive-request-scope-wire';
import {
  SCOPE_BINDING_ACK,
  SCOPE_BINDING_HANDLE_MS,
  type ScopeBindingTarget,
} from './chatgpt-local-scope-binding-contract';
import { validRevision, validSlotId } from './chatgpt-local-slot-contract';
import { GRAMMAR_DOCUMENT } from './chatgpt-request-grammar-contract';

export const BACKUP_LIST = 'backupCenterListChatGptSlots';
export const BACKUP_INSPECT = 'backupCenterInspectChatGptScope';
export const BACKUP_OBSERVE = 'backupCenterObserveChatGptScope';
export const BACKUP_RETAIN = 'backupCenterRetainChatGptScope';
export const BACKUP_FORGET = 'backupCenterForgetChatGptScope';
// Private page only: an absent Inspect cannot arm a new observation, or
// the launch link was lost between Inspect and Observe. Never a write reply.
export const BACKUP_REOPEN_REQUIRED = 'backup-center/reopen-from-chatgpt/1';
const actions = [
  BACKUP_LIST,
  BACKUP_INSPECT,
  BACKUP_OBSERVE,
  BACKUP_RETAIN,
  BACKUP_FORGET,
] as const;
export type BackupAction = (typeof actions)[number];
export const BACKUP_CAPSULE_SCHEMA = 'liska-backup-center-scope-custody/1';

export interface BackupDocument {
  readonly tabId: number;
  readonly documentId: string;
}

/** Not a request-scope value: an opaque, single-use capability for one finalized run. */
export interface BackupCapsule {
  readonly schema: typeof BACKUP_CAPSULE_SCHEMA;
  readonly nonce: string;
  readonly runId: string;
  readonly finishedAt: number;
  readonly expiresAt: number;
  readonly page: BackupDocument;
  readonly source: RequestScopeSource;
  readonly target: ScopeBindingTarget;
  readonly acknowledgement: typeof SCOPE_BINDING_ACK;
}

export type BackupRequest =
  | Readonly<{ action: typeof BACKUP_LIST; source: RequestScopeSource }>
  | Readonly<{
      action: typeof BACKUP_INSPECT | typeof BACKUP_FORGET;
      source: RequestScopeSource;
      target: ScopeBindingTarget;
    }>
  | Readonly<{
      action: typeof BACKUP_OBSERVE;
      source: RequestScopeSource;
      target: ScopeBindingTarget;
      acknowledgement: typeof SCOPE_BINDING_ACK;
    }>
  | Readonly<{
      action: typeof BACKUP_RETAIN;
      capsule: BackupCapsule;
    }>;

export function isBackupAction(value: unknown): value is BackupAction {
  return actions.some(action => action === value);
}

export function snapshotBackupDocument(
  tabId: unknown,
  documentId: unknown
): BackupDocument | undefined {
  if (
    typeof tabId === 'number' &&
    validRevision(tabId) &&
    typeof documentId === 'string' &&
    GRAMMAR_DOCUMENT.test(documentId)
  )
    return Object.freeze({ tabId, documentId });
}

function snapshotSource(raw: unknown) {
  const fields = collectorFields(raw, ['tabId', 'windowId']);
  return fields && backupSource(fields.tabId, fields.windowId);
}

function snapshotTarget(raw: unknown): ScopeBindingTarget | undefined {
  const row = collectorFields(raw, ['slotId', 'expectedRevision']);
  if (row && validSlotId(row.slotId) && validRevision(row.expectedRevision))
    return Object.freeze({ slotId: row.slotId, expectedRevision: row.expectedRevision });
}

export function snapshotBackupCapsule(raw: unknown): BackupCapsule | undefined {
  try {
    const row = collectorFields(raw, [
      'schema',
      'nonce',
      'runId',
      'finishedAt',
      'expiresAt',
      'page',
      'source',
      'target',
      'acknowledgement',
    ]);
    if (!row || row.schema !== BACKUP_CAPSULE_SCHEMA || row.acknowledgement !== SCOPE_BINDING_ACK)
      return;
    const { nonce, runId, finishedAt, expiresAt } = row;
    if (
      !isRequestScopeNonce(nonce) ||
      !isRequestScopeNonce(runId) ||
      !validRevision(finishedAt) ||
      finishedAt > REQUEST_SCOPE_MAX_TIMESTAMP ||
      expiresAt !== finishedAt + SCOPE_BINDING_HANDLE_MS
    )
      return;
    const sender = collectorFields(row.page, ['tabId', 'documentId']);
    const page = sender && snapshotBackupDocument(sender.tabId, sender.documentId);
    const source = snapshotSource(row.source);
    const target = snapshotTarget(row.target);
    if (page && source && target && page.tabId !== source.tabId)
      return Object.freeze({
        schema: BACKUP_CAPSULE_SCHEMA,
        nonce,
        runId,
        finishedAt,
        expiresAt,
        page,
        source,
        target,
        acknowledgement: SCOPE_BINDING_ACK,
      });
  } catch {
    // Never carry original fields or thrown values across this boundary.
  }
}

export function capsuleCurrent(capsule: BackupCapsule, now: number): boolean {
  return now >= capsule.finishedAt && now < capsule.expiresAt;
}

export function capsuleMatches(
  capsule: BackupCapsule,
  source: RequestScopeSource,
  target: ScopeBindingTarget
): boolean {
  return (
    capsule.source.tabId === source.tabId &&
    capsule.source.windowId === source.windowId &&
    capsule.target.slotId === target.slotId &&
    capsule.target.expectedRevision === target.expectedRevision
  );
}

export function snapshotBackupRequest(
  raw: unknown,
  entry: PropertyDescriptor
): BackupRequest | undefined {
  try {
    const action: unknown = entry.value;
    if (!isBackupAction(action)) return;
    if (action === BACKUP_RETAIN) {
      const row = collectorFields(raw, ['action', 'capsule'], entry);
      const capsule = row && snapshotBackupCapsule(row.capsule);
      if (capsule) return Object.freeze({ action, capsule });
      return;
    }
    const fields = ['action', 'source'];
    if (action !== BACKUP_LIST) fields.push('target');
    if (action === BACKUP_OBSERVE) fields.push('acknowledgement');
    const row = collectorFields(raw, fields, entry);
    const source = row && snapshotSource(row.source);
    if (!row || !source) return;
    if (action === BACKUP_LIST) return Object.freeze({ action, source });
    const target = snapshotTarget(row.target);
    if (!target) return;
    if (action !== BACKUP_OBSERVE) return Object.freeze({ action, source, target });
    if (row.acknowledgement === SCOPE_BINDING_ACK)
      return Object.freeze({ action, source, target, acknowledgement: SCOPE_BINDING_ACK });
  } catch {
    // Strict original own envelope, no generic normalization.
  }
}

export function backupPrepared(capsule: BackupCapsule) {
  return Object.freeze({ code: 'prepared' as const, capsule });
}

export function snapshotBackupPrepared(raw: unknown) {
  try {
    const row = collectorFields(raw, ['code', 'capsule']);
    if (row?.code !== 'prepared') return;
    const capsule = snapshotBackupCapsule(row.capsule);
    if (capsule) return backupPrepared(capsule);
  } catch {
    // An invalid or lost delivery is never recoverable.
  }
}
