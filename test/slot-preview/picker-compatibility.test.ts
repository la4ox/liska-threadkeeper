import { describe, it, expect } from 'vitest';
import * as previous from '../../src/lib/account-slot-contract';
import * as projection from '../../src/lib/account-slot-read-contract';
describe('read-only picker split', () => {
  it('keeps facade functions and exact existing JSON wire bytes', () => {
    for (const key of [
      'collectorFields',
      'validSlotLabel',
      'slotInventory',
      'snapshotSlotInventory',
    ] as const)
      expect(previous[key]).toBe(projection[key]);
    const id = 'account-slot/1:' + 'a'.repeat(32);
    const inventory = previous.slotInventory('listed', [
      { provider: 'claude', slotId: id, label: 'Local' },
    ]);
    expect(JSON.stringify(projection.snapshotSlotInventory(inventory))).toBe(
      '{"schema":"liska-account-slot-picker/1","code":"listed","slots":[{"provider":"claude","slotId":"' +
        id +
        '","label":"Local"}]}'
    );
    expect(previous.snapshotSlotTarget({ kind: 'existing', slotId: id })).toEqual({
      kind: 'existing',
      slotId: id,
    });
    expect(previous.snapshotSlotTarget({ kind: 'new', slotId: id, label: 'Local' })).toEqual({
      kind: 'new',
      slotId: id,
      label: 'Local',
    });
    expect(projection.snapshotSlotInventory({ ...inventory, owner: {} })).toBeUndefined();
    expect(
      projection.snapshotSlotInventory({
        ...inventory,
        slots: [...inventory.slots, ...inventory.slots],
      })
    ).toBeUndefined();
  });
});
