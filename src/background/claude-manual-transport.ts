import { collectorFields } from '../lib/account-slot-read-contract';
import {
  ARCHIVE_STAGE_CHUNK_BYTES,
  ARCHIVE_STAGE_MAX_BYTES,
  decodeCanonicalArchiveStageChunk,
  isSafeArchiveStageId,
  type ArchiveStageDescriptor,
} from '../lib/archive-stage-contract';
import { CHATGPT_INLINE_CAPTURE_MAX_BYTES } from '../lib/chatgpt-capture-contract';
import { MAX_CONTENT_SIZE } from '../shared/content-limits';
import type { CollectorSource } from '../lib/claude-account-collector-contract';
import type { Descriptor, ManualGrant } from '../lib/claude-manual-private';
import {
  abortArchiveStage,
  appendArchiveStage,
  beginArchiveStage,
  sealArchiveStage,
} from './archive-stage-handlers';

interface StagePort {
  begin: typeof beginArchiveStage;
  append: typeof appendArchiveStage;
  seal: typeof sealArchiveStage;
  abort: typeof abortArchiveStage;
}
const platformStages: StagePort = {
  begin: (d, allocated) => beginArchiveStage(d, allocated),
  append: (id, offset, chunk) => appendArchiveStage(id, offset, chunk),
  seal: (id, d) => sealArchiveStage(id, d),
  abort: id => abortArchiveStage(id),
};
const denied = { success: false } as const,
  ok = { success: true } as const;
