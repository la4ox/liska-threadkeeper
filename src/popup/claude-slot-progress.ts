import {
  CLAUDE_PROGRESS_ACTION,
  readProgressReceipt,
  type ProgressReceipt,
} from '../lib/claude-slot-progress-contract';
import { getMessage } from '../lib/i18n';

export interface ClaudeSlotProgressElements {
  inspect: HTMLButtonElement;
  status: HTMLElement;
}

interface ClaudeSlotProgressActions {
  selectedSlot: () => string | undefined;
  begin: () => boolean;
  end: () => void;
  invalidateManualStart: () => void;
}

const stopKeys: Record<Exclude<ProgressReceipt['status'], 'observed'>, string> = {
  unavailable: 'claudeProgress_unavailable',
  busy: 'claudeProgress_busy',
  changed: 'claudeProgress_changed',
  conflict: 'claudeProgress_conflict',
  'invalid-request': 'claudeProgress_invalidRequest',
  'invalid-sender': 'claudeProgress_invalidSender',
};

/** An explicit local observation only; it creates no execution authority. */
export class ClaudeSlotProgress {
  private disabled = true;
  private closed = false;
  private selection: string | undefined;
  private generation = 0;

  constructor(
    private readonly elements: ClaudeSlotProgressElements,
    private readonly actions: ClaudeSlotProgressActions
  ) {}

  setupListeners(slot: HTMLSelectElement): void {
    slot.addEventListener('change', () => {
      // Even an away-and-back change must fence an outstanding observation.
      this.selection = this.actions.selectedSlot();
      this.invalidate();
      this.renderControls();
    });
    this.elements.inspect.addEventListener('click', event => void this.handle(event));
    // Another extension surface may change the local records while this view is away.
    window.addEventListener('blur', () => this.invalidate());
    window.addEventListener(
      'pagehide',
      () => {
        this.closed = true;
        this.invalidate();
        this.renderControls();
      },
      { once: true }
    );
  }

  setDisabled(disabled: boolean): void {
    this.disabled = disabled;
    this.synchronizeSelection();
    this.renderControls();
  }

  /** Clear both displayed evidence and any in-flight result before another action. */
  invalidate(): void {
    this.generation++;
    this.elements.status.textContent = getMessage('claudeProgress_uninspected');
  }

  private synchronizeSelection(): void {
    const selection = this.actions.selectedSlot();
    if (selection === this.selection) return;
    this.selection = selection;
    this.invalidate();
  }

  private renderControls(): void {
    this.elements.inspect.disabled = this.closed || this.disabled || !this.selection;
  }

  private showReceipt(receipt: ProgressReceipt): void {
    if (receipt.status !== 'observed') {
      this.elements.status.textContent = getMessage(stopKeys[receipt.status]);
      return;
    }
    const lines = [
      getMessage('claudeProgress_snapshot'),
      getMessage('claudeProgress_seed', [String(receipt.seedTargets), String(receipt.held)]),
      getMessage('claudeProgress_candidates', [
        String(receipt.candidates),
        String(receipt.untouched),
      ]),
      getMessage('claudeProgress_charged', String(receipt.charged)),
      getMessage('claudeProgress_outcomes', [
        String(receipt.confirmed),
        String(receipt.confirmedEmpty),
        String(receipt.partial),
      ]),
      getMessage('claudeProgress_pending', [String(receipt.reserved), String(receipt.uncertain)]),
      getMessage('claudeProgress_stops', [
        String(receipt.scopeStopped),
        String(receipt.destinationUnverified),
      ]),
      getMessage(receipt.newWorkBlocked ? 'claudeProgress_blocked' : 'claudeProgress_notBlocked'),
    ];
    this.elements.status.replaceChildren(
      ...lines.map(line => {
        const row = document.createElement('div');
        row.textContent = line;
        return row;
      })
    );
  }

  async handle(event: Event): Promise<void> {
    if (event.isTrusted !== true || this.disabled || this.closed) return;
    this.synchronizeSelection();
    this.renderControls();
    const slotId = this.selection;
    if (!slotId || !this.actions.begin()) return;
    // begin() invalidates older evidence through the common settings lock.
    const generation = this.generation;
    try {
      this.actions.invalidateManualStart();
      this.elements.status.textContent = getMessage('claudeProgress_working');
      const raw: unknown = await chrome.runtime.sendMessage({
        action: CLAUDE_PROGRESS_ACTION,
        slotId,
      });
      if (this.closed || this.generation !== generation || this.actions.selectedSlot() !== slotId)
        return;
      const receipt = readProgressReceipt(raw);
      if (receipt) this.showReceipt(receipt);
      else this.elements.status.textContent = getMessage('claudeProgress_unavailable');
    } catch {
      if (!this.closed && this.generation === generation && this.actions.selectedSlot() === slotId)
        this.elements.status.textContent = getMessage('claudeProgress_unavailable');
    } finally {
      this.actions.end();
    }
  }
}
