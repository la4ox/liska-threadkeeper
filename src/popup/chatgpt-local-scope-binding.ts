import {
  FORGET_SCOPE_BINDING,
  INSPECT_SCOPE_BINDING,
  PREPARE_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  SCOPE_BINDING_ACK,
  SCOPE_BINDING_HANDLE_MS,
  snapshotScopeBindingResult,
  type ScopeBindingAction,
  type ScopeBindingRequest,
  type ScopeBindingResult,
  type ScopeBindingTarget,
} from '../lib/chatgpt-local-scope-binding-contract';
import { getMessage } from '../lib/i18n';

export interface ScopeBindingElements {
  panel: HTMLElement;
  inspect: HTMLButtonElement;
  acknowledgement: HTMLInputElement;
  prepare: HTMLButtonElement;
  retain: HTMLButtonElement;
  forget: HTMLButtonElement;
  status: HTMLElement;
}

const english = {
  chatgptBindingWorking: 'Checking the local association…',
  chatgptBindingInspectFirst: 'Inspect this slot before preparing or forgetting an association.',
  chatgptBindingAbsent: 'No local association for this slot.',
  chatgptBindingPresent: 'A local association is retained. The pseudonym stays hidden.',
  chatgptBindingPrepared: 'This observation is ready for one local retention click.',
  chatgptBindingRetained: 'Local association retained.',
  chatgptBindingUnchanged: 'The exact local association was already retained.',
  chatgptBindingForgotten: 'Local association removed. The slot and archives are unchanged.',
  chatgptBindingConflict:
    'A different association is retained for this slot. Nothing was replaced.',
  chatgptBindingEvidenceUnavailable: 'No eligible, closed observation is available in this worker.',
  chatgptBindingPrepareAgain:
    'The preparation expired or the evidence changed. Nothing was retained by this attempt. Prepare again if appropriate.',
  chatgptBindingSlotChanged: 'The local slot changed. Refresh the slot list and select it again.',
  chatgptBindingUnknown:
    'The change could not be confirmed. Inspect this slot to read its current association state. Nothing will retry automatically.',
  chatgptBindingStopped: 'The action stopped. No local association change was confirmed.',
} as const;
type MessageKey = keyof typeof english;

function message(key: MessageKey): string {
  const translated = getMessage(key);
  return translated === key ? english[key] : translated;
}

function statusKey(result: ScopeBindingResult): MessageKey {
  switch (result.code) {
    case 'absent':
      return 'chatgptBindingAbsent';
    case 'present':
      return 'chatgptBindingPresent';
    case 'prepared':
      return 'chatgptBindingPrepared';
    case 'retained':
      return 'chatgptBindingRetained';
    case 'unchanged':
      return 'chatgptBindingUnchanged';
    case 'forgotten':
      return 'chatgptBindingForgotten';
    case 'conflict':
      return 'chatgptBindingConflict';
    case 'evidence-unavailable':
      return 'chatgptBindingEvidenceUnavailable';
    case 'evidence-changed':
    case 'consent-invalid':
      return 'chatgptBindingPrepareAgain';
    case 'slot-changed':
      return 'chatgptBindingSlotChanged';
    default:
      return 'chatgptBindingStopped';
  }
}

function sendBindingRequest(request: ScopeBindingRequest): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('no reply')), 18_000);
    try {
      chrome.runtime.sendMessage(request, response => {
        clearTimeout(timer);
        if (chrome.runtime.lastError) reject(new Error('no reply'));
        else resolve(response);
      });
    } catch {
      clearTimeout(timer);
      reject(new Error('no reply'));
    }
  });
}

function mutationOutcomeUnknown(action: ScopeBindingAction, result?: ScopeBindingResult): boolean {
  return (
    (action === RETAIN_SCOPE_BINDING || action === FORGET_SCOPE_BINDING) &&
    (!result || result.code === 'result-invalid' || result.code === 'outcome-unknown')
  );
}

