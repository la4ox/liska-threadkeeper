import { collectorFields } from '../lib/account-slot-read-contract';
import {
  snapshotManualIntent,
  type ArtifactKind,
  type ManualArmEcho,
  type ManualContentMessage,
  type ManualGrant,
  type ManualGuardRequest,
  type ManualIntent,
  type ManualTakeReply,
  type PrepareReply,
} from '../lib/claude-manual-private';
import { bytesToBase64 } from '../lib/image-utils';
import type { ArchiveCompanionArtifact } from '../lib/types';
import { shouldStageJsonArchiveArtifact } from './capture/json-archive-companion';
import type { ManualArtifactBytes } from './claude-manual-capture';
import { stageClaudeManualArtifact } from './claude-manual-stage';
import { CLAUDE_ORIGIN, CLAUDE_UUID_PATTERN } from './extractors/claude-detail-route';

const CAPTURE_PREFIX = 'capture-claude-';
const SCOPE_KEY = /^claude-list-scope\/1:[a-f0-9]{64}$/u;
const PREPARED_LEASE_MS = 120_000;
// No eviction: eviction would turn an old prepare into a new provider read.
const MAX_DOCUMENT_ATTEMPTS = 64;
type Prepare = Extract<ManualContentMessage, { action: 'claudeManualPrepare' }>;
type Take = Extract<ManualContentMessage, { action: 'claudeManualTake' }>;
type Arm = Extract<ManualContentMessage, { action: 'claudeManualArm' }>;
type Reply =
  | PrepareReply
  | ManualTakeReply
  | { released: boolean }
  | { armed: boolean }
  | { disarmed: boolean };

function exactWorker(
  sender: chrome.runtime.MessageSender,
  runtime: typeof chrome.runtime
): boolean {
  if (
    sender.id !== runtime.id ||
    sender.tab !== undefined ||
    sender.frameId !== undefined ||
    sender.documentId !== undefined ||
    sender.documentLifecycle !== undefined ||
    sender.nativeApplication !== undefined
  )
    return false;
  const background = runtime.getManifest().background;
  // A Chromium version that omits the worker's script URL cannot authorize this mode.
  return (
    background !== undefined &&
    'service_worker' in background &&
    typeof background.service_worker === 'string' &&
    sender.url === runtime.getURL(background.service_worker) &&
    sender.origin === `chrome-extension://${runtime.id}`
  );
}

function readPrepare(raw: unknown): Prepare | undefined {
  const data = collectorFields(raw, ['action', 'intent', 'scopeKey', 'generation']);
  if (
    data?.action !== 'claudeManualPrepare' ||
    typeof data.scopeKey !== 'string' ||
    !SCOPE_KEY.test(data.scopeKey) ||
    typeof data.generation !== 'string' ||
    !CLAUDE_UUID_PATTERN.test(data.generation)
  )
    return;
  return {
    action: 'claudeManualPrepare',
    scopeKey: data.scopeKey,
    generation: data.generation,
    intent: snapshotManualIntent(data.intent),
  };
}

function validKind(value: unknown): value is ArtifactKind {
  return value === 'raw' || value === 'manifest' || value === 'canonical';
}

function validCaptureId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith(CAPTURE_PREFIX) &&
    CLAUDE_UUID_PATTERN.test(value.slice(CAPTURE_PREFIX.length))
  );
}

function readArmCommand(
  raw: unknown
): Arm | Extract<ManualContentMessage, { action: 'claudeManualDisarm' }> | undefined {
  const arm = collectorFields(raw, ['action', 'generation', 'conversationId']);
  if (
    arm?.action === 'claudeManualArm' &&
    typeof arm.generation === 'string' &&
    CLAUDE_UUID_PATTERN.test(arm.generation) &&
    typeof arm.conversationId === 'string' &&
    CLAUDE_UUID_PATTERN.test(arm.conversationId)
  )
    return {
      action: 'claudeManualArm',
      generation: arm.generation,
      conversationId: arm.conversationId,
    };
  const disarm = collectorFields(raw, ['action', 'generation']);
  if (
    disarm?.action === 'claudeManualDisarm' &&
    typeof disarm.generation === 'string' &&
    CLAUDE_UUID_PATTERN.test(disarm.generation)
  )
    return {
      action: 'claudeManualDisarm',
      generation: disarm.generation,
    };
}

