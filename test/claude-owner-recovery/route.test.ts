// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { routeClaudeOwnerRecovery } from '../../src/background/claude-owner-recovery-route';
import {
  PREPARE_RECOVERY,
  RECOVERY_PAGE,
  recoveryRequest,
} from '../../src/claude-owner-recovery/contract';
import { slotId } from '../account-catalog-owner/fixture';
import { setup } from './fixture';

const page = () => chrome.runtime.getURL(RECOVERY_PAGE);
function exactSender(): chrome.runtime.MessageSender {
  return {
    id: chrome.runtime.id,
    url: page(),
    origin: `chrome-extension://${chrome.runtime.id}`,
    tab: { id: 17, url: page() } as chrome.tabs.Tab,
    frameId: 0,
    documentLifecycle: 'active',
  };
}
const slot = slotId(0);

describe('exact private recovery message admission', () => {
  it.each([
    { id: 'foreign' },
    { id: undefined },
    { origin: undefined },
    { origin: 'https://claude.ai' },
    { origin: 'null' },
    { frameId: 1 },
    { frameId: undefined },
    { documentLifecycle: 'cached' },
    { documentLifecycle: undefined },
    { tab: undefined },
    { tab: { id: 17 } },
    { url: 'https://claude.ai' },
    { url: `${page()}?extra=1` },
    { url: `${page()}#extra` },
    { tab: { id: 17, url: `${page()}?extra=1` } },
    { tab: { id: -1, url: page() } },
    { tab: { id: 17, url: page(), pendingUrl: page() + '#moving' } },
  ])('stops foreign or uncertain sender %# before opening storage', overrides => {
    const request = recoveryRequest(slot);
    const reply = vi.fn(),
      open = vi.fn();
    const sender = { ...exactSender(), ...overrides } as chrome.runtime.MessageSender;
    expect(
      routeClaudeOwnerRecovery(
        request,
        Object.getOwnPropertyDescriptor(request, 'action'),
        sender,
        reply,
        new Set(),
        { open } as unknown as IDBFactory
      )
    ).toBe(false);
    expect(reply).toHaveBeenCalledWith({ status: 'stopped', code: 'invalid-sender' });
    expect(open).not.toHaveBeenCalled();
  });

  it('rejects unknown, inherited, extra, nondata and transport fields without evaluating accessors', () => {
    const request = recoveryRequest(slot);
    const getter = vi.fn(() => 'secret');
    const slotAccessor = Object.defineProperty({ ...request }, 'slotId', {
      enumerable: true,
      get: getter,
    });
    const consentAccessor = Object.defineProperty({ ...request }, 'consent', {
      enumerable: true,
      get: getter,
    });
    const actionAccessor = Object.defineProperty({ ...request }, 'action', {
      enumerable: true,
      get: getter,
    });
    for (const raw of [
      { ...request, consent: true },
      { ...request, slotId: 'secret' },
      { action: PREPARE_RECOVERY },
      { ...request, owner: 'secret' },
      { ...request, options: {} },
      { ...request, exportOperationId: 'secret' },
      { ...request, textPreviewCaptureId: 'secret' },
      { ...request, [Symbol('private')]: true },
      Object.assign(Object.create({ id: 1 }), request),
      slotAccessor,
      consentAccessor,
    ]) {
      const reply = vi.fn(),
        open = vi.fn();
      expect(
        routeClaudeOwnerRecovery(
          raw,
          Object.getOwnPropertyDescriptor(raw, 'action'),
          exactSender(),
          reply,
          new Set(),
          { open } as unknown as IDBFactory
        )
      ).toBe(false);
      expect(reply).toHaveBeenCalledWith({ status: 'stopped', code: 'invalid-request' });
      expect(open).not.toHaveBeenCalled();
    }
    const reply = vi.fn(),
      open = vi.fn();
    expect(
      routeClaudeOwnerRecovery(
        actionAccessor,
        Object.getOwnPropertyDescriptor(actionAccessor, 'action'),
        exactSender(),
        reply,
        new Set(),
        { open } as unknown as IDBFactory
      )
    ).toBeUndefined();
    expect(open).not.toHaveBeenCalled();
    expect(getter).not.toHaveBeenCalled();
  });

  it('returns a capsule only to the exact page, and the shared operation latch is released before reply', async () => {
    const source = await setup();
    const request = recoveryRequest(source.slotId);
    const operations = new Set<number>();
    const response = await new Promise<unknown>(resolve => {
      expect(
        routeClaudeOwnerRecovery(
          request,
          Object.getOwnPropertyDescriptor(request, 'action'),
          exactSender(),
          value => {
            expect(operations.size).toBe(0);
            resolve(value);
          },
          operations,
          source.factory
        )
      ).toBe(true);
      expect([...operations]).toEqual([17]);
    });
    expect(response).toEqual({
      receipt: { status: 'prepared', recordCount: 3, bytes: expect.any(Number) },
      capsule: expect.any(String),
    });
    expect(chrome.downloads.download).not.toHaveBeenCalled();
  });
});
