import { collectorFields } from './account-slot-read-contract';
import type { ArchiveCompanionArtifact, ExtensionSettings } from './types';

/** Worker <-> pinned extension content script only. Never a popup payload. */
export type ManualIntent = {
  readonly provider: 'claude';
  readonly conversationId: string;
  readonly conversationKey: `liska-conversation-key/1:${string}`;
  readonly catalogSha256: string;
  readonly operationId: string;
  readonly attemptId: string;
  readonly captureId: string;
  readonly requiredDestinations: readonly ['obsidian'];
};
function obsidianOnly(value: unknown) {
  return (
    Array.isArray(value) &&
    value.length === 1 &&
    Reflect.ownKeys(value).length === 2 &&
    Object.getOwnPropertyDescriptor(value, '0')?.value === 'obsidian'
  );
}
/** The historical multi-destination producer evidence domain remains unwired. */
export function snapshotManualIntent(raw: unknown): ManualIntent {
  const v = collectorFields(raw, [
    'provider',
    'conversationId',
    'conversationKey',
    'catalogSha256',
    'operationId',
    'attemptId',
    'captureId',
    'requiredDestinations',
  ]);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
  function id(val: unknown, prefix: string) {
    return typeof val === 'string' && val.startsWith(prefix) && uuid.test(val.slice(prefix.length));
  }
  if (
    !v ||
    v.provider !== 'claude' ||
    !id(v.conversationId, '') ||
    !id(v.operationId, 'operation-') ||
    !id(v.attemptId, 'attempt-') ||
    !id(v.captureId, 'capture-claude-') ||
    typeof v.conversationKey !== 'string' ||
    !/^liska-conversation-key\/1:[0-9a-f]{64}$/u.test(v.conversationKey) ||
    typeof v.catalogSha256 !== 'string' ||
    !/^[0-9a-f]{64}$/u.test(v.catalogSha256) ||
    !obsidianOnly(v.requiredDestinations)
  )
    throw Error('invalid-intent');
  return Object.freeze({
    ...v,
    requiredDestinations: Object.freeze(['obsidian'] as const),
  }) as ManualIntent;
}
export type ArtifactKind = 'raw' | 'manifest' | 'canonical';
export interface Descriptor {
  kind: ArtifactKind;
  relativePath: string;
  byteLength: number;
  sha256: string;
}
export type PreparedSnapshot = {
  status: 'prepared';
  shape: 'nonempty' | 'empty' | 'partial';
  captureId: string;
  legacyRoutingDigest: string;
  capturedAt: string;
  artifacts: Descriptor[];
};
export type PrepareReply = PreparedSnapshot | { status: 'scope-stopped' | 'unavailable' };
export interface ManualGrant {
  operationId: string;
  attemptId: string;
  captureId: string;
  generation: string;
}
export type ManualGuardRequest = { action: 'claudeManualBeforeDetail'; grant: ManualGrant };
export type ManualArmEcho = { action: 'claudeManualArmEcho'; generation: string };
export type ManualStageRequest =
  | { action: 'claudeManualStage'; step: 'begin'; grant: ManualGrant; descriptor: Descriptor }
  | {
      action: 'claudeManualStage';
      step: 'append';
      grant: ManualGrant;
      kind: 'raw' | 'canonical';
      stageId: string;
      offset: number;
      chunkBase64: string;
    }
  | {
      action: 'claudeManualStage';
      step: 'seal';
      grant: ManualGrant;
      descriptor: Descriptor;
      stageId: string;
    };
export type ManualContentMessage =
  | { action: 'claudeManualArm'; generation: string; conversationId: string }
  | { action: 'claudeManualDisarm'; generation: string }
  | { action: 'claudeManualPrepare'; intent: ManualIntent; scopeKey: string; generation: string }
  | { action: 'claudeManualTake'; captureId: string; kind: ArtifactKind }
  | { action: 'claudeManualRelease'; captureId: string };
export type ManualWriter = (
  settings: ExtensionSettings,
  intent: ManualIntent,
  prepared: PreparedSnapshot,
  descriptor: Descriptor,
  artifact: unknown
) => Promise<'verified' | 'not-dispatched' | 'unknown'>;
export type ManualTakeReply = { artifact: ArchiveCompanionArtifact } | { artifact: null };
