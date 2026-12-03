import { buildCaptureManifest, type RawCaptureBundle } from '../archive';
import {
  inventoryClaudeRawAssets,
  normalizeClaudeCapture,
  ProviderContentLimitError,
  providerBlockWorkBudget,
  type ClaudeAssetInventory,
  type ProviderBlockWorkBudget,
} from '../archive/normalizers/claude';
import { ARCHIVE_STAGE_MAX_BYTES } from '../lib/archive-stage-contract';
import { MAX_CONTENT_SIZE } from '../lib/constants';
import type {
  ArtifactKind,
  Descriptor,
  ManualIntent,
  PreparedSnapshot,
} from '../lib/claude-manual-private';
import { ARCHIVE_COMPANION_RELATIVE_PATHS } from '../lib/types';
import { sha256Hex } from './capture/response';
import { matchesClaudeManualScope } from './claude-manual-scope';
import {
  captureClaudeDetail,
  preflightDetail,
  CLAUDE_ASSETS_NOT_ATTEMPTED_WARNING,
  CLAUDE_ASSET_INVENTORY_INCOMPLETE_WARNING,
  CLAUDE_DETAIL_CONTENT_UNVERIFIED_WARNING,
  CLAUDE_SCOPE_UNVERIFIED_WARNING,
} from './extractors/claude-api';
import {
  CLAUDE_DETAIL_ARTIFACT_ID,
  ClaudeStructuredCaptureError,
} from './extractors/claude-detail-contract';
import { resolveClaudeManualOrganizationId } from './extractors/claude-detail-route';

const EMPTY_DETAIL_WARNING =
  'This exact Claude detail returned an empty chat_messages array and a null current leaf. This does not verify provider transcript coverage.';
const PARTIAL_DETAIL_WARNING =
  'Claude detail did not establish a usable current leaf and intact returned messages.';

export interface ManualArtifactBytes {
  descriptor: Descriptor;
  bytes: Uint8Array;
}

export type ManualCapture =
  | { status: 'scope-stopped' | 'unavailable' }
  | { status: 'prepared'; prepared: PreparedSnapshot; artifacts: ManualArtifactBytes[] };

const encoder = new TextEncoder();

const evidenceKeys = new Set(['uuid', 'chat_messages', 'current_leaf_message_uuid']);
const maxEncodedEvidenceKeyLength = 6 * 'current_leaf_message_uuid'.length;

function closingQuote(text: string, start: number): number {
  let end = start + 1;
  while (end < text.length && text[end] !== '"') end += text[end] === '\\' ? 2 : 1;
  return end;
}

/** Run on already-validated JSON: JSON.parse alone silently accepts a duplicate decision field. */
function unambiguousDetailKeys(bytes: Uint8Array): boolean {
  const text = new TextDecoder().decode(bytes);
  const seen = new Set<string>();
  let depth = 0;
  let expectKey = true;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char !== '"') {
      if (char === '{' || char === '[') depth += 1;
      else if (char === '}' || char === ']') depth -= 1;
      else if (char === ',' && depth === 1) expectKey = true;
      continue;
    }
    const start = index;
    index = closingQuote(text, start);
    if (depth !== 1 || !expectKey) continue;
    expectKey = false;
    if (index - start > maxEncodedEvidenceKeyLength + 1) continue;
    const key = JSON.parse(text.slice(start, index + 1)) as string;
    if (!evidenceKeys.has(key)) continue;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

function detailShape(raw: unknown): PreparedSnapshot['shape'] {
  // The ordinary preflight has already verified that this is an object for the exact UUID.
  const { chat_messages, current_leaf_message_uuid } = raw as Record<string, unknown>;
  if (!Array.isArray(chat_messages)) return 'partial';
  if (chat_messages.length === 0) return current_leaf_message_uuid === null ? 'empty' : 'partial';
  if (
    typeof current_leaf_message_uuid !== 'string' ||
    chat_messages.some(message => message?.truncated === true)
  )
    return 'partial';
  return 'nonempty';
}

async function encodedArtifact(
  kind: Exclude<ArtifactKind, 'raw'>,
  value: unknown
): Promise<ManualArtifactBytes> {
  const bytes = encoder.encode(JSON.stringify(value, null, 2));
  const limit = kind === 'manifest' ? MAX_CONTENT_SIZE : ARCHIVE_STAGE_MAX_BYTES;
  if (bytes.byteLength > limit) throw new Error('claude-manual-artifact-too-large');
  return {
    bytes,
    descriptor: {
      kind,
      relativePath: ARCHIVE_COMPANION_RELATIVE_PATHS[kind],
      byteLength: bytes.byteLength,
      sha256: await sha256Hex(bytes),
    },
  };
}

