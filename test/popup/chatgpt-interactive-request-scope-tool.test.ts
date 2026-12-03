import { describe, expect, it, vi } from 'vitest';
import { setupChatGptInteractiveRequestScopeTool } from '../../src/popup/chatgpt-interactive-request-scope-tool';
import {
  READ_REQUEST_SCOPE as READ,
  START_REQUEST_SCOPE as START,
  requestScopeView,
} from '../../src/lib/chatgpt-interactive-request-scope-contract';
import { sendMessage } from '../../src/lib/messaging';

vi.mock('../../src/lib/messaging', () => ({ sendMessage: vi.fn() }));
vi.mock('../../src/lib/i18n', () => ({
  getMessage: (id: string, value?: string | string[]) => `${id}:${value ?? ''}`,
}));

const tab = { id: 17, windowId: 3, url: 'https://chatgpt.com/c/PRIVATE_SOURCE', active: true };
const idle = requestScopeView({ state: 'idle' });
const observed = requestScopeView({ state: 'final', status: 'observed', cleanup: 'closed' });
const digest = 'ab'.repeat(32);

async function fixture(initial: unknown = idle) {
  vi.mocked(sendMessage)
    .mockReset()
    .mockResolvedValueOnce(initial as never);
  const query = vi.fn(async () => [tab]);
  Object.defineProperty(chrome.tabs, 'query', { value: query, configurable: true });
  const start = document.createElement('button');
  const refresh = document.createElement('button');
  const output = document.createElement('div');
  const startListener = vi.spyOn(start, 'addEventListener');
  const refreshListener = vi.spyOn(refresh, 'addEventListener');
  setupChatGptInteractiveRequestScopeTool(start, refresh, output);
  setupChatGptInteractiveRequestScopeTool(start, refresh, output);
  const trusted = { isTrusted: true } as Event;
  const click = () => (startListener.mock.calls[0][1] as (event: Event) => void)(trusted);
  const read = () => (refreshListener.mock.calls[0][1] as (event: Event) => void)(trusted);
  expect(startListener).toHaveBeenCalledOnce();
  expect(refreshListener).toHaveBeenCalledOnce();
  expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ action: READ });
  await vi.waitFor(() => expect(refresh.disabled).toBe(false));
  return { start, refresh, output, click, read, query };
}

describe('trusted popup request-scope tool', () => {
  it('opens on a read, shows fixed wording only, and ignores synthetic clicks', async () => {
    const f = await fixture(observed);
    expect(f.output.textContent).toBe('chatGptInteractiveRequestScopeObserved:');
    expect(f.output.hidden).toBe(false);
    f.start.click();
    f.refresh.click();
    expect(f.query).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('freezes the trusted-click tab IDs, never sends the private source path, and refreshes only by read', async () => {
    const f = await fixture();
    expect(f.output.hidden).toBe(true);
    vi.mocked(sendMessage).mockResolvedValueOnce(
      requestScopeView({ state: 'running', phase: 'preparing' })
    );
    f.click();
    f.click();
    expect(f.query).toHaveBeenCalledExactlyOnceWith({ active: true, currentWindow: true });
    await vi.waitFor(() => expect(f.output.textContent).toContain('Preparing'));
    expect(f.start.disabled).toBe(true);
    vi.mocked(sendMessage).mockResolvedValueOnce(observed);
    f.read();
    await vi.waitFor(() => expect(f.output.textContent).toContain('Observed'));
    expect(f.query).toHaveBeenCalledOnce();
    expect(sendMessage.mock.calls).toEqual([
      [{ action: READ }],
      [{ action: START, source: { tabId: 17, windowId: 3 } }],
      [{ action: READ }],
    ]);
    expect(JSON.stringify(sendMessage.mock.calls)).not.toMatch(/PRIVATE|https:|digest|preimage/);
  });

  it('does not start without the selected source and does not echo transport exceptions', async () => {
    const f = await fixture();
    f.query.mockResolvedValueOnce([]);
    f.click();
    await vi.waitFor(() => expect(f.output.textContent).toContain('source-required'));
    expect(sendMessage).toHaveBeenCalledOnce();
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error('PRIVATE_TRANSPORT_ERROR'));
    f.read();
    await vi.waitFor(() => expect(f.output.textContent).toContain('session-unavailable'));
    expect(f.output.textContent).not.toContain('PRIVATE');
    expect(sendMessage.mock.calls).toEqual([[{ action: READ }], [{ action: READ }]]);
  });

  it.each([
    [{ ...observed, digest }, 'Error:session-unavailable'],
    [{ ...observed, record: { digest, url: tab.url } }, 'Error:session-unavailable'],
    [{ ...observed, cleanup: 'uncertain' }, 'Error:session-unavailable'],
    [requestScopeView({ state: 'running', phase: 'ready' }), 'Ready:'],
    [requestScopeView({ state: 'running', phase: 'finishing' }), 'Finishing:'],
    [requestScopeView({ state: 'blocked', code: 'cleanup-uncertain' }), 'Uncertain:'],
    [
      requestScopeView({ state: 'final', status: 'interrupted', cleanup: 'closed' }),
      'Interrupted:closed',
    ],
    [
      requestScopeView({
        state: 'final',
        status: 'stopped',
        cleanup: 'not-created',
        code: 'page-timeout',
      }),
      'Stopped:page-timeout,not-created',
    ],
  ])('shows only a bounded public status (%#)', async (view, output) => {
    const f = await fixture(view);
    expect(f.output.textContent).toBe('chatGptInteractiveRequestScope' + output);
    expect(f.output.textContent).not.toMatch(/PRIVATE|ab{32}/);
    expect(f.start.disabled).toBe(
      output === 'Ready:' || output === 'Finishing:' || output === 'Uncertain:'
    );
  });
});
