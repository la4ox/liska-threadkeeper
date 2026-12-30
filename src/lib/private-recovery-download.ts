export const DOWNLOAD_TIMEOUT_MS = 30_000;
export const DOWNLOAD_LATE_MS = 120_000;
const MAX_EARLY = 32;
const PRESETS = {
  'claude-owner': { filename: 'liska-owner-recovery-capsule.json', maxBytes: 384 * 1024 },
  'chatgpt-scope': { filename: 'liska-chatgpt-scope-recovery.json', maxBytes: 4096 },
} as const;
type RecoveryKind = keyof typeof PRESETS;
type Preset = (typeof PRESETS)[RecoveryKind];
type Terminal = 'browser-complete' | 'interrupted';
export type DownloadState = 'requested' | Terminal | 'failed' | 'unknown';

function terminal(raw: unknown): Terminal | undefined {
  if (raw === 'complete') return 'browser-complete';
  if (raw === 'interrupted') return 'interrupted';
}

/** One Blob URL and one exact-ID observer. No lookup by path, URL or recent history. */
class Attempt {
  private id?: number;
  private listening = false;
  private observed = false;
  private expired = false;
  private closed = false;
  private timer?: ReturnType<typeof setTimeout>;
  private lateTimer?: ReturnType<typeof setTimeout>;
  private readonly early = new Map<number, Terminal>();

  constructor(
    private readonly url: string,
    private readonly publish: (state: DownloadState) => void,
    private readonly settled: () => void
  ) {}

  private readonly changed = (delta: chrome.downloads.DownloadDelta) => {
    const outcome = terminal(delta.state?.current);
    if (!outcome || this.expired || this.closed) return;
    if (this.id !== undefined) {
      if (delta.id === this.id) this.finish(outcome);
    } else if (!this.early.has(delta.id) && this.early.size < MAX_EARLY)
      this.early.set(delta.id, outcome);
  };

  private unlisten() {
    if (this.listening) {
      this.listening = false;
      try {
        chrome.downloads.onChanged.removeListener(this.changed);
      } catch {
        /* The observer remains fenced even if the browser context is gone. */
      }
    }
    this.early.clear();
  }

  dispose() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timer);
    clearTimeout(this.lateTimer);
    try {
      this.unlisten();
    } finally {
      URL.revokeObjectURL(this.url);
    }
  }

  private finish(state: Terminal | 'failed') {
    if (this.expired || this.closed) return;
    this.dispose();
    this.settled();
    this.publish(state);
  }

  private readonly unknown = () => {
    if (this.observed || this.closed) return;
    this.observed = true;
    clearTimeout(this.timer);
    this.lateTimer = setTimeout(() => {
      this.expired = true;
      this.unlisten();
      // The chooser may still own the URL. Keep exactly one until page disposal
      // rather than disrupting a potentially accepted but unobserved download.
    }, DOWNLOAD_LATE_MS);
    this.publish('unknown');
  };

  private async search(id: number) {
    try {
      const items = await chrome.downloads.search({ id });
      const matches = items.filter(item => item.id === id);
      const state = matches.length === 1 ? terminal(matches[0].state) : undefined;
      if (state) this.finish(state);
    } catch {
      /* Only a positive terminal observation settles the outcome. */
    }
  }

  private readonly accepted = (id: number | undefined) => {
    // Read lastError to consume callback diagnostics, never surface its message.
    const failed = Boolean(chrome.runtime.lastError);
    if (this.closed || this.expired || this.id !== undefined) return;
    if (failed) return this.finish('failed');
    if (id === undefined || !Number.isSafeInteger(id) || id < 0) return this.unknown();
    this.id = id;
    const early = this.early.get(id);
    this.early.clear();
    if (early) this.finish(early);
    else void this.search(id);
  };

  start(filename: Preset['filename']) {
    try {
      this.listening = true;
      chrome.downloads.onChanged.addListener(this.changed);
    } catch {
      this.finish('failed');
      return;
    }
    this.timer = setTimeout(this.unknown, DOWNLOAD_TIMEOUT_MS);
    this.publish('requested');
    try {
      chrome.downloads.download(
        { url: this.url, filename, saveAs: true, conflictAction: 'uniquify' },
        this.accepted
      );
    } catch {
      // Dispatch may have won the race. Never open another dialog automatically.
      this.unknown();
    }
  }
}

export class PrivateRecoveryDownloader {
  readonly #preset?: Preset;
  private current?: Attempt;
  private closed = false;

  constructor(kind: RecoveryKind) {
    if (kind === 'claude-owner' || kind === 'chatgpt-scope') this.#preset = PRESETS[kind];
  }

  get pending() {
    return this.current !== undefined;
  }

  save(bytes: Uint8Array, publish: (state: DownloadState) => void) {
    if (this.closed || this.pending) return;
    const preset = this.#preset;
    if (!preset || !bytes.length || bytes.length > preset.maxBytes || !chrome.downloads?.download) {
      publish('failed');
      return;
    }
    let url: string;
    try {
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/json;charset=utf-8' });
      url = URL.createObjectURL(blob);
    } catch {
      publish('failed');
      return;
    }
    this.current = new Attempt(url, publish, () => {
      this.current = undefined;
    });
    this.current.start(preset.filename);
  }

  dispose() {
    this.closed = true;
    this.current?.dispose();
    this.current = undefined;
  }
}
