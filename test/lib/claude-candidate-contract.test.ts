import { expect, it } from 'vitest';
import {
  candidateReceipt,
  readCandidateRequest,
  snapshotCandidateReceipt,
  snapshotUpdateReply,
} from '../../src/lib/claude-candidate-contract';
import { updateReceipt } from '../../src/lib/claude-update-check-contract';
const handle = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  slotId = 'account-slot/1:' + '3'.repeat(32),
  source = { tabId: 1, windowId: 2, url: 'https://claude.ai/chat/' + handle },
  action = 'recordClaudeCandidateOnly';
it('admits only the exact click and an opaque action token, never identity, marker or source evidence', () => {
  const exact = { action, source, slotId, handle };
  expect(readCandidateRequest(exact)).toEqual(exact);
  for (const field of [
    'reason',
    'target',
    'marker',
    'baseline',
    'seedDigest',
    'owner',
    'archive',
    'send',
    'exportOperationId',
  ])
    expect(readCandidateRequest({ ...exact, [field]: true })).toBeUndefined();
  for (const bad of ['', handle + 'x', handle.toUpperCase(), {}, null])
    expect(readCandidateRequest({ ...exact, handle: bad })).toBeUndefined();
  expect(
    readCandidateRequest(
      Object.defineProperty({ ...exact }, 'handle', {
        get() {
          throw Error('private');
        },
      })
    )
  ).toBeUndefined();
});
it('never projects private metadata or a handle outside the exactly-one eligibility partition', () => {
  const counts = {
    baseline: 1,
    observed: 1,
    same: 0,
    changed: 1,
    new: 0,
    incomparable: 0,
    notObserved: 0,
  };
  const receipt = updateReceipt('compared', { dispatch: 2, page: 2 }, counts),
    offer = { available: true, handle, receipt };
  expect(snapshotUpdateReply(offer)).toEqual(offer);
  expect(snapshotUpdateReply(receipt)).toEqual(receipt);
  for (const v of [
    { ...offer, reason: 'changed' },
    { ...offer, available: false },
    { ...offer, receipt: { ...receipt, marker: 'private' } },
    { ...offer, receipt: { ...receipt, same: 1, changed: 0 } },
    { ...offer, receipt: { ...receipt, new: 1, observed: 2 } },
    { ...offer, receipt: updateReceipt('invalid-message') },
  ])
    expect(snapshotUpdateReply(v)).toBeUndefined();
  const saved = candidateReceipt('recorded', false);
  expect(snapshotCandidateReceipt(saved)).toEqual(saved);
  for (const v of [
    { ...saved, reconciled: 1 },
    { ...saved, downloads: 1 },
    { ...saved, detailRequests: 1 },
    { ...saved, status: 'unknown' },
    { ...saved, handle },
    { ...saved, code: 'private' },
    { ...saved, contextValid: 'true' },
    { ...saved, providerRequests: -0 },
  ])
    expect(snapshotCandidateReceipt(v)).toBeUndefined();
});
it('rejects observable descriptor trap failures and impossible non-saved context claims', () => {
  const trap = new Proxy(
    {},
    {
      ownKeys() {
        throw Error('private');
      },
    }
  );
  expect(readCandidateRequest(trap)).toBeUndefined();
  expect(snapshotUpdateReply(trap)).toBeUndefined();
  expect(snapshotCandidateReceipt(trap)).toBeUndefined();
  expect(
    snapshotCandidateReceipt({ ...candidateReceipt('conflict'), contextValid: true })
  ).toBeUndefined();
});
