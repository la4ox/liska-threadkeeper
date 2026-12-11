import { IDBFactory } from 'fake-indexeddb';
import { expect } from 'vitest';
import { openAccountCatalog } from '../../src/account-catalog-owner';
import { prepareClaude } from '../../src/account-catalog-owner/codec';
import { readRecoveryExecution } from '../../src/slot-execution-owner/recovery-reader';
import { savePausedBaseline } from '../../src/slot-execution-owner';
import { SAME_SLOT } from '../../src/lib/slot-preview-contract';
import { makeInput, openRaw, terminal } from '../account-catalog-owner/fixture';
import { asText, evidence, twelveHolds } from '../slot-preview/fixture';

export const candidateDB = 'liska-claude-slot-candidate-decisions-v1';
export const attemptDB = 'liska-claude-manual-attempts-v1';

export async function setup(
  count = 12,
  factory = new IDBFactory(),
  slot = 0,
  save = true,
  label?: string
) {
  const input = { ...makeInput(slot, slot, count), ...(label === undefined ? {} : { label }) };
  const catalog = await openAccountCatalog({ indexedDB: factory });
  const { owner } = await catalog.createPausedClaudeSingleScope(input);
  await catalog.close();
  const { provider, slotId, scopeKey, collectionId } = owner;
  const ref = { provider, slotId, scopeKey, collectionId };
  const options = { indexedDB: factory };
  if (save)
    await savePausedBaseline(
      options,
      owner,
      slotId,
      SAME_SLOT,
      asText(count === 12 ? await twelveHolds() : await evidence())
    );
  return {
    factory,
    ref,
    slotId,
    options,
    owner,
    input,
    account: prepareClaude(input),
    execution: save ? (await readRecoveryExecution(ref, options))! : null,
  };
}

export async function writeRows(
  factory: IDBFactory,
  database: string,
  store: string,
  rows: [IDBValidKey, unknown][] = []
) {
  const db = await openRaw(factory, 1, db => db.createObjectStore(store), database);
  try {
    const tx = db.transaction(store, 'readwrite');
    const result = terminal(tx);
    for (const [key, value] of rows) tx.objectStore(store).put(value, key);
    expect(await result).toBe('complete');
  } finally {
    db.close();
  }
}
