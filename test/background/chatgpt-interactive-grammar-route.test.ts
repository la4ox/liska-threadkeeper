import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_UNAVAILABLE } from '../../src/lib/chatgpt-interactive-grammar-contract';

const worker = vi.hoisted(() => ({ start: vi.fn(), read: vi.fn() }));

vi.mock('../../src/background/chatgpt-interactive-grammar', () => ({
  startInteractiveGrammar: worker.start,
  readInteractiveGrammar: worker.read,
}));

import { routeChatGptInteractiveGrammar } from '../../src/background/chatgpt-interactive-grammar-route';

const popupUrl = 'chrome-extension://ext/src/popup/index.html';
const sender = { id: 'ext', url: popupUrl };
const target = { tabId: 7, windowId: 2, url: 'https://chatgpt.com/c/PRIVATE_SOURCE' };

function allowPopup() {
  vi.stubGlobal('chrome', {
    runtime: { id: 'ext', getURL: () => popupUrl },
  });
}

afterEach(() => {
  worker.start.mockReset();
  worker.read.mockReset();
  vi.unstubAllGlobals();
});

describe('interactive grammar promise route guards', () => {
  it('maps a rejected start promise to the fixed session failure', async () => {
    allowPopup();
    worker.start.mockRejectedValueOnce(new Error('PRIVATE_WORKER_REJECTION'));
    const response = vi.fn();
    expect(
      routeChatGptInteractiveGrammar(
        'startChatGptInteractiveGrammar',
        { action: 'startChatGptInteractiveGrammar', target },
        sender,
        response,
        async () => true
      )
    ).toBe(true);
    await vi.waitFor(() => expect(response).toHaveBeenCalledOnce());
    expect(response).toHaveBeenCalledExactlyOnceWith(SESSION_UNAVAILABLE);
    expect(worker.start).toHaveBeenCalledOnce();
    expect(worker.read).not.toHaveBeenCalled();
  });

  it('absorbs a read response callback failure without starting anything', async () => {
    allowPopup();
    worker.read.mockResolvedValueOnce({ state: 'idle' });
    const response = vi.fn(() => {
      throw new Error('PRIVATE_RESPONSE_FAILURE');
    });
    expect(
      routeChatGptInteractiveGrammar(
        'readChatGptInteractiveGrammar',
        { action: 'readChatGptInteractiveGrammar' },
        sender,
        response,
        async () => true
      )
    ).toBe(true);
    await vi.waitFor(() => expect(response).toHaveBeenCalledOnce());
    expect(response).toHaveBeenCalledExactlyOnceWith({ state: 'idle' });
    expect(worker.read).toHaveBeenCalledOnce();
    expect(worker.start).not.toHaveBeenCalled();
  });
});