function captureBundle(
  intent: ManualIntent,
  artifact: RawCaptureBundle['artifacts'][number],
  inventory: ClaudeAssetInventory | null,
  observedUnknownContentTypes: string[],
  shape: PreparedSnapshot['shape']
): RawCaptureBundle {
  const manifest = buildCaptureManifest({
    captureId: intent.captureId,
    provider: 'claude',
    conversationId: intent.conversationId,
    capturedAt: new Date().toISOString(),
    method: 'same-origin-api',
    artifacts: [artifact.record],
    assets: inventory?.assets ?? [],
    completeness: {
      graph: 'unknown',
      messages: 'unknown',
      branches: 'unknown',
      assets: inventory?.completeness ?? 'unknown',
    },
    warnings: [
      CLAUDE_SCOPE_UNVERIFIED_WARNING,
      inventory ? CLAUDE_ASSETS_NOT_ATTEMPTED_WARNING : CLAUDE_ASSET_INVENTORY_INCOMPLETE_WARNING,
      CLAUDE_DETAIL_CONTENT_UNVERIFIED_WARNING,
      ...(shape === 'empty' && inventory ? [EMPTY_DETAIL_WARNING] : []),
      ...(shape === 'partial' ? [PARTIAL_DETAIL_WARNING] : []),
    ],
    observedUnknownContentTypes,
  });
  return {
    manifest,
    artifacts: [{ record: manifest.artifacts[0], bytes: artifact.bytes }],
    assets: [],
  };
}

/** Local-only preparation. No artifact bytes cross into staging until a later exact Take. */
export async function prepareClaudeManualCapture(
  intent: ManualIntent,
  expectedScopeKey: string,
  current: () => boolean
): Promise<ManualCapture> {
  const organization = resolveClaudeManualOrganizationId(intent.conversationId);
  if (!organization || !current()) return { status: 'unavailable' };
  try {
    const artifact = await captureClaudeDetail(
      intent.conversationId,
      organization,
      async headers => {
        const matches = await matchesClaudeManualScope(headers, organization, expectedScopeKey);
        if (!current()) throw new ClaudeStructuredCaptureError('document-replaced');
        return matches;
      }
    );
    if (!current()) return { status: 'unavailable' };
    return await prepareArtifacts(intent, artifact, current);
  } catch (error) {
    return {
      status:
        error instanceof ClaudeStructuredCaptureError && error.code === 'scope-stopped'
          ? 'scope-stopped'
          : 'unavailable',
    };
  }
}

async function prepareArtifacts(
  intent: ManualIntent,
  artifact: RawCaptureBundle['artifacts'][number],
  current: () => boolean
): Promise<ManualCapture> {
  const contentBudget = providerBlockWorkBudget('claude');
  const { raw, observedUnknownContentTypes } = preflightDetail(
    artifact.bytes,
    intent.conversationId,
    contentBudget
  );
  if (!unambiguousDetailKeys(artifact.bytes)) return { status: 'unavailable' };
  const inventory = await inventoryMetadata(raw, contentBudget);
  let shape = inventory ? detailShape(raw) : 'partial';
  if (!current()) return { status: 'unavailable' };
  const bundle = captureBundle(intent, artifact, inventory, observedUnknownContentTypes, shape);
  const manifest = await encodedArtifact('manifest', bundle.manifest);
  const { relativePath, byteLength, sha256 } = artifact.record;
  const artifacts: ManualArtifactBytes[] = [
    { bytes: artifact.bytes, descriptor: { kind: 'raw', relativePath, byteLength, sha256 } },
    manifest,
  ];
  if (!current()) return { status: 'unavailable' };
  if (inventory && hasReturnedMessages(raw)) {
    const canonical = await buildCanonical(bundle, manifest.descriptor.sha256, contentBudget);
    if (!current()) return { status: 'unavailable' };
    if (canonical) artifacts.push(canonical);
    else shape = 'partial';
  }
  const legacyRoutingDigest = await sha256Hex(encoder.encode(intent.conversationId));
  if (!current()) return { status: 'unavailable' };
  return {
    status: 'prepared',
    artifacts,
    prepared: {
      status: 'prepared',
      shape,
      captureId: intent.captureId,
      legacyRoutingDigest,
      capturedAt: bundle.manifest.capturedAt,
      artifacts: artifacts.map(item => item.descriptor),
    },
  };
}

async function inventoryMetadata(raw: unknown, contentBudget: ProviderBlockWorkBudget) {
  try {
    return await inventoryClaudeRawAssets({
      raw,
      artifactId: CLAUDE_DETAIL_ARTIFACT_ID,
      sha256: sha256Hex,
      contentBudget,
    });
  } catch (error) {
    if (error instanceof ProviderContentLimitError) throw error;
    return null;
  }
}

async function buildCanonical(
  bundle: RawCaptureBundle,
  manifestSha256: string,
  contentBudget: ProviderBlockWorkBudget
) {
  try {
    const { archive } = await normalizeClaudeCapture({
      bundle,
      artifactId: CLAUDE_DETAIL_ARTIFACT_ID,
      manifestSha256,
      sha256: sha256Hex,
      contentBudget,
    });
    return await encodedArtifact('canonical', archive);
  } catch {
    return null;
  }
}

function hasReturnedMessages(raw: unknown): boolean {
  const messages = (raw as Record<string, unknown>).chat_messages;
  return Array.isArray(messages) && messages.length > 0;
}
