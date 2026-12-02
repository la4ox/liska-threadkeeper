// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { prepareClaude } from '../../src/account-catalog-owner/codec';
import { deriveSlotPreview } from '../../src/slot-preview/seed';
import { SAME_SLOT, readPreviewView } from '../../src/lib/slot-preview-contract';
import { makeInput, slotId } from '../account-catalog-owner/fixture';
import { asText, evidence } from './fixture';
const owner = (slot = 0, scope = 0) => prepareClaude(makeInput(slot, scope, 12)).owner.value;

describe('private slot-bound manual-hold seed', () => {
  it('retains the ordered inventory but exports only fixed counts, never outcomes or private keys', async () => {
    const source = await evidence();
    const text = asText(source);
    const one = await deriveSlotPreview(owner(), slotId(0), SAME_SLOT, text);
    source.entries.reverse();
    expect(await deriveSlotPreview(owner(), slotId(0), SAME_SLOT, asText(source))).toEqual(one);
    const { seed, view } = one;
    expect(seed.owner).toEqual({
      provider: 'claude',
      slotId: slotId(0),
      scopeKey: owner().scopeKey,
      collectionId: owner().collectionId,
    });
    expect(seed.inventory).toEqual(owner().admission.catalog);
    expect(seed.targets.map(x => x.conversationId)).toEqual(
      seed.inventory.targets.map(x => x.conversationId)
    );
    expect(seed.targets.map(x => x.disposition)).toEqual([
      ...Array(9).fill('preserved-manual-hold'),
      ...Array(3).fill('unresolved'),
    ]);
    expect(seed.ownerDigest).toMatch(/^[a-f0-9]{64}$/u);
    expect(seed.accountComplete).toBe(false);
    expect(view).toEqual({
      schema: 'liska-claude-slot-preview/1',
      status: 'ready',
      code: 'previewed',
      evidence: 'user-attested-manifest-identities',
      targets: 12,
      holds: 9,
      unresolved: 3,
      outside: 2,
      skipped: 2,
      duplicates: 1,
      captures: 12,
      executionAuthorized: false,
      providerRequests: 0,
      exportDispatches: 0,
    });
    expect(readPreviewView(view)).toEqual(view);
    for (const hidden of [
      seed.owner.scopeKey,
      seed.owner.collectionId,
      seed.owner.slotId,
      seed.seedDigest,
      seed.ownerDigest,
      seed.catalogDigest,
      seed.targets[0].conversationId,
      seed.targets[0].conversationKey,
      'PRIVATE',
      'marker',
    ])
      expect(JSON.stringify(view)).not.toContain(hidden);
  });
  it('isolates identical routing keys across owner identities including collection ID', async () => {
    const text = asText(await evidence());
    const owners = [
      owner(),
      owner(1),
      owner(0, 1),
      prepareClaude({
        ...makeInput(0, 0, 12),
        collectionId: 'claude-account-collection/1:' + 'b'.repeat(32),
      }).owner.value,
    ];
    const results = await Promise.all(
      owners.map(value => deriveSlotPreview(value, value.slotId, SAME_SLOT, text))
    );
    expect(new Set(results.map(x => x.seed.seedDigest)).size).toBe(4);
    expect(new Set(results.map(x => x.seed.ownerDigest)).size).toBe(4);
    expect(new Set(results.map(x => x.seed.targets[0].conversationKey)).size).toBe(1);
    await expect(deriveSlotPreview(owner(), slotId(1), SAME_SLOT, text)).rejects.toMatchObject({
      code: 'owner-unavailable',
    });
    for (const mutation of [
      { provider: 'other' },
      { slotId: 'all' },
      { collectionId: 'private' },
      { phase: 'running' },
      { executionAuthorized: true },
      { accountComplete: true },
    ]) {
      const altered = { ...owner(), ...mutation };
      await expect(
        deriveSlotPreview(altered as never, altered.slotId, SAME_SLOT, text)
      ).rejects.toMatchObject({ code: 'owner-unavailable' });
    }
    await expect(
      deriveSlotPreview({ ...owner(), scopeKey: owner(0, 1).scopeKey }, slotId(0), SAME_SLOT, text)
    ).rejects.toMatchObject({ code: 'owner-unavailable' });
    await expect(deriveSlotPreview(owner(), slotId(0), false as never, text)).rejects.toMatchObject(
      { code: 'catalog-invalid' }
    );
  });
  it('rejects hash failure, forged routing key, depth, noncanonical, oversized and invalid input', async () => {
    const source = await evidence(),
      text = asText(source),
      value = owner();
    for (const hash of [
      vi.fn(async () => ''),
      vi.fn(async () => {
        throw new Error('PRIVATE');
      }),
    ])
      await expect(
        deriveSlotPreview(value, value.slotId, SAME_SLOT, text, hash)
      ).rejects.toMatchObject({ code: 'hash-failed' });
    source.entries[0].conversationKey = 'liska-conversation-key/1:' + 'f'.repeat(64);
    const tooMany = await evidence();
    tooMany.entries[0].occurrenceCount += 128;
    tooMany.selectedManifestCount += 128;
    tooMany.selectedFileCount += 128 * tooMany.entries[0].associatedFileCount;
    const tooManyFiles = await evidence();
    tooManyFiles.selectedFileCount += 4096;
    tooManyFiles.unassociatedFileCount += 4096;
    for (const input of [
      asText(source),
      asText(tooMany),
      asText(tooManyFiles),
      text.trimEnd(),
      '[{}',
      '['.repeat(10) + ']'.repeat(10),
      'X'.repeat(1024 * 1024 + 1),
    ])
      await expect(deriveSlotPreview(value, value.slotId, SAME_SLOT, input)).rejects.toMatchObject({
        code: 'catalog-invalid',
      });
    const clean = (await deriveSlotPreview(value, value.slotId, SAME_SLOT, text)).view;
    for (const extra of [
      { path: 'PRIVATE' },
      { executionAuthorized: true },
      { captures: 3 },
      { unresolved: 4 },
      { providerRequests: 1 },
      { code: 'PRIVATE' },
    ])
      expect(readPreviewView({ ...clean, ...extra })).toBeUndefined();
  });
});
