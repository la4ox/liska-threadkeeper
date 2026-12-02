import { describe, expect, it, vi } from 'vitest';
import { setupChatGptInteractiveHeaderNamesTool } from '../../src/popup/chatgpt-interactive-header-names-tool';
import {
  READ_HEADER_NAMES,
  START_HEADER_NAMES,
  headerNamesView,
} from '../../src/lib/chatgpt-interactive-header-names-contract';
import {
  HEADER_NAMES_SCHEMA,
  headerNamesOutcome,
} from '../../src/lib/chatgpt-interactive-header-names-evidence';
import { sendMessage } from '../../src/lib/messaging';

vi.mock('../../src/lib/messaging', () => ({ sendMessage: vi.fn() }));
vi.mock('../../src/lib/i18n', () => ({
  getMessage: (id: string, value?: string | string[]) => `${id}:${value ?? ''}`,
}));

const tab = { id: 17, windowId: 3, url: 'https://chatgpt.com/c/PRIVATE_SOURCE', active: true };
const runId = '11111111-1111-1111-1111-111111111111';
const record = {
  schema: HEADER_NAMES_SCHEMA,
  kind: 'interactive-header-names',
  runId,
  startedAt: 1_000,
  deadlineAt: 26_000,
  finishedAt: 2_000,
  phase: 'final',
  outcome: headerNamesOutcome(
    { birthVerified: true, mainReaderReached: true, observerReady: true },
    'closed',
    { status: 'observed', headerNames: ['content-type', 'x-header'] }
  ),
} as const;
const final = headerNamesView({ state: 'final', record });

function fixture(initial: unknown = headerNamesView({ state: 'idle' })) {
  vi.mocked(sendMessage)
    .mockReset()
    .mockResolvedValueOnce(initial as never);
  const query = vi.fn(async () => [tab]);
  Object.defineProperty(chrome.tabs, 'query', { value: query, configurable: true });
  const start = document.createElement('button');
  const refresh = document.createElement('button');
  const output = document.createElement('div');
  const startListen = vi.spyOn(start, 'addEventListener');
  const refreshListen = vi.spyOn(refresh, 'addEventListener');
  setupChatGptInteractiveHeaderNamesTool(start, refresh, output);
  setupChatGptInteractiveHeaderNamesTool(start, refresh, output);
  const trusted = { isTrusted: true } as Event;
  const click = () => (startListen.mock.calls[0][1] as (event: Event) => void)(trusted);
  const reread = () => (refreshListen.mock.calls[0][1] as (event: Event) => void)(trusted);
  expect(startListen).toHaveBeenCalledOnce();
  expect(refreshListen).toHaveBeenCalledOnce();
  return { start, refresh, output, click, reread, query };
}

describe('interactive header names popup', () => {
  it('opens with exactly one read, renders names as text, and ignores synthetic clicks', async () => {
    const f = fixture(final);
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ action: READ_HEADER_NAMES });
    await vi.waitFor(() => expect(f.output.textContent).toContain('content-type, x-header'));
    expect(f.output.textContent).toContain('chatGptInteractiveHeaderNamesObserved');
    f.start.click();
    f.refresh.click();
    expect(f.query).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('snapshots within one trusted click, and refresh never starts or queries a source again', async () => {
    const f = fixture();
    await vi.waitFor(() => expect(f.start.disabled).toBe(false));
    vi.mocked(sendMessage).mockResolvedValueOnce(
      headerNamesView({ state: 'running', runId, phase: 'preparing' })
    );
    f.click();
    f.click();
    expect(f.query).toHaveBeenCalledExactlyOnceWith({ active: true, currentWindow: true });
    await vi.waitFor(() =>
      expect(f.output.textContent).toContain('chatGptInteractiveHeaderNamesPreparing')
    );
    expect(sendMessage).toHaveBeenNthCalledWith(2, {
      action: START_HEADER_NAMES,
      target: { tabId: tab.id, windowId: tab.windowId, url: tab.url },
    });
    expect(f.start.disabled).toBe(true);
    vi.mocked(sendMessage).mockResolvedValueOnce(final);
    f.reread();
    await vi.waitFor(() => expect(f.output.textContent).toContain('x-header'));
    expect(sendMessage).toHaveBeenNthCalledWith(3, { action: READ_HEADER_NAMES });
    expect(f.query).toHaveBeenCalledOnce();
  });

  it('fails source validation without sending a start', async () => {
    const f = fixture();
    await vi.waitFor(() => expect(f.start.disabled).toBe(false));
    f.query.mockResolvedValueOnce([]);
    f.click();
    await vi.waitFor(() => expect(f.output.textContent).toContain('source-required'));
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ action: READ_HEADER_NAMES });
  });

  it('reports a lost read response without retrying it or starting a new run', async () => {
    const f = fixture();
    await vi.waitFor(() => expect(f.refresh.disabled).toBe(false));
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error('PRIVATE_RESPONSE'));
    f.reread();
    await vi.waitFor(() => expect(f.output.textContent).toContain('session-unavailable'));
    expect(f.output.textContent).not.toContain('PRIVATE_RESPONSE');
    expect(sendMessage.mock.calls).toEqual([
      [{ action: READ_HEADER_NAMES }],
      [{ action: READ_HEADER_NAMES }],
    ]);
    expect(f.query).not.toHaveBeenCalled();
  });

  it('refuses extra/private evidence and uncertain cleanup in an observed record', async () => {
    const f = fixture({
      ...final,
      record: {
        ...record,
        outcome: { ...record.outcome, cleanup: 'uncertain', raw: 'PRIVATE_DATA' },
      },
    });
    await vi.waitFor(() => expect(f.output.textContent).toContain('session-unavailable'));
    expect(f.output.textContent).not.toMatch(/x-header|PRIVATE_DATA/);
  });

  it.each([
    [headerNamesView({ state: 'running', runId, phase: 'ready' }), 'Ready'],
    [headerNamesView({ state: 'running', runId, phase: 'finishing' }), 'Finishing'],
    [
      headerNamesView({
        state: 'interrupted',
        runId,
        code: 'cleanup-uncertain',
        cleanup: 'uncertain',
      }),
      'Uncertain',
    ],
    [
      headerNamesView({
        state: 'final',
        record: {
          ...record,
          outcome: headerNamesOutcome(
            { birthVerified: false, mainReaderReached: false, observerReady: false },
            'not-created',
            { status: 'interrupted' }
          ),
        },
      }),
      'Interrupted',
    ],
    [
      headerNamesView({
        state: 'final',
        record: {
          ...record,
          outcome: headerNamesOutcome(
            { birthVerified: true, mainReaderReached: true, observerReady: true },
            'closed',
            { status: 'stopped', code: 'headers-invalid' }
          ),
        },
      }),
      'Stopped',
    ],
  ] as const)('shows the fixed %s non-observed state without names', async (view, label) => {
    const f = fixture(view);
    await vi.waitFor(() =>
      expect(f.output.textContent).toContain('chatGptInteractiveHeaderNames' + label)
    );
    expect(f.output.textContent).not.toContain('x-header');
  });
});
