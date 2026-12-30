import type { openSelectedSlotReader } from '../account-catalog-owner/selected-reader';
import type { openPausedReader } from '../slot-execution-owner/reader';

type Catalog = Awaited<ReturnType<typeof openSelectedSlotReader>>;
type Paused = Awaited<ReturnType<typeof openPausedReader>>;
export type PausedBaseline = NonNullable<Awaited<ReturnType<Paused['read']>>>;

export async function selected(reader: Catalog, slotId: string) {
  return selectedSnapshot(await reader.read(slotId), slotId);
}

export function selectedSnapshot(data: Awaited<ReturnType<Catalog['read']>>, slotId: string) {
  if (
    !data ||
    data.slot.provider !== 'claude' ||
    data.slot.slotId !== slotId ||
    data.owners.length !== 1
  )
    return;
  const owner = data.owners[0];
  if (
    owner.provider !== 'claude' ||
    owner.slotId !== slotId ||
    owner.revision !== 0 ||
    owner.phase !== 'paused'
  )
    return;
  const { provider, scopeKey, collectionId } = owner;
  return { owner, ref: { provider, slotId, scopeKey, collectionId }, bytes: JSON.stringify(data) };
}

export function bound(
  record: PausedBaseline | null,
  row: NonNullable<Awaited<ReturnType<typeof selected>>>
) {
  return (
    record !== null &&
    record.phase === 'paused' &&
    record.revision === 0 &&
    JSON.stringify(record.sourceOwner) === JSON.stringify(row.owner) &&
    JSON.stringify(record.seed.owner) === JSON.stringify(row.ref)
  );
}
