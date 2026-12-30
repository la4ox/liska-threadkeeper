import {
  BACKUP_FORGET,
  BACKUP_INSPECT,
  BACKUP_LIST,
  BACKUP_OBSERVE,
  BACKUP_REOPEN_REQUIRED,
  BACKUP_RETAIN,
  capsuleCurrent,
  capsuleMatches,
  snapshotBackupPrepared,
  type BackupCapsule,
  type BackupRequest,
} from '../lib/backup-center-contract';
import type { RequestScopeSource } from '../lib/chatgpt-interactive-request-scope-contract';
import {
  FORGET_SCOPE_BINDING,
  INSPECT_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  SCOPE_BINDING_ACK,
  snapshotScopeBindingResult,
} from '../lib/chatgpt-local-scope-binding-contract';
import {
  localSlotDisplayLabel,
  snapshotLocalSlotInventory,
  type ChatGptLocalSlot,
} from '../lib/chatgpt-local-slot-contract';

type Gesture = Pick<Event, 'isTrusted'>;
type Status =
  | 'sourceRequired'
  | 'launchRejected'
  | 'workerUnavailable'
  | 'loading'
  | 'inventoryUnavailable'
  | 'empty'
  | 'pick'
  | 'inspect'
  | 'inspecting'
  | 'absent'
  | 'absentReopen'
  | 'present'
  | 'readUnavailable'
  | 'observing'
  | 'observationFailed'
  | 'reopenRequired'
  | 'prepared'
  | 'expired'
  | 'retaining'
  | 'retained'
  | 'unchanged'
  | 'conflict'
  | 'full'
  | 'writeStopped'
  | 'writeUnknown'
  | 'forgetting'
  | 'forgotten'
  | 'slotChanged';
type Busy = 'load' | 'inspect' | 'observe' | 'write';

export interface BackupView {
  readonly status: Status;
  readonly labels: readonly string[];
  readonly selected: number;
  readonly canSelect: boolean;
  readonly canInspect: boolean;
  readonly canAcknowledge: boolean;
  readonly acknowledged: boolean;
  readonly canObserve: boolean;
  readonly canRetain: boolean;
  readonly canForget: boolean;
}

type Transport = (request: BackupRequest) => Promise<unknown>;
const DELIVERY_MS = 29_000;
const LOCAL_ACTION_MS = 10_000;

/** Observable data is projected by render(); custody and source never leave private fields. */
export class BackupCenter {
  #source?: RequestScopeSource;
  #capsule?: BackupCapsule;
  #expiry?: ReturnType<typeof setTimeout>;
  #generation = 0;
  #status: Status = 'sourceRequired';
  #busy?: Busy;
  #slots: readonly ChatGptLocalSlot[] = [];
  #labels: readonly string[] = [];
  #selected = -1;
  #inspection?: 'present' | 'absent';
  #acknowledged = false;

  constructor(
    source: RequestScopeSource | undefined,
    private readonly send: Transport,
    private readonly render: (view: BackupView) => void,
    private readonly pageTabId?: number,
    private readonly now = Date.now
  ) {
    this.#source = source;
  }