const fields = ['operationId', 'attemptId', 'captureId', 'generation'] as const;
function exactGrant(raw: unknown, grant: ManualGrant) {
  const v = collectorFields(raw, fields);
  return !!v && fields.every(f => v[f] === grant[f]);
}
function sameSender(sender: chrome.runtime.MessageSender, source: CollectorSource, doc: string) {
  return (
    !!chrome.runtime.id &&
    sender.id === chrome.runtime.id &&
    sender.origin === 'https://claude.ai' &&
    sender.url === source.url &&
    sender.frameId === 0 &&
    sender.documentId === doc &&
    sender.documentLifecycle === 'active' &&
    sender.tab?.id === source.tabId &&
    sender.tab.windowId === source.windowId &&
    sender.tab.url === source.url &&
    sender.tab.active !== false &&
    (!sender.tab.pendingUrl || sender.tab.pendingUrl === source.url)
  );
}
function exactDescriptor(raw: unknown, descriptor: Descriptor) {
  const v = collectorFields(raw, ['kind', 'relativePath', 'byteLength', 'sha256']);
  return (
    !!v &&
    v.kind === descriptor.kind &&
    v.relativePath === descriptor.relativePath &&
    v.byteLength === descriptor.byteLength &&
    v.sha256 === descriptor.sha256
  );
}
export function needsManualStage(d: Descriptor) {
  return d.kind === 'raw'
    ? d.byteLength > CHATGPT_INLINE_CAPTURE_MAX_BYTES
    : d.kind === 'canonical' && d.byteLength > MAX_CONTENT_SIZE;
}
class Ticket {
  readonly descriptor: ArchiveStageDescriptor;
  id?: string;
  private offset = 0;
  private previous?: { offset: number; bytes: string };
  sealed = false;
  private failed = false;
  constructor(
    readonly source: Descriptor,
    private readonly port: StagePort,
    private readonly allocated: (id: string) => void
  ) {
    if (
      !needsManualStage(source) ||
      source.byteLength > ARCHIVE_STAGE_MAX_BYTES ||
      source.kind === 'manifest'
    )
      throw Error('invalid-stage');
    this.descriptor = { ...source, kind: source.kind, mediaType: 'application/json' };
  }
  private async start(check: () => Promise<void>) {
    if (this.id) return { success: true, stageId: this.id };
    await check();
    let allocated: string | undefined;
    const id = await this.port.begin(this.descriptor, value => {
      if (!isSafeArchiveStageId(value) || allocated) throw Error('invalid-allocation');
      allocated = value;
      this.allocated(value);
    });
    if (!isSafeArchiveStageId(id) || allocated !== id) {
      this.failed = true;
      return denied;
    }
    this.id = id;
    return { success: true, stageId: id };
  }
  private async chunk(v: Record<string, unknown>, check: () => Promise<void>) {
    if (
      !this.id ||
      v.stageId !== this.id ||
      v.kind !== this.source.kind ||
      this.sealed ||
      typeof v.chunkBase64 !== 'string'
    )
      return denied;
    if (this.repeated(v)) return ok;
    if (
      v.offset !== this.offset ||
      Object.is(v.offset, -0) ||
      v.chunkBase64.length > 4 * Math.ceil(ARCHIVE_STAGE_CHUNK_BYTES / 3)
    )
      return denied;
    const length = Math.min(ARCHIVE_STAGE_CHUNK_BYTES, this.source.byteLength - this.offset);
    if (length <= 0 || decodeCanonicalArchiveStageChunk(v.chunkBase64)?.length !== length)
      return denied;
    await check();
    if (!(await this.port.append(this.id, this.offset, v.chunkBase64))) {
      this.failed = true;
      return denied;
    }
    this.previous = { offset: this.offset, bytes: v.chunkBase64 };
    this.offset += length;
    return ok;
  }
  private repeated(v: Record<string, unknown>) {
    return (
      !!this.previous &&
      v.offset === this.previous.offset &&
      v.chunkBase64 === this.previous.bytes &&
      !Object.is(v.offset, -0)
    );
  }
  async handle(raw: unknown, check: () => Promise<void>) {
    if (this.failed) return denied;
    const base = ['action', 'grant', 'step'];
    const begin = collectorFields(raw, [...base, 'descriptor']);
    if (begin?.step === 'begin' && exactDescriptor(begin.descriptor, this.source))
      return this.start(check);
    const append = collectorFields(raw, [...base, 'kind', 'stageId', 'offset', 'chunkBase64']);
    if (append?.step === 'append') return this.chunk(append, check);
    const seal = collectorFields(raw, [...base, 'descriptor', 'stageId']);
    if (
      seal?.step !== 'seal' ||
      !this.id ||
      seal.stageId !== this.id ||
      this.offset !== this.source.byteLength ||
      !exactDescriptor(seal.descriptor, this.source)
    )
      return denied;
    if (this.sealed) return ok;
    await check();
    this.sealed = await this.port.seal(this.id, this.descriptor);
    this.failed = !this.sealed;
    return this.sealed ? ok : denied;
  }
  matches(raw: unknown) {
    const a = collectorFields(raw, [
      'transport',
      'stageId',
      'mediaType',
      'kind',
      'relativePath',
      'byteLength',
      'sha256',
    ]);
    return (
      this.sealed &&
      !this.failed &&
      !!a &&
      a.transport === 'staged' &&
      a.stageId === this.id &&
      a.mediaType === 'application/json' &&
      (['kind', 'relativePath', 'byteLength', 'sha256'] as const).every(
        k => a[k] === this.source[k]
      )
    );
  }
}
/** In-memory, one live run in this worker. Restart cannot renew any stage, guard or generation. */
class RunLease {
  private guard: 'unused' | 'checking' | 'granted' | 'expired' = 'unused';
  private detailAccepted = false;
  private ticket?: Ticket;
  private task?: Promise<unknown>;
  private retired = false;
  private readonly stages = new Set<string>();
  constructor(
    readonly grant: ManualGrant,
    readonly source: CollectorSource,
    readonly documentId: string,
    private readonly verify: () => Promise<void>,
    private readonly signal: AbortSignal,
    private readonly port: StagePort
  ) {}
  private live() {
    return !this.retired && !this.signal.aborted;
  }
  accepts(sender: chrome.runtime.MessageSender, grant: unknown) {
    return (
      this.live() &&
      exactGrant(grant, this.grant) &&
      sameSender(sender, this.source, this.documentId)
    );
  }
  async allowDetail() {
    if (this.guard !== 'unused' || !this.live()) return { allowed: false };
    this.guard = 'checking';
    try {
      await this.verify();
    } catch {
      this.guard = 'expired';
      return { allowed: false };
    }
    if (!this.live() || this.guard !== 'checking') return { allowed: false };
    this.guard = 'granted';
    return { allowed: true };
  }
  endDetail() {
    this.detailAccepted = this.guard === 'granted';
    this.guard = 'expired';
    return this.detailAccepted;
  }
  take(d: Descriptor) {
    if (!this.detailAccepted || this.ticket || this.task || !this.live())
      throw Error('stage-unavailable');
    if (needsManualStage(d)) this.ticket = new Ticket(d, this.port, id => this.stages.add(id));
  }
  endTake(d: Descriptor, raw: unknown) {
    const ticket = this.ticket;
    this.ticket = undefined;
    if (!this.live() || this.task) return false;
    if (needsManualStage(d)) return ticket?.matches(raw) === true;
    return !ticket && Object.getOwnPropertyDescriptor(raw ?? {}, 'transport')?.value === 'inline';
  }
  async message(raw: unknown) {
    const ticket = this.ticket;
    if (!ticket || this.task || !this.live()) return denied;
    const work = Promise.resolve().then(async () => {
      const result = await ticket.handle(raw, async () => {
        if (!this.live() || this.ticket !== ticket) throw Error('stage-expired');
        await this.verify();
        if (!this.live() || this.ticket !== ticket) throw Error('stage-expired');
      });
      return this.live() && this.ticket === ticket ? result : denied;
    });
    this.task = work;
    try {
      return await work;
    } catch {
      this.ticket = undefined;
      return denied;
    } finally {
      this.task = undefined;
    }
  }
  async close() {
    this.retired = true;
    this.ticket = undefined;
    if (this.task) await Promise.allSettled([this.task]);
    // Only IDs allocated for this grant; ordinary exports do not register here.
    await Promise.allSettled([...this.stages].map(id => this.port.abort(id)));
  }
}
export class ManualAuthority {
  private run?: RunLease;
  private readonly offers = new Map<
    string,
    (sender: chrome.runtime.MessageSender) => Promise<boolean>
  >();
  constructor(private readonly port: StagePort = platformStages) {}
  arm(
    generation: string,
    source: CollectorSource,
    doc: string,
    verify: () => Promise<void>,
    signal: AbortSignal
  ) {
    if (this.offers.has(generation) || this.offers.size >= 2) throw Error('arm-busy');
    let used = false,
      ready = false;
    const echo = async (sender: chrome.runtime.MessageSender) => {
      if (used || signal.aborted || !sameSender(sender, source, doc)) return false;
      used = true;
      await verify();
      ready = !signal.aborted && this.offers.get(generation) === echo;
      return ready;
    };
    this.offers.set(generation, echo);
    return () => {
      this.offers.delete(generation);
      return ready && !signal.aborted;
    };
  }
  async echo(raw: unknown, sender: chrome.runtime.MessageSender) {
    const v = collectorFields(raw, ['action', 'generation']);
    const fn = typeof v?.generation === 'string' ? this.offers.get(v.generation) : undefined;
    return { compatible: fn ? await fn(sender) : false };
  }
  open(
    grant: ManualGrant,
    source: CollectorSource,
    documentId: string,
    verify: () => Promise<void>,
    signal: AbortSignal
  ) {
    if (this.run) throw Error('manual-lease-busy');
    return (this.run = new RunLease(grant, source, documentId, verify, signal, this.port));
  }
  async close(run: RunLease) {
    if (this.run !== run) return;
    try {
      await run.close();
    } finally {
      if (this.run === run) this.run = undefined;
    }
  }
  handle(detail: boolean, raw: unknown, sender: chrome.runtime.MessageSender) {
    const grant = Object.getOwnPropertyDescriptor(raw ?? {}, 'grant')?.value;
    const run = this.run;
    if (!run?.accepts(sender, grant)) return Promise.resolve(detail ? { allowed: false } : denied);
    if (detail)
      return collectorFields(raw, ['action', 'grant'])
        ? run.allowDetail()
        : Promise.resolve({ allowed: false });
    return run.message(raw);
  }
}
export const workerManualAuthority = new ManualAuthority();
export type ManualLease = ReturnType<ManualAuthority['open']>;
/** Dedicated reverse RPC. Do not pass these messages through generic export-generation stripping. */
export function routeManualTransport(
  raw: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: (v: unknown) => void,
  authority = workerManualAuthority
) {
  const action = entry?.value;
  if (
    action !== 'claudeManualBeforeDetail' &&
    action !== 'claudeManualStage' &&
    action !== 'claudeManualArmEcho'
  )
    return;
  const detail = action === 'claudeManualBeforeDetail';
  const echo = action === 'claudeManualArmEcho';
  const work = echo ? authority.echo(raw, sender) : authority.handle(detail, raw, sender);
  void work
    .catch(() => (echo ? { compatible: false } : detail ? { allowed: false } : denied))
    .then(send)
    .catch(() => undefined);
  return true;
}
