import {
  CREATE_LOCAL_SLOT,
  SLOT_LIMIT,
  newSlotId,
  snapshotLocalSlotInventory,
  snapshotLocalSlotMutation,
  validSlotLabel,
  type ChatGptLocalSlot,
  type LocalSlotMutation,
  type LocalSlotMutationResult,
  type LocalSlotRequest,
} from '../lib/chatgpt-local-slot-contract';
import { getMessage } from '../lib/i18n';

export interface ChatGptLocalSlotElements {
  slot: HTMLSelectElement;
  editor: HTMLElement;
  label: HTMLInputElement;
  create: HTMLButtonElement;
  rename: HTMLButtonElement;
  refresh: HTMLButtonElement;
  status: HTMLElement;
}

const english = {
  chatgptSlotsChoose: 'Choose a local slot…',
  chatgptSlotsNew: 'New local slot…',
  chatgptSlotsLoading: 'Checking local slots…',
  chatgptSlotsReady: 'Choose a slot or create one.',
  chatgptSlotsFull: 'All 16 local slots are in use.',
  chatgptSlotsUnavailable: 'Local slots could not be read. Use Refresh to check again.',
  chatgptSlotsUnsupported: 'This local slot storage format is not supported. Nothing was reset.',
  chatgptSlotsCorrupt: 'Local slot data could not be verified. Nothing was reset.',
  chatgptSlotsWorking: 'Saving the local slot…',
  chatgptSlotsSaved: 'Local slot saved.',
  chatgptSlotsUnchanged: 'The local slot already has this label.',
  chatgptSlotsConflict: 'The local slot changed or the ID is in use. Refresh before continuing.',
  chatgptSlotsStopped: 'The local slot change did not complete. Refresh before continuing.',
  chatgptSlotsRevisionLimit: 'This local slot has reached its rename limit.',
  chatgptSlotsUnknown:
    'The result could not be confirmed. Use Refresh to check before trying again.',
  chatgptSlotsReadbackMatch: 'The local slot now matches the requested change.',
  chatgptSlotsReadbackMismatch: 'The local slot does not match the requested change.',
} as const;
type MessageKey = keyof typeof english;

function message(key: MessageKey): string {
  const translated = getMessage(key);
  return translated === key ? english[key] : translated;
}

function displayLabel(slot: ChatGptLocalSlot, slots: readonly ChatGptLocalSlot[]): string {
  let length = 6;
  while (
    length < 32 &&
    slots.some(
      other =>
        other.slotId !== slot.slotId && other.slotId.slice(-length) === slot.slotId.slice(-length)
    )
  )
    length++;
  return `${slot.label} · ${slot.slotId.slice(-length)}`;
}

function requestLocalSlots(request: LocalSlotRequest): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('no reply')), 9000);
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

function failureMessage(code: string): MessageKey {
  switch (code) {
    case 'unsupported':
      return 'chatgptSlotsUnsupported';
    case 'corrupt':
      return 'chatgptSlotsCorrupt';
    case 'conflict':
      return 'chatgptSlotsConflict';
    case 'full':
      return 'chatgptSlotsFull';
    case 'revision-limit':
      return 'chatgptSlotsRevisionLimit';
    default:
      return 'chatgptSlotsStopped';
  }
}

export class ChatGptLocalSlots {
  private slots: readonly ChatGptLocalSlot[] = [];
  private ready = false;
  private pending = false;
  private leaving = false;
  private generation = 0;
  private uncertain?: LocalSlotMutation;

  constructor(
    private readonly elements: ChatGptLocalSlotElements,
    private readonly send: (request: LocalSlotRequest) => Promise<unknown> = requestLocalSlots,
    private readonly onSelection: (slot: ChatGptLocalSlot | undefined) => void = () => {}
  ) {}

  setup(): void {
    const { slot, label, create, rename, refresh } = this.elements;
    slot.addEventListener('change', () => {
      label.value = this.selected()?.label ?? '';
      this.renderControls();
    });
    label.addEventListener('input', () => this.renderControls());
    create.addEventListener('click', event => void this.handleClick(event, 'create'));
    rename.addEventListener('click', event => void this.handleClick(event, 'rename'));
    refresh.addEventListener('click', event => {
      if (event.isTrusted) void this.refresh();
    });
    window.addEventListener(
      'pagehide',
      () => {
        this.leaving = true;
      },
      { once: true }
    );
    this.renderControls();
  }

  private selected(): ChatGptLocalSlot | undefined {
    return this.slots.find(slot => slot.slotId === this.elements.slot.value);
  }

