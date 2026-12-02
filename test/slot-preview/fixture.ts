import { encodeSnapshotCatalog } from '../../src/archive/catalog';
import { conversationKeyInput } from '../../src/archive/catalog/conversation-key';
import { sha256Hex } from '../../src/lib/sha256';
import { catalog } from '../snapshot-catalog/fixtures';
import { conversationId } from '../browser/claude-account-baseline-owner/fixture';

/** Nine members plus two distinct nonmembers (one with a member's ID, wrong
 * provider), a duplicate valid occurrence and two kinds of skipped manifest. */
export async function evidence() {
  const result = catalog();
  const template = result.entries[0];
  result.entries = [];
  for (let index = 0; index < 11; index++) {
    const provider = index === 10 ? 'chatgpt' : 'claude';
    const id = conversationId(index === 9 ? 99 : index === 10 ? 10 : index);
    result.entries.push({
      ...template,
      provider,
      conversationId: id,
      conversationKey:
        'liska-conversation-key/1:' + (await sha256Hex(conversationKeyInput(provider, id))),
      occurrenceCount: index === 0 ? 2 : 1,
    });
  }
  for (const validity of ['invalid', 'unsupported'] as const) {
    result.entries.push({
      ...template,
      manifestValidity: validity,
      provider: null,
      conversationId: null,
      conversationKey: null,
      captureId: null,
      capturedAt: null,
      method: null,
      declaredCompleteness: null,
      artifacts: null,
      assets: null,
      canonical: { presence: 'absent', byteLength: null, declaredFileRole: null },
      associatedFileCount: 1,
      extraFileCount: 0,
      extraFileBytes: 0,
      issueCodes: [validity === 'invalid' ? 'manifest-invalid' : 'manifest-unsupported'],
    });
  }
  result.selectedManifestCount = 14;
  result.selectedFileCount = 39;
  return result;
}
export const asText = (data: ReturnType<typeof catalog>) =>
  new TextDecoder().decode(encodeSnapshotCatalog(data));