function readMessage(raw: unknown): ManualContentMessage | undefined {
  const prepare = readPrepare(raw);
  if (prepare) return prepare;
  const arm = readArmCommand(raw);
  if (arm) return arm;
  const data =
    collectorFields(raw, ['action', 'captureId', 'kind']) ??
    collectorFields(raw, ['action', 'captureId']);
  if (!data || !validCaptureId(data.captureId)) return;
  const { action, captureId, kind } = data;
  if (action === 'claudeManualRelease' && !('kind' in data)) return { action, captureId };
  if (action === 'claudeManualTake' && validKind(kind)) return { action, captureId, kind };
}

interface Owned {
  arm: Armed;
  grant: ManualGrant;
  artifacts: ManualArtifactBytes[];
  taking: boolean;
}

interface Armed {
  generation: string;
  href: string;
  deadline: number;
  compatible: boolean;
  expiry?: ReturnType<typeof setTimeout>;
}

async function transportArtifact(
  runtime: typeof chrome.runtime,
  grant: ManualGrant,
  { descriptor, bytes }: ManualArtifactBytes,
  current: () => boolean
): Promise<ArchiveCompanionArtifact> {
  if (
    descriptor.kind !== 'manifest' &&
    shouldStageJsonArchiveArtifact(descriptor.kind, bytes.byteLength)
  ) {
    return stageClaudeManualArtifact(runtime, grant, descriptor, bytes, current);
  }
  return {
    ...descriptor,
    mediaType: 'application/json',
    transport: 'inline',
    bodyBase64: bytesToBase64(bytes),
  };
}

/** Own one exact document's private lifecycle; the browser binds incoming delivery to documentId. */
class ManualChannel {
  private armed?: Armed;
  private owned?: Owned;
  private readonly generations = new Set<string>();
  private readonly operationIds = new Set<string>();
  private readonly attemptIds = new Set<string>();
  private readonly captureIds = new Set<string>();
  private displayed = true;

  constructor(
    private readonly page: Window,
    private readonly runtime: typeof chrome.runtime
  ) {
    page.addEventListener('pagehide', () => {
      this.displayed = false;
      this.revoke();
    });
    page.addEventListener('pageshow', () => {
      this.displayed = true;
    });
    // A queued hide/show must not resurrect an existing attempt. Either event
    // invalidates continuity, even if visibilityState is already visible again.
    page.document.addEventListener('visibilitychange', () => this.revoke());
    // Same-document navigation also revokes the lease, even if the URL later returns.
    (page as Window & { navigation?: EventTarget }).navigation?.addEventListener(
      'currententrychange',
      () => {
        if (this.armed && this.armed.href !== page.location.href) this.revoke();
      }
    );
  }

  async handle(message: ManualContentMessage): Promise<Reply> {
    if (message.action === 'claudeManualArm') return { armed: await this.arm(message) };
    if (message.action === 'claudeManualDisarm') {
      if (message.generation !== this.armed?.generation) return { disarmed: false };
      this.revoke();
      return { disarmed: true };
    }
    if (message.action === 'claudeManualPrepare') return this.prepare(message);
    if (message.action === 'claudeManualTake') return this.take(message);
    const owned = this.owned;
    if (owned?.grant.captureId !== message.captureId) return { released: false };
    this.revoke();
    return { released: true };
  }

  private revoke(): void {
    if (this.armed) clearTimeout(this.armed.expiry);
    this.armed = undefined;
    if (this.owned) this.owned.artifacts = [];
    this.owned = undefined;
  }

  private current(owned: Owned): boolean {
    return owned === this.owned && this.currentArm(owned.arm);
  }

  private currentArm(armed: Armed): boolean {
    if (armed !== this.armed) return false;
    if (
      this.visible() &&
      this.page.location.href === armed.href &&
      performance.now() < armed.deadline
    )
      return true;
    this.revoke();
    return false;
  }

  private async arm({ generation, conversationId }: Arm): Promise<boolean> {
    if (this.armed && this.currentArm(this.armed)) return false;
    const href = `${CLAUDE_ORIGIN}/chat/${conversationId}`;
    if (
      this.page.location.href !== href ||
      this.generations.size >= MAX_DOCUMENT_ATTEMPTS ||
      this.generations.has(generation)
    )
      return false;
    this.generations.add(generation);
    if (!this.visible()) return false;
    const armed: Armed = {
      generation,
      href,
      deadline: performance.now() + PREPARED_LEASE_MS,
      compatible: false,
    };
    armed.expiry = setTimeout(() => {
      if (armed === this.armed) this.revoke();
    }, PREPARED_LEASE_MS);
    this.armed = armed;
    const compatible = await this.echoArm(generation);
    if (!this.currentArm(armed)) return false;
    if (!compatible) {
      this.revoke();
      return false;
    }
    armed.compatible = true;
    return true;
  }

