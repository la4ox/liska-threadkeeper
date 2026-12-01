import { describe, expect, it, vi } from 'vitest';
import {
  acceptChatGptScopeSchemaClick,
  setupChatGptScopeSchemaTool,
} from '../../src/popup/chatgpt-scope-schema-tool';
import { sendMessage } from '../../src/lib/messaging';
import { stopChatGptScopeSchema } from '../../src/lib/chatgpt-scope-schema-contract';

vi.mock('../../src/lib/messaging', () => ({ sendMessage: vi.fn() }));
vi.mock('../../src/lib/i18n', () => ({
  getMessage: (id: string, values?: string | string[]) => `${id}:${values ?? ''}`,
}));

const ACTIVE_TAB = {
  id: 17,
  windowId: 3,
  url: 'https://chatgpt.com/c/private-source',
  active: true,
};
const TARGET = { tabId: ACTIVE_TAB.id, windowId: ACTIVE_TAB.windowId, url: ACTIVE_TAB.url };

function fixture() {
  vi.mocked(sendMessage).mockReset();
  const query = vi.fn(async () => [ACTIVE_TAB]);
  Object.defineProperty(chrome.tabs, 'query', { value: query, configurable: true });
  const button = document.createElement('button');
  const output = document.createElement('div');
  output.hidden = true;
  const listen = vi.spyOn(button, 'addEventListener');
  setupChatGptScopeSchemaTool(button, output);
  setupChatGptScopeSchemaTool(button, output);
  const trusted = () =>
    (listen.mock.calls[0][1] as (event: Event) => void)({ isTrusted: true } as Event);
  expect(listen).toHaveBeenCalledOnce();
  return { button, output, trusted, query };
}

describe('ChatGPT scope-schema popup', () => {
  it('does not dispatch on initialization, reconnect, or synthetic click', () => {
    const f = fixture();
    const run = vi.fn();
    f.button.click();
    acceptChatGptScopeSchemaClick(new Event('click'), run);
    expect(run).not.toHaveBeenCalled();
    expect(f.query).not.toHaveBeenCalled();
    expect(sendMessage).not.toHaveBeenCalled();
    expect(f.output.hidden).toBe(true);
  });

  it('sends the action once and exposes only bounded names with a candidate status', async () => {
    const f = fixture();
    vi.mocked(sendMessage).mockResolvedValueOnce({
      schema: 'liska-chatgpt-scope-schema/1',
      scopeBinding: 'unresolved',
      probeDispatchCount: 0,
      status: 'observed',
      httpStatus: 200,
      json: true,
      headerNames: ['content-type', 'x-a'],
    });
    f.trusted();
    f.trusted();
    expect(f.button.disabled).toBe(true);
    expect(f.query).toHaveBeenCalledExactlyOnceWith({ active: true, currentWindow: true });
    expect(sendMessage).not.toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(f.output.textContent).toBe('chatGptScopeSchemaObserved:2\ncontent-type\nx-a')
    );
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith({
      action: 'probeChatGptScopeSchema',
      target: TARGET,
    });
    expect(f.output.textContent).not.toContain('private-source');
    expect(f.button.disabled).toBe(false);
  });

  it('does not send anything without an eligible active ChatGPT tab from the click', async () => {
    const f = fixture();
    f.query.mockResolvedValueOnce([]);
    f.trusted();
    await vi.waitFor(() =>
      expect(f.output.textContent).toBe('chatGptScopeSchemaStopped:source-required')
    );
    expect(sendMessage).not.toHaveBeenCalled();
    expect(f.button.disabled).toBe(false);
  });

  it('does not display malformed data, raw browser errors, or retry on a failed response', async () => {
    const f = fixture();
    vi.mocked(sendMessage).mockResolvedValueOnce({
      ...stopChatGptScopeSchema('result-invalid'),
      data: '<secret>',
    } as never);
    f.trusted();
    await vi.waitFor(() =>
      expect(f.output.textContent).toBe('chatGptScopeSchemaStopped:result-invalid')
    );
    expect(sendMessage).toHaveBeenCalledOnce();
    expect(f.output.innerHTML).not.toContain('secret');
  });
});
