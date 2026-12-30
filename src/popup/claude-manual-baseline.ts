import {
  MANUAL_ACTION,
  MANUAL_ASSERTION,
  readManualReceipt,
  type ManualReceipt,
  type ManualRequest,
  type ManualState,
} from '../lib/claude-manual-contract';
import type { CollectorSource } from '../lib/claude-account-collector-contract';
import { getMessage } from '../lib/i18n';
import { sendMessage } from '../lib/messaging';
import { selectedSource } from './account-catalog';

export interface ManualBaselineElements {
  inspect: HTMLButtonElement;
  start: HTMLButtonElement;
  recover: HTMLButtonElement;
  confirmation: HTMLInputElement;
  status: HTMLElement;
}

interface ManualBaselineActions {
  selectedSlot: () => string | undefined;
  begin: () => boolean;
  end: () => void;
}

type ManualCommand = 'inspect' | 'start' | 'recover';
type InspectedContext = { slotId: string; source: CollectorSource };

const stateKeys: Record<ManualState, string> = {
  none: 'manualBaselineStateNone',
  eligible: 'manualBaselineStateEligible',
  reserved: 'manualBaselineStateReserved',
  'in-flight': 'manualBaselineStateInFlight',
  confirmed: 'manualBaselineStateConfirmed',
  'confirmed-empty': 'manualBaselineStateConfirmedEmpty',
  'destination-unverified': 'manualBaselineStateDestinationUnverified',
  partial: 'manualBaselineStatePartial',
  'scope-stopped': 'manualBaselineStateScopeStopped',
  unknown: 'manualBaselineStateUnknown',
  stopped: 'manualBaselineStateStopped',
};

function sameSource(a: CollectorSource, b: CollectorSource): boolean {
  return a.tabId === b.tabId && a.windowId === b.windowId && a.url === b.url;
}

// The strict public contract is validated on return; no unknown object is rendered.
function sendManual(request: ManualRequest): Promise<unknown> {
  return (sendMessage as unknown as (message: ManualRequest) => Promise<unknown>)(request);
}

/** One explicit action at a time. There is no timer, retry, or persisted assertion. */
export class ClaudeManualBaseline {
  private selection: string | undefined;
  private context: InspectedContext | undefined;
  private receipt: ManualReceipt | undefined;
  private inspectedStartable = false;
  private uncertain = false;
  private disabled = true;
  private sourceWatchReady = false;
  private generation = 0;

  constructor(
    private readonly elements: ManualBaselineElements,
    private readonly actions: ManualBaselineActions
  ) {}

  setupListeners(slot: HTMLSelectElement): void {
    this.setupSourceWatch();
    slot.addEventListener('change', () => {
      this.synchronizeSelection();
      this.renderControls();
    });
    this.elements.confirmation.addEventListener('change', () => this.renderControls());
    this.elements.inspect.addEventListener('click', event => void this.handle(event, 'inspect'));
    this.elements.start.addEventListener('click', event => void this.handle(event, 'start'));
    this.elements.recover.addEventListener('click', event => void this.handle(event, 'recover'));
  }

  setDisabled(disabled: boolean): void {
    this.disabled = disabled;
    this.synchronizeSelection();
    this.renderControls();
  }

  /** A separate progress inspection cannot retain authority to start from an older inspection. */
  invalidateStartAuthorization(): void {
    this.inspectedStartable = false;
    this.elements.confirmation.checked = false;
    // Keep the inspected context and receipt for recovery of reserved/uncertain work.
    this.renderControls();
  }

  private synchronizeSelection(): void {
    const selected = this.actions.selectedSlot();
    if (selected === this.selection) return;
    this.generation++;
    this.selection = selected;
    this.context = undefined;
    this.receipt = undefined;
    this.inspectedStartable = false;
    this.uncertain = false;
    this.elements.confirmation.checked = false;
    this.show('manualBaselineUninspected');
  }

  private invalidateSource(): void {
    if (!this.context) return;
    this.generation++;
    this.context = undefined;
    this.receipt = undefined;
    this.inspectedStartable = false;
    this.uncertain = false;
    this.elements.confirmation.checked = false;
    this.show('manualBaselineContextInvalidated');
    this.renderControls();
  }

  private setupSourceWatch(): void {
    const updated = (id: number, info: chrome.tabs.TabChangeInfo) => {
      if (
        id === this.context?.source.tabId &&
        (info.url !== undefined || info.status === 'loading')
      )
        this.invalidateSource();
    };
    const activated = (info: chrome.tabs.TabActiveInfo) => {
      const source = this.context?.source;
      if (source && info.windowId === source.windowId && info.tabId !== source.tabId)
        this.invalidateSource();
    };
    const removed = (id: number) => {
      if (id === this.context?.source.tabId) this.invalidateSource();
    };
    const focused = (id: number) => {
      if (this.context && id !== this.context.source.windowId) this.invalidateSource();
    };
    const cleanup = () => {
      chrome.tabs.onUpdated?.removeListener(updated);
      chrome.tabs.onActivated?.removeListener(activated);
      chrome.tabs.onRemoved?.removeListener(removed);
      chrome.windows?.onFocusChanged?.removeListener(focused);
      this.sourceWatchReady = false;
      this.invalidateSource();
      this.renderControls();
    };
    try {
      chrome.tabs.onUpdated.addListener(updated);
      chrome.tabs.onActivated.addListener(activated);
      chrome.tabs.onRemoved.addListener(removed);
      chrome.windows.onFocusChanged.addListener(focused);
      window.addEventListener('pagehide', cleanup, { once: true });
      this.sourceWatchReady = true;
    } catch {
      cleanup();
    }
  }

