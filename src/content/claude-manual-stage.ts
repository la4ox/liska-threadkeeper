import { collectorFields } from '../lib/account-slot-read-contract';
import { ARCHIVE_STAGE_CHUNK_BYTES, isSafeArchiveStageId } from '../lib/archive-stage-contract';
import type { Descriptor, ManualGrant, ManualStageRequest } from '../lib/claude-manual-private';
import { bytesToBase64 } from '../lib/image-utils';
import type { StagedArchiveCompanionArtifact } from '../lib/types';

/** The worker owns authorization, sealing and cleanup; this client never opens generic stage RPCs. */
export async function stageClaudeManualArtifact(
  runtime: typeof chrome.runtime,
  grant: ManualGrant,
  descriptor: Descriptor,
  bytes: Uint8Array,
  current: () => boolean
): Promise<StagedArchiveCompanionArtifact> {
  const { kind } = descriptor;
  if (kind === 'manifest' || descriptor.byteLength !== bytes.byteLength)
    throw Error('manual-stage-invalid');
  const send = async (request: ManualStageRequest): Promise<unknown> => {
    if (!current()) throw Error('manual-stage-revoked');
    const response = await runtime.sendMessage(request);
    if (!current()) throw Error('manual-stage-revoked');
    return response;
  };
  const action = 'claudeManualStage';
  const begin = collectorFields(await send({ action, step: 'begin', grant, descriptor }), [
    'success',
    'stageId',
  ]);
  if (begin?.success !== true || !isSafeArchiveStageId(begin.stageId))
    throw Error('manual-stage-begin-failed');
  const stageId = begin.stageId;
  for (let offset = 0; offset < bytes.byteLength; offset += ARCHIVE_STAGE_CHUNK_BYTES) {
    const chunkBase64 = bytesToBase64(bytes.subarray(offset, offset + ARCHIVE_STAGE_CHUNK_BYTES));
    const reply = await send({ action, step: 'append', grant, kind, stageId, offset, chunkBase64 });
    if (collectorFields(reply, ['success'])?.success !== true)
      throw Error('manual-stage-append-failed');
  }
  const sealed = await send({ action, step: 'seal', grant, descriptor, stageId });
  if (collectorFields(sealed, ['success'])?.success !== true)
    throw Error('manual-stage-seal-failed');
  return { ...descriptor, kind, stageId, transport: 'staged', mediaType: 'application/json' };
}
