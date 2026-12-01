import { describe, expect, it, vi } from 'vitest';
import { setupChatGptRequestGrammarTool } from '../../src/popup/chatgpt-request-grammar-tool';
import {
  chatGptRequestGrammarReceipt,
  stopChatGptRequestGrammar,
} from '../../src/lib/chatgpt-request-grammar-contract';
import { sendMessage } from '../../src/lib/messaging';

vi.mock('../../src/lib/messaging', () => ({ sendMessage: vi.fn() }));
vi.mock('../../src/lib/i18n', () => ({
  getMessage: (id: string, values?: string | string[]) => `${id}:${values ?? ''}`,
}));

const tab = { id: 17, windowId: 3, url: 'https://chatgpt.com/c/PRIVATE_SOURCE', active: true };
const stages = { birthVerified: true, mainReaderReached: true, observerReady: true };

function fixture() {
  vi.mocked(sendMessage).mockReset();
  const query = vi.fn(async () => [tab]);
  Object.defineProperty(chrome.tabs, 'query', { value: query, configurable: true });
  const button = document.createElement('button');
  const output = document.createElement('div');
  output.hidden = true;
  const listen = vi.spyOn(button, 'addEventListener');
  setupChatGptRequestGrammarTool(button, output);
  setupChatGptRequestGrammarTool(button, output);
  const click = () =>
    (listen.mock.calls[0][1] as (event: Event) => void)({ isTrusted: true } as Event);
  expect(listen).toHaveBeenCalledOnce();
  return { button, output, click, query };
}

describe('request grammar ephemeral popup', () => {
  it('does not query or dispatch on setup or a synthetic click', () => {
    const f = fixture();
    f.button.click();
    expect(f.query).not.toHaveBeenCalled();
    expect(sendMessage).not.toHaveBeenCalled();
    expect(f.output.hidden).toBe(true);
  });

  it('queries the active tab immediately on a trusted click and renders the fixed candidate and milestones', async () => {
    const f = fixture();
    vi.mocked(sendMessage).mockResolvedValueOnce(
      chatGptRequestGrammarReceipt(
        {
          status: 'observed',
          candidate: {
            method: 'GET',
            route: 'gizmo-candidate',
            unknownNamePresent: true,
            ambiguousRawEncoding: false,
            duplicateKnownName: false,
            knownQuery: [{ name: 'limit', occurrences: 'one', valueClasses: ['unsigned-decimal'] }],
          },
        },
        stages,
        'closed'
      )
    );
    f.click();
    f.click();
    expect(f.query).toHaveBeenCalledExactlyOnceWith({ active: true, currentWindow: true });
    expect(f.button.disabled).toBe(true);
    expect(sendMessage).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(f.output.textContent).toContain('chatGptRequestGrammarObserved'));
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
      action: 'probeChatGptRequestGrammar',
      target: { tabId: tab.id, windowId: tab.windowId, url: tab.url },
    });
    expect(f.output.textContent).toContain('fetch · gizmo-candidate · GET');
    expect(f.output.textContent).toContain('limit: one (unsigned-decimal)');
    expect(f.output.textContent).toContain(
      'birthVerified=true · mainReaderReached=true · observerReady=true · cleanup=closed'
    );
    expect(f.output.textContent).not.toContain('PRIVATE_SOURCE');
    expect(f.button.disabled).toBe(false);
  });

  it('renders the narrow timeout conclusion or stops before dispatch without an active source', async () => {
    const f = fixture();
    f.query.mockResolvedValueOnce([]);
    f.click();
    await vi.waitFor(() => expect(f.output.textContent).toContain('source-required'));
    expect(sendMessage).not.toHaveBeenCalled();
    vi.mocked(sendMessage).mockResolvedValueOnce(
      chatGptRequestGrammarReceipt({ status: 'stopped', code: 'page-timeout' }, stages, 'closed')
    );
    f.click();
    await vi.waitFor(() =>
      expect(f.output.textContent).toContain('chatGptRequestGrammarPageTimeout')
    );
    expect(f.output.textContent).toContain('observerReady=true');
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('does not display unvalidated extras or browser errors and never retries', async () => {
    const f = fixture();
    vi.mocked(sendMessage).mockResolvedValueOnce({
      ...stopChatGptRequestGrammar('result-invalid'),
      data: '<PRIVATE_SENTINEL>',
    } as never);
    f.click();
    await vi.waitFor(() => expect(f.output.textContent).toContain('result-invalid'));
    expect(f.output.innerHTML).not.toContain('PRIVATE_SENTINEL');
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('renders a fixed invalid receipt when active-tab lookup or dispatch rejects', async () => {
    const f = fixture();
    vi.mocked(sendMessage).mockRejectedValueOnce(new Error('PRIVATE_DISPATCH_FAILURE'));
    f.click();
    await vi.waitFor(() => expect(f.output.textContent).toContain('result-invalid'));
    expect(f.output.textContent).not.toContain('PRIVATE_DISPATCH_FAILURE');
    expect(f.button.disabled).toBe(false);
    expect(sendMessage).toHaveBeenCalledOnce();

    f.query.mockRejectedValueOnce(new Error('PRIVATE_QUERY_FAILURE'));
    f.output.textContent = 'query-pending';
    f.click();
    await vi.waitFor(() => expect(f.output.textContent).toContain('result-invalid'));
    expect(f.output.textContent).not.toContain('PRIVATE_QUERY_FAILURE');
    expect(f.button.disabled).toBe(false);
    expect(sendMessage).toHaveBeenCalledOnce();
  });
});
