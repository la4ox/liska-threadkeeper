import { describe, expect, it } from 'vitest';
import { slotDisplayLabel } from '../../src/lib/account-slot-read-contract';

describe('account slot display labels', () => {
  it('distinguishes duplicate labels and extends a colliding six-character suffix', () => {
    const slots = [
      {
        label: 'Claude account',
        slotId: 'account-slot/1:0000000000000000000000000a123456',
      },
      {
        label: 'Claude account',
        slotId: 'account-slot/1:0000000000000000000000000b123456',
      },
    ] as const;

    expect(slots.map(slot => slotDisplayLabel(slot, slots))).toEqual([
      'Claude account · a123456',
      'Claude account · b123456',
    ]);
  });
});
