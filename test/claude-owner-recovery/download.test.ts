// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_CAPSULE_BYTES } from '../../src/claude-owner-recovery/contract';
import {
  DOWNLOAD_LATE_MS,
  DOWNLOAD_TIMEOUT_MS,
  RecoveryDownloader,
} from '../../src/claude-owner-recovery/download';

let listener: (delta: chrome.downloads.DownloadDelta) => void;
let callback: (id: number | undefined) => void;
const bytes = new TextEncoder().encode('{"private":"Пример / 個人"}');
const change = (id: number, current: 'complete' | 'interrupted') =>
  listener({ id, state: { current } });
const setup = () => ({ downloader: new RecoveryDownloader(), state: vi.fn() });

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:private-page/opaque');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.mocked(chrome.downloads.onChanged.addListener).mockImplementation(fn => {
    listener = fn;
  });
  vi.mocked(chrome.downloads.download).mockImplementation((_opts, cb) => {
    expect(chrome.downloads.onChanged.addListener).toHaveBeenCalledOnce();
    callback = cb!;
  });
  vi.mocked(chrome.downloads.search).mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('page-owned recovery download', () => {
  it('accepts a capsule up to the exact Claude capsule contract cap', () => {
    const { downloader, state } = setup();
    downloader.save(new Uint8Array(), state);
    downloader.save(new Uint8Array(MAX_CAPSULE_BYTES + 1), state);
    expect(state.mock.calls).toEqual([['failed'], ['failed']]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(chrome.downloads.download).not.toHaveBeenCalled();

    downloader.save(new Uint8Array(MAX_CAPSULE_BYTES), state);
    expect(state).toHaveBeenLastCalledWith('requested');
    expect(chrome.downloads.download).toHaveBeenCalledOnce();
    downloader.dispose();
  });

  it('uses the exact bytes with neutral Save As options and only the assigned terminal ID', async () => {
    const { downloader, state } = setup();
    downloader.save(bytes, state);
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes);
    expect(blob.type).toBe('application/json;charset=utf-8');
    expect(chrome.downloads.download).toHaveBeenCalledWith(
      {
        url: 'blob:private-page/opaque',
        filename: 'liska-owner-recovery-capsule.json',
        saveAs: true,
        conflictAction: 'uniquify',
      },
      expect.any(Function)
    );
    change(900, 'complete');
    callback(31);
    change(900, 'interrupted');
    expect(state.mock.calls).toEqual([['requested']]);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    change(31, 'complete');
    expect(state.mock.calls).toEqual([['requested'], ['browser-complete']]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:private-page/opaque');
    expect(chrome.downloads.onChanged.removeListener).toHaveBeenCalledWith(listener);
    expect(downloader.pending).toBe(false);
  });

  it('reconciles an early terminal and an exact terminal search result', async () => {
    let active = setup();
    active.downloader.save(bytes, active.state);
    change(48, 'interrupted');
    callback(48);
    expect(active.state.mock.calls).toEqual([['requested'], ['interrupted']]);
    expect(chrome.downloads.search).not.toHaveBeenCalled();

    vi.mocked(chrome.downloads.onChanged.addListener).mockClear();
    vi.mocked(chrome.downloads.search).mockResolvedValue([
      { id: 2, state: 'interrupted' },
      { id: 60, state: 'complete' },
    ] as chrome.downloads.DownloadItem[]);
    active = setup();
    active.downloader.save(bytes, active.state);
    callback(60);
    await Promise.resolve();
    expect(chrome.downloads.search).toHaveBeenCalledWith({ id: 60 });
    expect(active.state.mock.calls).toEqual([['requested'], ['browser-complete']]);
  });

  it('reports callback loss as unknown, never searches or retries without an exact ID, and accepts a late terminal receipt', async () => {
    const { downloader, state } = setup();
    downloader.save(bytes, state);
    change(77, 'complete');
    await vi.advanceTimersByTimeAsync(DOWNLOAD_TIMEOUT_MS);
    expect(state.mock.calls).toEqual([['requested'], ['unknown']]);
    expect(chrome.downloads.search).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    downloader.save(bytes, state);
    expect(chrome.downloads.download).toHaveBeenCalledOnce();
    callback(77);
    expect(state.mock.calls).toEqual([['requested'], ['unknown'], ['browser-complete']]);
    expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  });

  it('bounds unknown observation even when exact-ID search hangs and holds the Blob only until terminal or disposal', async () => {
    const { downloader, state } = setup();
    vi.mocked(chrome.downloads.search).mockImplementation(() => new Promise(() => {}));
    downloader.save(bytes, state);
    callback(77);
    await vi.advanceTimersByTimeAsync(DOWNLOAD_TIMEOUT_MS + DOWNLOAD_LATE_MS);
    expect(state.mock.calls).toEqual([['requested'], ['unknown']]);
    expect(chrome.downloads.onChanged.removeListener).toHaveBeenCalledWith(listener);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    downloader.dispose();
    change(77, 'complete');
    expect(state.mock.calls).toEqual([['requested'], ['unknown']]);
    expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  });

  it('reports a known callback failure without leaking its message or retrying', () => {
    const { downloader, state } = setup();
    downloader.save(bytes, state);
    Object.defineProperty(chrome.runtime, 'lastError', {
      value: { message: 'private label' },
      writable: true,
      configurable: true,
    });
    callback(undefined);
    expect(state.mock.calls).toEqual([['requested'], ['failed']]);
    expect(chrome.downloads.download).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  });

  it('does not retry after an indeterminate dispatch throw', () => {
    const { downloader, state } = setup();
    vi.mocked(chrome.downloads.download).mockImplementation(() => {
      throw new Error('private');
    });
    downloader.save(bytes, state);
    expect(state.mock.calls).toEqual([['requested'], ['unknown']]);
    downloader.save(bytes, state);
    expect(chrome.downloads.download).toHaveBeenCalledOnce();
    downloader.dispose();
    expect(URL.revokeObjectURL).toHaveBeenCalledOnce();
  });
});