  private recoverable(): boolean {
    return (
      this.uncertain ||
      this.receipt?.state === 'reserved' ||
      this.receipt?.state === 'in-flight' ||
      this.receipt?.state === 'unknown'
    );
  }

  private renderControls(): void {
    const selected = !!this.selection;
    const startable =
      selected && this.sourceWatchReady && this.inspectedStartable && !!this.context;
    this.elements.inspect.disabled = this.disabled || !selected;
    this.elements.confirmation.disabled = this.disabled || !startable;
    this.elements.start.disabled =
      this.disabled || !startable || !this.elements.confirmation.checked;
    this.elements.recover.disabled =
      this.disabled || !this.sourceWatchReady || !selected || !this.context || !this.recoverable();
  }

  private show(key: string): void {
    this.elements.status.textContent = getMessage(key);
  }

  private showReceipt(receipt: ManualReceipt): void {
    const message = [
      getMessage(stateKeys[receipt.state]),
      getMessage('manualBaselineReceipt', [
        String(receipt.charged),
        String(receipt.verifiedArtifacts),
      ]),
    ];
    if (!this.sourceWatchReady) message.push(getMessage('manualBaselineWatchUnavailable'));
    this.elements.status.textContent = message.join(' ');
  }

  private canHandle(command: ManualCommand, slotId: string, context?: InspectedContext): boolean {
    if (command === 'inspect') return true;
    if (!this.sourceWatchReady || context?.slotId !== slotId) return false;
    return command === 'recover'
      ? this.recoverable()
      : this.inspectedStartable && this.elements.confirmation.checked;
  }

  async handle(event: Event, command: ManualCommand): Promise<void> {
    if (event.isTrusted !== true || this.disabled) return;
    this.synchronizeSelection();
    const slotId = this.selection;
    // Freeze the previously inspected source and the selected slot before any await.
    const context = this.context && {
      slotId: this.context.slotId,
      source: { ...this.context.source },
    };
    if (!slotId || !this.canHandle(command, slotId, context)) {
      this.renderControls();
      return;
    }
    if (!this.actions.begin()) return;
    // A failed inspection must not erase a previously observed orphan/uncertainty.
    if (command === 'inspect' && this.recoverable()) this.uncertain = true;
    this.inspectedStartable = false;
    // Every action consumes any prior assertion; it is never saved or reused.
    this.elements.confirmation.checked = false;
    let alive = true;
    const generation = this.generation;
    const leaving = () => {
      alive = false;
    };
    window.addEventListener('pagehide', leaving, { once: true });
    this.show('manualBaselineWorking');
    try {
      await this.execute(command, slotId, context, () => alive && this.generation === generation);
    } finally {
      window.removeEventListener('pagehide', leaving);
      this.actions.end();
      this.renderControls();
    }
  }

  private sourceUsable(
    command: ManualCommand,
    context: InspectedContext | undefined,
    source: CollectorSource | undefined
  ): source is CollectorSource {
    if (!source) {
      this.receipt = undefined;
      this.show('manualBaselineSourceRequired');
      return false;
    }
    if (command !== 'inspect' && (!context || !sameSource(context.source, source))) {
      if (command === 'start') {
        this.receipt = undefined;
        this.context = undefined;
      }
      this.show('manualBaselineSourceChanged');
      return false;
    }
    return true;
  }

  private acceptReceipt(command: ManualCommand, raw: unknown): void {
    const receipt = readManualReceipt(raw);
    if (!receipt) {
      this.receipt = undefined;
      this.show(command === 'inspect' ? 'manualBaselineUnavailable' : 'manualBaselineLost');
      return;
    }
    this.receipt = receipt;
    this.inspectedStartable =
      command === 'inspect' && (receipt.state === 'eligible' || receipt.state === 'reserved');
    this.uncertain = false;
    this.showReceipt(receipt);
  }

  private async execute(
    command: ManualCommand,
    slotId: string,
    context: InspectedContext | undefined,
    alive: () => boolean
  ): Promise<void> {
    let sent = false;
    try {
      // This query starts in the click task, after freezing the slot and inspected source.
      const selected = chrome.tabs.query({ active: true, currentWindow: true });
      const { source } = selectedSource(await selected);
      if (!alive()) return;
      if (this.actions.selectedSlot() !== slotId) {
        this.synchronizeSelection();
        return;
      }
      if (!this.sourceUsable(command, context, source)) return;
      const frozenSource = command === 'inspect' ? source : context!.source;
      this.context = { slotId, source: frozenSource };
      // A lost reply after dispatch is uncertain; do not infer that no work happened.
      if (command !== 'inspect') this.uncertain = true;
      sent = true;
      const raw = await sendManual({
        action: MANUAL_ACTION,
        command,
        slotId,
        source: frozenSource,
        ...(command === 'start' ? { assertion: MANUAL_ASSERTION } : {}),
      });
      if (alive() && this.actions.selectedSlot() === slotId) this.acceptReceipt(command, raw);
    } catch {
      if (alive()) {
        this.receipt = undefined;
        this.show(
          sent && command !== 'inspect' ? 'manualBaselineLost' : 'manualBaselineUnavailable'
        );
      }
    }
  }
}