  private renderControls(): void {
    const { slot, label, editor, create, rename, refresh } = this.elements;
    const isNew = slot.value === 'new';
    const existing = this.selected();
    const allowed = this.ready && !this.pending;
    slot.disabled = !allowed;
    refresh.disabled = this.pending;
    editor.hidden = !isNew && !existing;
    label.disabled = !allowed || editor.hidden;
    create.hidden = !isNew;
    rename.hidden = !existing;
    create.disabled =
      !allowed || !isNew || this.slots.length >= SLOT_LIMIT || !validSlotLabel(label.value);
    rename.disabled = !allowed || !existing || !validSlotLabel(label.value);
    this.onSelection(allowed ? existing : undefined);
  }

  private renderInventory(): void {
    const { slot, label } = this.elements;
    const choose = new Option(message('chatgptSlotsChoose'), '', true, true);
    choose.disabled = true;
    slot.replaceChildren(
      choose,
      ...this.slots.map(row => new Option(displayLabel(row, this.slots), row.slotId))
    );
    if (this.ready && this.slots.length < SLOT_LIMIT)
      slot.add(new Option(message('chatgptSlotsNew'), 'new'));
    slot.value = '';
    label.value = '';
    this.renderControls();
  }

  private writeStatus(key: MessageKey): void {
    this.elements.status.textContent = message(key);
  }

  private current(generation: number): boolean {
    return !this.leaving && generation === this.generation;
  }

  async refresh(): Promise<void> {
    if (this.leaving) return;
    const generation = ++this.generation;
    this.pending = true;
    this.ready = false;
    this.slots = [];
    this.renderInventory();
    this.writeStatus('chatgptSlotsLoading');
    try {
      const inventory = snapshotLocalSlotInventory(
        await this.send({ action: 'listChatGptLocalSlots' })
      );
      if (!this.current(generation)) return;
      if (inventory?.code === 'listed') {
        this.slots = inventory.slots;
        this.ready = true;
        this.writeStatus(this.readbackStatus());
      } else {
        this.writeStatus(
          inventory?.code === 'corrupt' || inventory?.code === 'unsupported'
            ? failureMessage(inventory.code)
            : 'chatgptSlotsUnavailable'
        );
      }
    } catch {
      if (this.current(generation)) this.writeStatus('chatgptSlotsUnavailable');
    } finally {
      if (this.current(generation)) {
        this.pending = false;
        this.renderInventory();
      }
    }
  }

  private readbackStatus(): MessageKey {
    const request = this.uncertain;
    this.uncertain = undefined;
    if (request) {
      const slot = this.slots.find(row => request.slotId === row.slotId);
      const matches =
        slot?.label === request.label &&
        (request.action === CREATE_LOCAL_SLOT
          ? slot.revision === 0
          : slot.revision === request.expectedRevision + 1 ||
            slot.revision === request.expectedRevision);
      return matches ? 'chatgptSlotsReadbackMatch' : 'chatgptSlotsReadbackMismatch';
    }
    return this.slots.length === SLOT_LIMIT ? 'chatgptSlotsFull' : 'chatgptSlotsReady';
  }

  private freezeMutation(kind: 'create' | 'rename'): LocalSlotMutation | undefined {
    const { create, rename, label } = this.elements;
    if (this.pending || !this.ready || this.leaving || !validSlotLabel(label.value)) return;
    if (kind === 'create' && !create.disabled) {
      return Object.freeze({
        action: 'createChatGptLocalSlot',
        slotId: newSlotId(),
        label: label.value,
      });
    }
    const slot = this.selected();
    if (kind === 'rename' && !rename.disabled && slot) {
      return Object.freeze({
        action: 'renameChatGptLocalSlot',
        slotId: slot.slotId,
        label: label.value,
        expectedRevision: slot.revision,
      });
    }
  }

  async handleClick(event: Event, kind: 'create' | 'rename'): Promise<void> {
    if (event.isTrusted !== true) return;
    let request: LocalSlotMutation | undefined;
    try {
      request = this.freezeMutation(kind); // Synchronous, before messaging or any await.
    } catch {
      this.writeStatus('chatgptSlotsStopped');
      return;
    }
    if (!request) return;
    const generation = ++this.generation;
    this.pending = true;
    this.renderControls();
    this.writeStatus('chatgptSlotsWorking');
    let result: LocalSlotMutationResult | undefined;
    try {
      result = snapshotLocalSlotMutation(await this.send(request), request);
    } catch {
      // The slot may already be committed. Never dispatch again from this click.
    }
    if (!this.current(generation)) return;
    this.pending = false;
    if (result?.slot) {
      this.slots = [...this.slots.filter(row => row.slotId !== result.slot.slotId), result.slot];
      this.writeStatus(result.code === 'unchanged' ? 'chatgptSlotsUnchanged' : 'chatgptSlotsSaved');
    } else {
      this.ready = false;
      this.slots = [];
      if (!result || result.code === 'outcome-unknown' || result.code === 'result-invalid') {
        this.uncertain = request;
        this.writeStatus('chatgptSlotsUnknown');
      } else this.writeStatus(failureMessage(result.code));
    }
    this.renderInventory();
  }
}
