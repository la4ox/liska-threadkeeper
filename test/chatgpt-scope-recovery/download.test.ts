// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DOWNLOAD_TIMEOUT_MS,
  PrivateRecoveryDownloader,
} from '../../src/lib/private-recovery-download';

let listener: (delta: chrome.downloads.DownloadDelta) => void;
let callback: (id: number | undefined) => void;
const change = (id: number, current: 'complete' | 'interrupted') =>
  listener({ id, state: { current } });

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:private-page/scope');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.mocked(chrome.downloads.onChanged.addListener).mockImplementation(fn => {
    listener = fn;
  });
  vi.mocked(chrome.downloads.download).mockImplementation((_opts, cb) => {
    callback = cb!;
  });
  vi.mocked(chrome.downloads.search).mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('private ChatGPT scope download', () => {
  it('saves an exact JSON snapshot with the fixed name and binds only the browser-assigned ID', async () => {
    const downloader = new PrivateRecoveryDownloader('chatgpt-scope');
    const publish = vi.fn();
    const bytes = new TextEncoder().encode('{"scope":"synthetic / 個人"}');
    const expected = new Uint8Array(bytes);
    downloader.save(bytes, publish);
    bytes.fill(0);

    expect(URL.createObjectURL).toHaveBeenCalledOnce();
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(expected);
    expect(blob.type).toBe('application/json;charset=utf-8');
    expect(chrome.downloads.download).toHaveBeenCalledExactlyOnceWith(
      {
        url: 'blob:private-page/scope',
        filename: 'liska-chatgpt-scope-recovery.json',
        saveAs: true,
        conflictAction: 'uniquify',
      },
      expect.any(Function)
    );

    change(900, 'interrupted');
    change(17, 'complete');
    callback(17);
    expect(chrome.downloads.search).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:private-page/scope');
    expect(publish.mock.calls).toEqual([['requested'], ['browser-complete']]);
    expect(downloader.pending).toBe(false);
  });

  it('rejects empty or oversized bytes before allocating anything; 4096 bytes is allowed', () => {
    const downloader = new PrivateRecoveryDownloader('chatgpt-scope');
    const publish = vi.fn();
    downloader.save(new Uint8Array(0), publish);
    downloader.save(new Uint8Array(4097), publish);
    expect(publish.mock.calls).toEqual([['failed'], ['failed']]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(chrome.downloads.onChanged.addListener).not.toHaveBeenCalled();
    expect(chrome.downloads.download).not.toHaveBeenCalled();
    expect(downloader.pending).toBe(false);

    downloader.save(new Uint8Array(4096), publish);
    expect(publish).toHaveBeenLastCalledWith('requested');
    expect(chrome.downloads.download).toHaveBeenCalledOnce();
    expect(downloader.pending).toBe(true);
    downloader.dispose();
    expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  });

  it.each(['a-private-label.json', '__proto__', 'constructor'])(
    'refuses a runtime kind outside the two fixed names (%s)',
    name => {
      const downloader = new PrivateRecoveryDownloader(name as 'chatgpt-scope');
      const publish = vi.fn();
      downloader.save(new Uint8Array(1), publish);
      expect(publish.mock.calls).toEqual([['failed']]);
      expect(URL.createObjectURL).not.toHaveBeenCalled();
      expect(chrome.downloads.download).not.toHaveBeenCalled();
      expect(downloader.pending).toBe(false);
    }
  );

  it('keeps an unknown operation pending without retry and can settle it by late exact ID', async () => {
    const downloader = new PrivateRecoveryDownloader('chatgpt-scope');
    const bytes = new Uint8Array(1);
    const publish = vi.fn();
    downloader.save(bytes, publish);
    await vi.advanceTimersByTimeAsync(DOWNLOAD_TIMEOUT_MS);
    expect(publish.mock.calls).toEqual([['requested'], ['unknown']]);
    expect(downloader.pending).toBe(true);
    expect(chrome.downloads.search).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    downloader.save(bytes, publish);
    expect(chrome.downloads.download).toHaveBeenCalledOnce();
    callback(17);
    change(900, 'complete');
    expect(publish).toHaveBeenLastCalledWith('unknown');
    change(17, 'interrupted');
    expect(chrome.downloads.search).toHaveBeenCalledExactlyOnceWith({ id: 17 });
    expect(publish.mock.calls).toEqual([['requested'], ['unknown'], ['interrupted']]);
    expect(downloader.pending).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  });
});