  #paint() {
    const canAcknowledge =
      this.#inspection === 'absent' && (!this.#busy || this.#busy === 'observe');
    this.render({
      status: this.#status,
      labels: this.#labels,
      selected: this.#selected,
      canSelect: this.#labels.length > 0 && this.#busy !== 'write',
      canInspect: this.#selected >= 0 && !this.#busy,
      canAcknowledge,
      acknowledged: this.#acknowledged,
      canObserve: canAcknowledge && this.#acknowledged && !this.#busy && !this.#capsule,
      canRetain: !!this.#capsule && !this.#busy,
      canForget: this.#inspection === 'present' && !this.#busy,
    });
  }

  #dropCapsule() {
    const capsule = this.#capsule;
    this.#capsule = undefined;
    clearTimeout(this.#expiry);
    this.#expiry = undefined;
    return capsule;
  }

  #reset() {
    ++this.#generation;
    this.#dropCapsule();
    this.#inspection = undefined;
    this.#acknowledged = false;
    this.#busy = undefined;
  }

  #begin(busy: Busy, status: Status) {
    const generation = ++this.#generation;
    this.#busy = busy;
    this.#status = status;
    this.#paint();
    return generation;
  }

  async #request(request: BackupRequest): Promise<unknown> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const deadline = new Promise<undefined>(resolve => {
        timer = setTimeout(
          () => resolve(undefined),
          request.action === BACKUP_OBSERVE ? DELIVERY_MS : LOCAL_ACTION_MS
        );
      });
      return await Promise.race([this.send(request), deadline]);
    } catch {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }

  async start() {
    if (!this.#source) return this.#paint();
    const operation = this.#begin('load', 'loading');
    const result = snapshotLocalSlotInventory(
      await this.#request({ action: BACKUP_LIST, source: this.#source })
    );
    if (operation !== this.#generation) return;
    this.#busy = undefined;
    if (result?.code === 'listed') {
      this.#slots = result.slots;
      this.#labels = Object.freeze(
        result.slots.map(slot => localSlotDisplayLabel(slot, result.slots))
      );
      this.#status = result.slots.length ? 'pick' : 'empty';
    } else {
      this.#source = undefined;
      if (!result || result.code === 'result-invalid') this.#status = 'workerUnavailable';
      else if (result.code === 'invalid-sender') this.#status = 'launchRejected';
      else if (result.code === 'invalid-message') this.#status = 'sourceRequired';
      else this.#status = 'inventoryUnavailable';
    }
    this.#paint();
  }

  invalidateSource() {
    this.#reset();
    this.#source = undefined;
    this.#slots = this.#labels = [];
    this.#selected = -1;
    this.#status = 'sourceRequired';
    this.#paint();
  }

  select(event: Gesture, index: number) {
    if (!event.isTrusted || !this.#source || this.#busy === 'write') return;
    this.#reset();
    this.#selected = Number.isSafeInteger(index) && this.#slots[index] ? index : -1;
    this.#status = this.#selected < 0 ? 'pick' : 'inspect';
    this.#paint();
  }

  #selection() {
    const slot = this.#slots[this.#selected];
    if (!this.#source || !slot) return;
    return {
      source: this.#source,
      target: Object.freeze({ slotId: slot.slotId, expectedRevision: slot.revision }),
    };
  }

  async inspect(event: Gesture) {
    const selection = this.#selection();
    if (!event.isTrusted || !selection || this.#busy) return;
    this.#reset();
    const generation = this.#begin('inspect', 'inspecting');
    const raw = await this.#request({ action: BACKUP_INSPECT, ...selection });
    if (generation !== this.#generation) return;
    this.#busy = undefined;
    if (raw === BACKUP_REOPEN_REQUIRED) {
      this.#status = 'absentReopen';
      return this.#paint();
    }
    const code = snapshotScopeBindingResult(raw, INSPECT_SCOPE_BINDING)?.code;
    if (code === 'present' || code === 'absent') {
      this.#inspection = code;
      this.#status = code;
    } else this.#status = code === 'slot-changed' ? 'slotChanged' : 'readUnavailable';
    this.#paint();
  }

  acknowledge(event: Gesture, checked: boolean) {
    if (
      !event.isTrusted ||
      this.#inspection !== 'absent' ||
      (this.#busy && this.#busy !== 'observe')
    )
      return this.#paint();
    ++this.#generation;
    this.#dropCapsule();
    this.#busy = undefined;
    this.#acknowledged = checked;
    this.#status = 'absent';
    this.#paint();
  }

  async observe(event: Gesture) {
    const selection = this.#selection();
    if (
      !event.isTrusted ||
      !selection ||
      this.#busy ||
      this.#capsule ||
      this.#inspection !== 'absent' ||
      !this.#acknowledged
    )
      return;
    const generation = this.#begin('observe', 'observing');
    const raw = await this.#request({
      action: BACKUP_OBSERVE,
      ...selection,
      acknowledgement: SCOPE_BINDING_ACK,
    });
    if (generation !== this.#generation) return;
    this.#busy = undefined;
    if (raw === BACKUP_REOPEN_REQUIRED) {
      this.#reset();
      this.#status = 'reopenRequired';
      return this.#paint();
    }
    const capsule = snapshotBackupPrepared(raw)?.capsule;
    if (
      !capsule ||
      capsule.page.tabId !== this.pageTabId ||
      !capsuleMatches(capsule, selection.source, selection.target) ||
      !capsuleCurrent(capsule, this.now())
    ) {
      this.#reset();
      this.#status = 'observationFailed';
    } else {
      this.#capsule = capsule;
      this.#status = 'prepared';
      this.#expiry = setTimeout(() => this.#expire(), capsule.expiresAt - this.now());
    }
    this.#paint();
  }

  #expire() {
    this.#reset();
    this.#status = 'expired';
    this.#paint();
  }

  async retain(event: Gesture) {
    if (!event.isTrusted || this.#busy || !this.#acknowledged || !this.#capsule) return;
    // Take it synchronously, before any await. The worker reply is never a retry token.
    const capsule = this.#dropCapsule()!;
    if (!capsuleCurrent(capsule, this.now())) return this.#expire();
    this.#reset();
    const generation = this.#begin('write', 'retaining');
    const raw = await this.#request({ action: BACKUP_RETAIN, capsule });
    if (generation !== this.#generation) return;
    this.#busy = undefined;
    const code = snapshotScopeBindingResult(raw, RETAIN_SCOPE_BINDING)?.code;
    switch (code) {
      case 'retained':
      case 'unchanged':
      case 'conflict':
      case 'full':
        this.#status = code;
        break;
      default:
        this.#status = writeIssue(code);
    }
    this.#paint();
  }

  async forget(event: Gesture) {
    const selection = this.#selection();
    if (!event.isTrusted || !selection || this.#busy || this.#inspection !== 'present') return;
    this.#reset();
    const generation = this.#begin('write', 'forgetting');
    const raw = await this.#request({ action: BACKUP_FORGET, ...selection });
    if (generation !== this.#generation) return;
    this.#busy = undefined;
    const code = snapshotScopeBindingResult(raw, FORGET_SCOPE_BINDING)?.code;
    this.#status = code === 'forgotten' || code === 'absent' ? 'forgotten' : writeIssue(code);
    this.#paint();
  }
}

function writeIssue(code: string | undefined): Status {
  if (!code || code === 'outcome-unknown' || code === 'result-invalid') return 'writeUnknown';
  return code === 'slot-changed' ? 'slotChanged' : 'writeStopped';
}
