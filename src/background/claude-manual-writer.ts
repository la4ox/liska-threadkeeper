import { collectorFields } from '../lib/account-slot-read-contract';
import { ARCHIVE_STAGE_MAX_BYTES } from '../lib/archive-stage-contract';
import {
  snapshotManualIntent,
  type Descriptor,
  type ManualWriter,
} from '../lib/claude-manual-private';
import { MAX_CONTENT_SIZE } from '../lib/constants';
import { durableWriteOutcomeFromResult } from '../lib/operation-write-ledger';
import { sha256Hex } from '../lib/sha256';
import type { ExtensionMessage, MultiOutputResponse } from '../lib/types';
import { handleArchiveStageMessage } from './archive-stage-handlers';
import { handlePersistArchiveCompanion } from './output-handlers';
import { validateMessageContent } from './validation';

type Outcome = Awaited<ReturnType<ManualWriter>>;

/** In-memory defense in depth. The durable attempt owner fences worker restarts. */
const dispatched = new Set<string>();
const MAX_WRITE_KEYS = 64 * 3;

function matchesCommitment(value: Record<string, unknown>, expected: Descriptor): boolean {
  return (
    value.kind === expected.kind &&
    value.relativePath === expected.relativePath &&
    value.byteLength === expected.byteLength &&
    value.sha256 === expected.sha256
  );
}

function validTransport(artifact: Record<string, unknown>, expected: Descriptor): boolean {
  if (artifact.transport === 'inline') {
    return (
      typeof artifact.bodyBase64 === 'string' &&
      artifact.bodyBase64.length === 4 * Math.ceil(expected.byteLength / 3)
    );
  }
  return (
    artifact.transport === 'staged' &&
    typeof artifact.stageId === 'string' &&
    artifact.stageId.length <= 110
  );
}

function readArtifact(raw: unknown, expected: Descriptor): Record<string, unknown> | undefined {
  const limit = expected.kind === 'canonical' ? ARCHIVE_STAGE_MAX_BYTES : MAX_CONTENT_SIZE;
  if (
    !Number.isSafeInteger(expected.byteLength) ||
    expected.byteLength < 1 ||
    expected.byteLength > limit
  )
    return;
  const fields = ['kind', 'relativePath', 'byteLength', 'sha256', 'transport', 'mediaType'];
  const inline = collectorFields(raw, [...fields, 'bodyBase64']);
  const staged = inline ? undefined : collectorFields(raw, [...fields, 'stageId']);
  const artifact = inline ?? staged;
  if (
    !artifact ||
    !matchesCommitment(artifact, expected) ||
    artifact.mediaType !== 'application/json'
  )
    return;
  // Bound the input before passing it to generic message sizing/serialization.
  if (validTransport(artifact, expected)) return artifact;
}

function readOutcome(response: MultiOutputResponse, descriptor: Descriptor): Outcome {
  const [result] = response.results;
  if (response.results.length !== 1 || result.destination !== 'obsidian') return 'unknown';
  const state = durableWriteOutcomeFromResult(result)?.state;
  if (state === 'not-dispatched') return state;
  const observation = result.sinkObservation;
  if (
    state === 'confirmed' &&
    observation?.kind === 'byte-readback-sha256' &&
    observation.byteLength === descriptor.byteLength &&
    observation.sha256 === descriptor.sha256
  )
    return 'verified';
  return 'unknown';
}

type Route = Extract<
  ExtensionMessage,
  { action: 'persistArchiveCompanion' | 'commitStagedArchiveCompanion' }
>;

/** Accept one precommitted exact artifact and use only the already-frozen vault settings. */
export const writeManualArtifact: ManualWriter = async (
  settings,
  boundIntent,
  prepared,
  descriptor,
  raw
) => {
  let issued = false;
  try {
    const intent = snapshotManualIntent(boundIntent);
    if (
      settings.outputOptions?.obsidian !== true ||
      prepared.captureId !== intent.captureId ||
      !prepared.artifacts.some(item => matchesCommitment({ ...item }, descriptor))
    )
      return 'not-dispatched';
    const artifact = readArtifact(raw, descriptor);
    if (!artifact) return 'not-dispatched';
    const conversationKey = await sha256Hex(new TextEncoder().encode(intent.conversationId));
    if (prepared.legacyRoutingDigest !== conversationKey) return 'not-dispatched';
    const message = {
      action:
        artifact.transport === 'inline'
          ? 'persistArchiveCompanion'
          : 'commitStagedArchiveCompanion',
      source: 'claude',
      captureId: intent.captureId,
      capturedAt: prepared.capturedAt,
      conversationKey,
      noteFileName: 'claude-manual.md',
      outputs: ['obsidian'],
      artifact,
      reportDurableWriteOutcome: true,
    };
    if (!validateMessageContent(message)) return 'not-dispatched';
    const route = message as Route;
    const key = `${intent.captureId}:${descriptor.kind}`;
    if (dispatched.has(key) || dispatched.size >= MAX_WRITE_KEYS) return 'not-dispatched';
    dispatched.add(key);
    issued = true;
    const response =
      route.action === 'persistArchiveCompanion'
        ? await handlePersistArchiveCompanion(route, settings)
        : ((await handleArchiveStageMessage(route, settings)) as MultiOutputResponse);
    return readOutcome(response, descriptor);
  } catch {
    return issued ? 'unknown' : 'not-dispatched';
  }
};
