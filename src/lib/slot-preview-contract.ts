import { collectorFields, isSlotId } from './account-slot-read-contract';

// Chrome runtime messages use JSON serialization. Send exact canonical UTF-8
// text, not a typed array (which would serialize as a numeric-keyed object).
export const LIST_PREVIEW_SLOTS = 'listClaudeSnapshotPreviewSlots' as const;
export const PREVIEW_SLOT = 'previewClaudeSlotBaseline' as const;
export const SAVE_PAUSED_SLOT = 'saveClaudeSlotPausedBaseline' as const;
export const SAME_SLOT = 'manual-same-slot-archive-root' as const;
export const PREVIEW_LIMITS = Object.freeze({
  bytes: 1024 * 1024,
  depth: 8,
  manifests: 128,
  files: 4096,
  targets: 30,
});
export type PreviewRequest =
  | { action: typeof LIST_PREVIEW_SLOTS }
  | {
      action: typeof PREVIEW_SLOT | typeof SAVE_PAUSED_SLOT;
      slotId: string;
      attestation: typeof SAME_SLOT;
      catalogText: string;
    };

export function readPreviewRequest(
  raw: unknown,
  action: PropertyDescriptor
): PreviewRequest | undefined {
  try {
    if (action.value === LIST_PREVIEW_SLOTS && collectorFields(raw, ['action'], action))
      return { action: LIST_PREVIEW_SLOTS };
    if (action.value !== PREVIEW_SLOT && action.value !== SAVE_PAUSED_SLOT) return;
    const data = collectorFields(raw, ['action', 'slotId', 'attestation', 'catalogText'], action);
    if (
      !data ||
      data.attestation !== SAME_SLOT ||
      typeof data.catalogText !== 'string' ||
      !data.catalogText.length ||
      data.catalogText.length > PREVIEW_LIMITS.bytes
    )
      return;
    if (isSlotId(data.slotId))
      return {
        action: action.value,
        slotId: data.slotId,
        attestation: SAME_SLOT,
        catalogText: data.catalogText,
      };
  } catch {
    /* non-data input */
  }
}

const counts = {
  targets: 0,
  holds: 0,
  unresolved: 0,
  outside: 0,
  skipped: 0,
  duplicates: 0,
  captures: 0,
};
export type PreviewCounts = typeof counts;
const codes = [
  'previewed',
  'invalid-message',
  'invalid-sender',
  'owner-unavailable',
  'catalog-invalid',
  'hash-failed',
] as const;
type Code = (typeof codes)[number];
export function previewView(code: Code, values: PreviewCounts = counts) {
  return Object.freeze({
    schema: 'liska-claude-slot-preview/1' as const,
    status: code === 'previewed' ? ('ready' as const) : ('stopped' as const),
    code,
    evidence:
      code === 'previewed' ? ('user-attested-manifest-identities' as const) : ('none' as const),
    targets: values.targets,
    holds: values.holds,
    unresolved: values.unresolved,
    outside: values.outside,
    skipped: values.skipped,
    duplicates: values.duplicates,
    captures: values.captures,
    executionAuthorized: false as const,
    providerRequests: 0 as const,
    exportDispatches: 0 as const,
  });
}
function consistentCounts(v: PreviewCounts) {
  return (
    v.targets <= PREVIEW_LIMITS.targets &&
    v.holds + v.unresolved === v.targets &&
    v.holds + v.outside + v.duplicates === v.captures &&
    (v.duplicates === 0 || v.holds + v.outside > 0) &&
    v.captures + v.skipped <= PREVIEW_LIMITS.manifests
  );
}
export function readPreviewView(raw: unknown): ReturnType<typeof previewView> | undefined {
  try {
    const d = collectorFields(raw, Object.keys(previewView('invalid-message')));
    if (!d || !codes.includes(d.code as Code)) return;
    const values = { ...counts };
    for (const key of Object.keys(values) as (keyof PreviewCounts)[]) {
      const n = d[key];
      if (
        typeof n !== 'number' ||
        !Number.isSafeInteger(n) ||
        n < 0 ||
        n > PREVIEW_LIMITS.manifests ||
        (d.code !== 'previewed' && n !== 0)
      )
        return;
      values[key] = n;
    }
    if (!consistentCounts(values)) return;
    const view = previewView(d.code as Code, values);
    if (Object.entries(view).every(([k, v]) => Object.is(d[k], v))) return view;
  } catch {
    /* never render unchecked data */
  }
}