export class ChatGptLocalScopeBinding {
  private target?: ScopeBindingTarget;
  private generation = 0;
  private pending = false;
  private leaving = false;
  private inspection?: 'present' | 'absent';
  private acknowledged = false;
  private handle?: string;
  private expiry?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly elements: ScopeBindingElements,
    private readonly send: (request: ScopeBindingRequest) => Promise<unknown> = sendBindingRequest
  ) {}

  setup(): void {
    const { inspect, prepare, retain, forget, acknowledgement } = this.elements;
    inspect.addEventListener('click', event => void this.handleClick(event, INSPECT_SCOPE_BINDING));
    prepare.addEventListener('click', event => void this.handleClick(event, PREPARE_SCOPE_BINDING));
    retain.addEventListener('click', event => void this.handleClick(event, RETAIN_SCOPE_BINDING));
    forget.addEventListener('click', event => void this.handleClick(event, FORGET_SCOPE_BINDING));
    acknowledgement.addEventListener('change', event => this.handleAcknowledgement(event));
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') this.invalidateObservation();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(
      'pagehide',
      () => {
        this.leaving = true;
        this.invalidateObservation();
        document.removeEventListener('visibilitychange', onVisibility);
      },
      { once: true }
    );
    this.clearConsent();
    this.render();
  }

  select(target: ScopeBindingTarget | undefined): void {
    if (
      this.target?.slotId === target?.slotId &&
      this.target?.expectedRevision === target?.expectedRevision
    )
      return;
    this.target = target && { ...target };
    this.inspection = undefined;
    this.generation++;
    this.clearConsent();
    this.elements.status.textContent = target ? message('chatgptBindingInspectFirst') : '';
    this.render();
  }

  invalidateObservation(): void {
    const hadConsent = this.acknowledged || this.handle !== undefined;
    this.generation++;
    this.clearConsent();
    if (this.pending) {
      this.inspection = undefined;
      if (this.target) this.writeStatus('chatgptBindingInspectFirst');
    } else if (hadConsent && this.target) this.writeStatus('chatgptBindingPrepareAgain');
    this.render();
  }

  handleAcknowledgement(event: Event): void {
    const { acknowledgement } = this.elements;
    if (acknowledgement.disabled) return;
    this.generation++;
    const hadHandle = this.handle !== undefined;
    this.clearHandle();
    this.acknowledged = event.isTrusted === true && acknowledgement.checked;
    acknowledgement.checked = this.acknowledged;
    if (hadHandle) this.writeStatus('chatgptBindingPrepareAgain');
    this.render();
  }

  private clearHandle(): void {
    this.handle = undefined;
    clearTimeout(this.expiry);
    this.expiry = undefined;
  }

  private clearConsent(): void {
    this.clearHandle();
    this.acknowledged = false;
    this.elements.acknowledgement.checked = false;
  }

  private writeStatus(key: MessageKey): void {
    this.elements.status.textContent = message(key);
  }

  private render(): void {
    const { panel, inspect, prepare, retain, forget, acknowledgement } = this.elements;
    panel.hidden = !this.target;
    const allowed = !!this.target && !this.pending && !this.leaving;
    inspect.disabled = !allowed;
    forget.disabled = !allowed || this.inspection !== 'present';
    acknowledgement.disabled = !allowed || this.inspection !== 'absent';
    prepare.disabled = acknowledgement.disabled || !this.acknowledged || !acknowledgement.checked;
    retain.disabled = prepare.disabled || !this.handle;
  }

  private freezeRequest(action: ScopeBindingAction): ScopeBindingRequest | undefined {
    const { inspect, prepare, retain, forget, acknowledgement } = this.elements;
    const buttons = {
      [INSPECT_SCOPE_BINDING]: inspect,
      [FORGET_SCOPE_BINDING]: forget,
      [PREPARE_SCOPE_BINDING]: prepare,
      [RETAIN_SCOPE_BINDING]: retain,
    };
    if (!this.target || this.pending || this.leaving || buttons[action].disabled) return;
    if (action === INSPECT_SCOPE_BINDING) return Object.freeze({ action, ...this.target });
    if (action === FORGET_SCOPE_BINDING && this.inspection === 'present')
      return Object.freeze({ action, ...this.target });
    if (this.inspection !== 'absent') return;
    if (!this.acknowledged || !acknowledgement.checked) return;
    if (action === PREPARE_SCOPE_BINDING) return Object.freeze({ action, ...this.target });
    if (this.handle)
      return Object.freeze({
        action,
        ...this.target,
        acknowledgement: SCOPE_BINDING_ACK,
        handle: this.handle,
      });
  }

  async handleClick(event: Event, action: ScopeBindingAction): Promise<void> {
    if (event.isTrusted !== true) return;
    const request = this.freezeRequest(action);
    if (!request) return;
    if (action === PREPARE_SCOPE_BINDING) this.clearHandle();
    else this.clearConsent();
    const generation = this.generation;
    const started = performance.now();
    this.pending = true;
    this.render();
    this.writeStatus('chatgptBindingWorking');
    let result: ScopeBindingResult | undefined;
    try {
      result = snapshotScopeBindingResult(await this.send(request), action);
    } catch {
      // Lost reply is not a failed write. A subsequent user Inspect is readback, not a retry.
    } finally {
      this.pending = false;
    }
    if (!this.leaving && generation === this.generation) this.applyResult(action, result, started);
    this.render();
  }

  private applyResult(
    action: ScopeBindingAction,
    result: ScopeBindingResult | undefined,
    started: number
  ): void {
    if (action === INSPECT_SCOPE_BINDING)
      this.inspection =
        result?.code === 'present' || result?.code === 'absent' ? result.code : undefined;
    if (mutationOutcomeUnknown(action, result)) {
      this.inspection = undefined;
      this.writeStatus('chatgptBindingUnknown');
      return;
    }
    if (result?.code === 'slot-changed') {
      this.inspection = undefined;
      this.clearConsent();
    }
    // A mutation receipt is not readback. Every later action starts with a fresh Inspect.
    if (action === RETAIN_SCOPE_BINDING || action === FORGET_SCOPE_BINDING)
      this.inspection = undefined;
    if (result?.code === 'prepared') {
      const remaining = SCOPE_BINDING_HANDLE_MS - (performance.now() - started);
      if (remaining <= 0) return this.invalidateObservation();
      this.handle = result.handle;
      this.expiry = setTimeout(() => this.invalidateObservation(), remaining);
    }
    this.writeStatus(result ? statusKey(result) : 'chatgptBindingStopped');
  }
}
