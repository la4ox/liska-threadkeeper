import { describe, expect, it, vi } from 'vitest';
import { setupChatGptInteractiveGrammarTool } from '../../src/popup/chatgpt-interactive-grammar-tool';
import { INTERACTIVE_GRAMMAR_SCHEMA } from '../../src/lib/chatgpt-interactive-grammar-contract';
import { chatGptRequestGrammarReceipt } from '../../src/lib/chatgpt-request-grammar-contract';
import { sendMessage } from '../../src/lib/messaging';

vi.mock('../../src/lib/messaging', () => ({ sendMessage: vi.fn() }));
vi.mock('../../src/lib/i18n', () => ({
  getMessage: (id: string, value?: string) => `${id}:${value ?? ''}`,
}));

const tab = { id: 17, windowId: 3, url: 'https://chatgpt.com/c/PRIVATE_SOURCE', active: true };
const runId = '11111111-1111-1111-1111-111111111111';
const final = {
  state: 'final',
  record: {
    schema: INTERACTIVE_GRAMMAR_SCHEMA,
    kind: 'interactive-show-more',
    runId,
    startedAt: 1_000,
    deadlineAt: 26_000,
    finishedAt: 2_000,
    phase: 'final',
    outcome: chatGptRequestGrammarReceipt(
      {
        status: 'observed',
        candidate: {
          route: 'ordinary-candidate',
          method: 'GET',
          knownQuery: [],
          unknownNamePresent: false,
          duplicateKnownName: false,
          ambiguousRawEncoding: false,
        },
      },
      { birthVerified: true, mainReaderReached: true, observerReady: true },
      'closed'
    ),
  },
} as const;

function fixture(initial: unknown = { state: 'idle' }) {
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
  setupChatGptInteractiveGrammarTool(start, refresh, output);
  setupChatGptInteractiveGrammarTool(start, refresh, output);
  const trusted = { isTrusted: true } as Event;
  const click = () => (startListen.mock.calls[0][1] as (event: Event) => void)(trusted);
  const reread = () => (refreshListen.mock.calls[0][1] as (event: Event) => void)(trusted);
  expect(startListen).toHaveBeenCalledOnce();
  expect(refreshListen).toHaveBeenCalledOnce();
  return { start, refresh, output, click, reread, query };
}

describe('interactive grammar popup controls', () => {
  it('initializes with one exact read, without a source query or an automatic start', async () => {
    const f = fixture(final);
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
      action: 'readChatGptInteractiveGrammar',
    });
    await vi.waitFor(() =>
      expect(f.output.textContent).toContain('chatGptInteractiveGrammarObserved')
    );
    expect(f.output.textContent).toContain('fetch · ordinary-candidate · GET');
    expect(f.output.textContent).toContain('cleanup=closed');
    expect(f.query).not.toHaveBeenCalled();
    f.start.click();
    f.refresh.click();
    expect(f.query).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('snapshots synchronously on one trusted click, and refreshes without starting or querying again', async () => {
    const f = fixture();
    await vi.waitFor(() => expect(f.start.disabled).toBe(false));
    vi.mocked(sendMessage).mockResolvedValueOnce({ state: 'running', runId, phase: 'preparing' });
    f.click();
    f.click();
    expect(f.query).toHaveBeenCalledExactlyOnceWith({ active: true, currentWindow: true });
    await vi.waitFor(() =>
      expect(f.output.textContent).toContain('chatGptInteractiveGrammarPreparing')
    );
    expect(sendMessage).toHaveBeenNthCalledWith(2, {
      action: 'startChatGptInteractiveGrammar',
      target: { tabId: tab.id, windowId: tab.windowId, url: tab.url },
    });
    expect(f.start.disabled).toBe(true);
    vi.mocked(sendMessage).mockResolvedValueOnce(final);
    f.reread();
    await vi.waitFor(() =>
      expect(f.output.textContent).toContain('chatGptInteractiveGrammarObserved')
    );
    expect(sendMessage).toHaveBeenNthCalledWith(3, { action: 'readChatGptInteractiveGrammar' });
    expect(f.query).toHaveBeenCalledOnce();
  });

  it('does not render an observed record with unknown cleanup or leaked extra fields', async () => {
    const f = fixture({
      ...final,
      record: {
        ...final.record,
        outcome: { ...final.record.outcome, cleanup: 'failed', raw: 'PRIVATE_SENTINEL' },
      },
    });
    await vi.waitFor(() => expect(f.output.textContent).toContain('session-unavailable'));
    expect(f.output.textContent).not.toMatch(/Observed|PRIVATE_SENTINEL/);
    expect(sendMessage).toHaveBeenCalledOnce();
  });
});
