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

/** Installed-shaped aggregates only. Synthetic IDs and unknown completeness. */
export async function twelveHolds() {
  const result = catalog();
  const entry = result.entries[0];
  result.entries = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      const id = conversationId(i);
      return {
        ...entry,
        provider: 'claude' as const,
        conversationId: id,
        conversationKey:
          'liska-conversation-key/1:' + (await sha256Hex(conversationKeyInput('claude', id))),
        declaredCompleteness: {
          graph: 'unknown' as const,
          messages: 'unknown' as const,
          branches: 'unknown' as const,
          assets: 'unknown' as const,
        },
      };
    })
  );
  result.selectedManifestCount = 12;
  result.selectedFileCount = 37;
  return result;
}
