import { decodeOwner, type AccountCatalogOwner } from '../account-catalog-owner/codec';
import { admitCanonicalCatalog, type CatalogAdmission } from '../archive/catalog/admission';
import { CONVERSATION_KEY_VERSION } from '../archive/catalog/contracts';
import { conversationKeyInput } from '../archive/catalog/conversation-key';
import { sha256Hex } from '../lib/sha256';
import { isSlotId } from '../lib/account-slot-read-contract';
import { PREVIEW_LIMITS, SAME_SLOT, previewView } from '../lib/slot-preview-contract';

export class SlotPreviewError extends Error {
  constructor(readonly code: 'owner-unavailable' | 'hash-failed' | 'catalog-invalid') {
    super(code);
  }
}
const encoder = new TextEncoder();
type Hash = (bytes: Uint8Array) => Promise<string>;

// Cheap lexical depth ceiling before either JSON parser; validity and exact
// canonical byte equality still belong to the shared snapshot catalog admission.
function withinDepth(text: string) {
  let quoted = false,
    depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === '\\') i++;
    else if (c === '"') quoted = !quoted;
    else if (!quoted && (c === '[' || c === '{')) {
      if (++depth > PREVIEW_LIMITS.depth) return false;
    } else if (!quoted && (c === ']' || c === '}')) {
      if (--depth < 0) return false;
    }
  }
  return !quoted && depth === 0;
}
function boundedCatalog(text: string) {
  try {
    if (typeof text !== 'string' || !text.length || text.length > PREVIEW_LIMITS.bytes)
      throw new Error();
    const bytes = encoder.encode(text);
    if (bytes.length > PREVIEW_LIMITS.bytes || !withinDepth(text)) throw new Error();
    const data = JSON.parse(text);
    if (
      !Array.isArray(data?.entries) ||
      data.entries.length > PREVIEW_LIMITS.manifests ||
      !(data.selectedFileCount <= PREVIEW_LIMITS.files) ||
      !(data.selectedManifestCount <= PREVIEW_LIMITS.manifests)
    )
      throw new Error();
    return bytes;
  } catch {
    throw new SlotPreviewError('catalog-invalid');
  }
}

function checkedHash(hash: Hash): Hash {
  return async bytes => {
    try {
      const digest = await hash(bytes);
      if (typeof digest === 'string' && /^[a-f0-9]{64}$/u.test(digest)) return digest;
    } catch {
      /* native error never leaves the boundary */
    }
    throw new SlotPreviewError('hash-failed');
  };
}

// Only the background calls this with the detached, frozen result of listOwners.
// Re-decode against the independently selected slot before crossing the first await.
function retainedOwner(persisted: AccountCatalogOwner, slotId: string) {
  try {
    if (!isSlotId(slotId)) throw new Error();
    return decodeOwner(encoder.encode(JSON.stringify(persisted)), {
      provider: 'claude',
      slotId,
      scopeKey: persisted.scopeKey,
    });
  } catch {
    throw new SlotPreviewError('owner-unavailable');
  }
}

async function admittedCatalog(text: string, hash: Hash) {
  try {
    return await admitCanonicalCatalog(boundedCatalog(text), new AbortController().signal, hash);
  } catch (e) {
    if (e instanceof SlotPreviewError) throw e;
    throw new SlotPreviewError('catalog-invalid');
  }
}

async function placeTargets(owner: AccountCatalogOwner, catalog: CatalogAdmission, hash: Hash) {
  const keyOf = async (provider: string, id: string) =>
    CONVERSATION_KEY_VERSION + ':' + (await hash(conversationKeyInput(provider, id)));
  const members = new Map<string, string>();
  for (const identity of catalog.identities) {
    if ((await keyOf(identity.provider, identity.conversationId)) !== identity.conversationKey)
      throw new SlotPreviewError('catalog-invalid');
    if (identity.provider === 'claude')
      members.set(identity.conversationId, identity.conversationKey);
  }
  const targets = [];
  let holds = 0;
  for (const target of owner.admission.catalog.targets) {
    const matchedKey = members.get(target.conversationId);
    if (matchedKey) holds++;
    targets.push(
      Object.freeze({
        ...target,
        conversationKey: matchedKey ?? (await keyOf(owner.provider, target.conversationId)),
        disposition: matchedKey ? ('preserved-manual-hold' as const) : ('unresolved' as const),
      })
    );
  }
  return { targets: Object.freeze(targets), holds };
}
/** Shared fixed-field encoding; membership is admitted only by deriveSlotPreview. */
export async function sealSlotSeed(
  owner: ReturnType<typeof decodeOwner>,
  catalogDigest: string,
  targets: Awaited<ReturnType<typeof placeTargets>>['targets'],
  hash: Hash
) {
  const { provider, slotId, scopeKey, collectionId, admission } = owner.value;
  const body = Object.freeze({
    schema: 'liska-claude-slot-target-seed/1' as const,
    owner: Object.freeze({ provider, slotId, scopeKey, collectionId }),
    ownerDigest: await hash(owner.bytes),
    inventory: admission.catalog,
    attestation: SAME_SLOT,
    catalogDigest,
    targets,
    accountComplete: false as const,
    executionAuthorized: false as const,
  });
  return Object.freeze({
    ...body,
    seedDigest: await hash(encoder.encode(JSON.stringify(body))),
  });
}
export async function deriveSlotPreview(
  persisted: AccountCatalogOwner,
  slotId: string,
  attestation: typeof SAME_SLOT,
  catalogText: string,
  hashPort: Hash = sha256Hex
) {
  if (attestation !== SAME_SLOT) throw new SlotPreviewError('catalog-invalid');
  const owner = retainedOwner(persisted, slotId);
  const hash = checkedHash(hashPort);
  const catalog = await admittedCatalog(catalogText, hash);
  const { targets, holds } = await placeTargets(owner.value, catalog, hash);
  const seed = await sealSlotSeed(owner, catalog.catalogSha256, targets, hash);
  const { skipped, duplicates, captures } = catalog.counts;
  return {
    seed,
    sourceOwner: owner.value,
    view: previewView('previewed', {
      targets: targets.length,
      holds,
      unresolved: targets.length - holds,
      outside: catalog.identities.length - holds,
      skipped,
      duplicates,
      captures,
    }),
  };
}
