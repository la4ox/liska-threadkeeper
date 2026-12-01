import { afterEach, describe, expect, it, vi } from 'vitest';
import { stopChatGptRequestGrammar } from '../../src/lib/chatgpt-request-grammar-contract';

const worker = vi.hoisted(() => ({ probe: vi.fn() }));

vi.mock('../../src/background/chatgpt-request-grammar-probe', async importOriginal => {
  const actual =
    await importOriginal<typeof import('../../src/background/chatgpt-request-grammar-probe')>();
  return { ...actual, probeChatGptRequestGrammar: worker.probe };
});

import { routeChatGptRequestGrammar } from '../../src/background/chatgpt-request-grammar-route';

const popupUrl = 'chrome-extension://ext/src/popup/index.html';
const target = { tabId: 7, windowId: 2, url: 'https://chatgpt.com/c/PRIVATE_SOURCE' };
const message = { action: 'probeChatGptRequestGrammar', target };
const sender = { id: 'ext', url: popupUrl };

afterEach(() => {
  worker.probe.mockReset();
  vi.unstubAllGlobals();
});

function allowPopup() {
  vi.stubGlobal('chrome', {
    runtime: { id: 'ext', getURL: () => popupUrl },
  });
}

describe('request grammar promise route guards', () => {
  it('maps a rejected worker promise to a fixed invalid receipt', async () => {
    allowPopup();
    worker.probe.mockRejectedValueOnce(new Error('PRIVATE_WORKER_REJECTION'));
    const response = vi.fn();

    expect(routeChatGptRequestGrammar(message, sender, response, async () => true)).toBe(true);
    await vi.waitFor(() => expect(response).toHaveBeenCalledOnce());
    expect(response).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ status: 'stopped', code: 'result-invalid' })
    );
    expect(worker.probe).toHaveBeenCalledOnce();
  });

  it('absorbs response callback errors without retrying the worker', async () => {
    allowPopup();
    worker.probe.mockResolvedValueOnce(stopChatGptRequestGrammar('permission-unavailable'));
    const response = vi.fn(() => {
      throw new Error('PRIVATE_RESPONSE_FAILURE');
    });

    expect(routeChatGptRequestGrammar(message, sender, response, async () => true)).toBe(true);
    await vi.waitFor(() => expect(response).toHaveBeenCalledOnce());
    expect(response).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ status: 'stopped', code: 'permission-unavailable' })
    );
    expect(worker.probe).toHaveBeenCalledOnce();
  });
});