  private async echoArm(generation: string): Promise<boolean> {
    try {
      const request: ManualArmEcho = { action: 'claudeManualArmEcho', generation };
      return (
        collectorFields(await this.runtime.sendMessage(request), ['compatible'])?.compatible ===
        true
      );
    } catch {
      return false;
    }
  }

  private visible(): boolean {
    // The browser action popup may own focus while the tab remains visible.
    // Active tab and focused window are revalidated in the worker handshake.
    return this.displayed && this.page.document.visibilityState === 'visible';
  }

  private begin(intent: ManualIntent, generation: string): Owned | undefined {
    const arm = this.armed;
    if (
      !arm ||
      !this.currentArm(arm) ||
      !arm.compatible ||
      generation !== arm.generation ||
      arm.href !== `${CLAUDE_ORIGIN}/chat/${intent.conversationId}` ||
      this.owned ||
      this.captureIds.size >= MAX_DOCUMENT_ATTEMPTS ||
      this.captureIds.has(intent.captureId) ||
      this.operationIds.has(intent.operationId) ||
      this.attemptIds.has(intent.attemptId)
    )
      return;
    this.captureIds.add(intent.captureId);
    this.operationIds.add(intent.operationId);
    this.attemptIds.add(intent.attemptId);
    const owned: Owned = {
      arm,
      grant: {
        operationId: intent.operationId,
        attemptId: intent.attemptId,
        captureId: intent.captureId,
        generation,
      },
      artifacts: [],
      taking: false,
    };
    this.owned = owned;
    return owned;
  }

  private async prepare({ intent, scopeKey, generation }: Prepare): Promise<PrepareReply> {
    const owned = this.begin(intent, generation);
    if (!owned || !this.current(owned)) return { status: 'unavailable' };
    // Do not pull the structured Claude API/normalizer into the ordinary content entry.
    const capture = await import('./claude-manual-capture').catch(() => undefined);
    if (!this.current(owned)) return { status: 'unavailable' };
    if (!capture) {
      this.revoke();
      return { status: 'unavailable' };
    }
    const allowed = await this.beforeDetail(owned);
    if (!this.current(owned)) return { status: 'unavailable' };
    if (!allowed) {
      this.revoke();
      return { status: 'unavailable' };
    }
    const captured = await capture.prepareClaudeManualCapture(intent, scopeKey, () =>
      this.current(owned)
    );
    if (!this.current(owned)) return { status: 'unavailable' };
    if (captured.status !== 'prepared') {
      this.revoke();
      return captured;
    }
    owned.artifacts = captured.artifacts;
    return captured.prepared;
  }

  private async beforeDetail(owned: Owned): Promise<boolean> {
    try {
      const request: ManualGuardRequest = {
        action: 'claudeManualBeforeDetail',
        grant: owned.grant,
      };
      return (
        collectorFields(await this.runtime.sendMessage(request), ['allowed'])?.allowed === true
      );
    } catch {
      return false;
    }
  }

  private async take({ captureId, kind }: Take): Promise<ManualTakeReply> {
    const owned = this.owned;
    if (
      !owned ||
      captureId !== owned.grant.captureId ||
      !this.current(owned) ||
      owned.taking ||
      owned.artifacts[0]?.descriptor.kind !== kind
    )
      return { artifact: null };
    const pending = owned.artifacts.shift()!;
    owned.taking = true;
    try {
      const artifact = await transportArtifact(this.runtime, owned.grant, pending, () =>
        this.current(owned)
      );
      if (!this.current(owned)) return { artifact: null };
      return { artifact };
    } catch {
      // Do not allow later artifacts to overtake a failed take.
      owned.artifacts = [];
      return { artifact: null };
    } finally {
      owned.taking = false;
    }
  }
}

let installed = false;

export function installClaudeManualChannel(
  page: Window = window,
  runtime: typeof chrome.runtime = chrome.runtime
): void {
  if (installed || page.location.origin !== CLAUDE_ORIGIN || page !== page.top) return;
  const channel = new ManualChannel(page, runtime);
  runtime.onMessage.addListener((raw: unknown, sender, reply) => {
    try {
      if (!exactWorker(sender, runtime)) return false;
      const message = readMessage(raw);
      if (!message) return false;
      // Document teardown may also close the reply port; never log a private handoff.
      void channel
        .handle(message)
        .then(reply, () => reply({ status: 'unavailable' }))
        .catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  });
  installed = true;
}
