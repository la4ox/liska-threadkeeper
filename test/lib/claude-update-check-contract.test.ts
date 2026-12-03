import { describe, expect, it, vi } from 'vitest';
import {
  CHECK_CLAUDE_UPDATES,
  readUpdateCheck,
  snapshotUpdateReceipt,
  updateReceipt,
} from '../../src/lib/claude-update-check-contract';
const message = {
  action: CHECK_CLAUDE_UPDATES,
  source: {
    tabId: 1,
    windowId: 2,
    url: 'https://claude.ai/chat/11111111-1111-4111-8111-111111111111',
  },
  slotId: 'account-slot/1:' + 'a'.repeat(32),
};
describe('closed update-check protocol', () => {
  it('admits only owned enumerable data, with no ambient selectors or caller options', () => {
    expect(readUpdateCheck(message)).toEqual(message);
    const getter = vi.fn(() => 'private');
    for (const extra of [
      'owner',
      'scope',
      'digest',
      'marker',
      'token',
      'options',
      'slot',
      'exportOperationId',
      'textPreviewCaptureId',
    ]) {
      expect(readUpdateCheck({ ...message, [extra]: true })).toBeUndefined();
    }
    for (const key of Object.keys(message)) {
      expect(
        readUpdateCheck(Object.defineProperty({ ...message }, key, { get: getter }))
      ).toBeUndefined();
      expect(
        readUpdateCheck(Object.defineProperty({ ...message }, key, { enumerable: false }))
      ).toBeUndefined();
    }
    for (const raw of [
      Object.create(message),
      Object.assign(Object.create({ foreign: true }), message),
      { ...message, source: Object.create(message.source) },
      { ...message, slotId: 'new' },
      { ...message, [Symbol()]: true },
      { ...message, source: { ...message.source, scopeKey: 'bad' } },
    ])
      expect(readUpdateCheck(raw)).toBeUndefined();
    expect(getter).not.toHaveBeenCalled();
  });
  it('checks code-stage, overlap algebra, literal side-effect zeros and full shape', () => {
    const success = updateReceipt(
      'compared',
      { dispatch: 2, page: 2 },
      { baseline: 30, observed: 30, same: 0, changed: 0, incomparable: 0, new: 30, notObserved: 30 }
    );
    expect(snapshotUpdateReceipt(success)).toEqual(success);
    const getter = vi.fn(() => 0);
    for (const raw of [
      { ...success, baseline: 31 },
      { ...success, same: 1 },
      { ...success, new: 29 },
      { ...success, observed: -0 },
      { ...success, changed: 0.5 },
      { ...success, page: 1 },
      { ...success, dispatch: 1 },
      { ...success, download: 'private' },
      { ...success, code: 'private' },
      { ...success, downloads: -0 },
      { ...success, detailRequests: 1 },
      { ...success, exportDispatches: 1 },
      { ...success, code: 'request-failed', status: 'stopped' },
      Object.create(success),
      Object.assign(Object.create({ a: 1 }), success),
      Object.defineProperty({ ...success }, 'code', { get: getter }),
      updateReceipt('active-pagination-unsupported', { dispatch: 2, page: 1 }),
      updateReceipt('baseline-unavailable', { dispatch: 2, page: 2 }),
      { ...updateReceipt('baseline-changed', { dispatch: 2, page: 2 }), new: 1, observed: 1 },
    ])
      expect(snapshotUpdateReceipt(raw)).toBeUndefined();
    expect(getter).not.toHaveBeenCalled();
  });
});
