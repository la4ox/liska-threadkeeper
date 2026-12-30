/**
 * ChatGPT Extractor
 *
 * Extracts conversations from ChatGPT (chatgpt.com).
 *
 * Deep Research reports are NOT extractable: ChatGPT renders them inside a
 * cross-origin sandboxed iframe, which a content script on chatgpt.com cannot
 * read (issue #283). They are detected and reported rather than silently
 * dropped — see {@link ChatGPTExtractor.buildConversationResult}.
 *
 */

import { BaseExtractor, type ScrollConfig } from './base';
import { sanitizeHtml } from '../../lib/sanitize';
import { generateHash } from '../../lib/hash';
import type { HarvestEntry } from '../../lib/scroll-manager';
import type {
  AIPlatform,
  ArchiveCompanionBundle,
  ConversationMessage,
  ExtractionResult,
  StructuredArchivePresentationContext,
  StructuredPresentationContext,
  SyncSettings,
} from '../../lib/types';
import { getArchiveBranchCatalog, type ArchiveBranchCatalog } from '../../archive';
import { isChatGptConversationId } from '../../lib/chatgpt-capture-contract';
import { isChatGptGraphIssue, type ChatGptGraphIssue } from '../../lib/chatgpt-graph-issue';
import { isChatGptDotsRoute } from '../../lib/chatgpt-route-surface';
import {
  ChatGptCurrentBranchError,
  captureChatGptArchive,
  captureChatGptCurrentBranch,
  retainChatGptStructuredPresentation,
  manifestAllowsChatGptStructuredCapture,
  type ChatGptArchiveCapture,
} from '../capture/chatgpt-current-branch';
import { requestChatGptOpaqueProbe } from '../capture/chatgpt-opaque-probe-request';
import {
  captureChatGptArchiveViaOpaqueReplay,
  captureChatGptCurrentBranchViaOpaqueReplay,
} from '../capture/chatgpt-opaque-replay-request';
import { projectArchiveBranch, type ArchiveProjectionResult } from '../archive-projection';
import { buildArchiveBranchPickerOptions } from '../archive-branch-options';
import { type ArchiveBranchPickerOption, type ArchiveBranchPickerSelection } from '../ui';
import { abortStagedArchiveArtifact } from '../archive-stage';
import {
  retainStructuredArchivePresentation,
  retainStructuredPresentation,
} from '../structured-presentation';

import { SELECTORS, LEGACY_SELECTORS } from './selectors/chatgpt';

const CHATGPT_TOP_SETTLE_MS = 2000;
const USER_MESSAGE_ANY_LAYOUT = [...SELECTORS.userMessage, ...LEGACY_SELECTORS.userMessage];
const SCROLL_CONTAINER_ANY_LAYOUT = [
  ...SELECTORS.scrollContainer,
  ...LEGACY_SELECTORS.scrollContainer,
];

interface MountedChatGptTurn {
  readonly layout: 'pair' | 'legacy';
  readonly element: HTMLElement;
}

/**
 * Selectors identifying a Deep Research report frame (issue #283).
 *
 * Deliberately NOT part of `SELECTORS` in `selectors/chatgpt.ts`: every entry
 * of a platform's shared selector group must match at least once for the live
 * E2E baseline to be writable, and requiring the ChatGPT test conversation to
 * contain a Deep Research report would block every baseline update (the #402
 * trap). These are detection-only and match nothing in an ordinary thread.
 *
 * The `title` is an internal string OpenAI can rename at any time, so the
 * sandbox host is tried as well.
 *
 * BOTH host spellings are listed, and that is not redundancy. Issue #283
 * recorded `connector_openai_deep_research…` with UNDERSCORES in 2026-07; a
 * live conversation on 2026-08-09 served `connector-openai-deep-research…`
 * with HYPHENS. The separator is evidently not stable, and an `*=` attribute
 * match is a plain substring test, so one spelling does not cover the other.
 */
const DEEP_RESEARCH_FRAME_SELECTORS = [
  'iframe[title="internal://deep-research"]',
  'iframe[src*="deep-research"][src*="oaiusercontent.com"]',
  'iframe[src*="deep_research"][src*="oaiusercontent.com"]',
] as const;

async function discardUncommittedArchiveStages(companion: ArchiveCompanionBundle): Promise<void> {
  await Promise.all(
    companion.artifacts
      .filter(artifact => artifact.transport === 'staged')
      .map(artifact => abortStagedArchiveArtifact(artifact.stageId))
  );
}

/** Stable compatibility warning for a failed complete-graph capture fallback. */
export const CHATGPT_RENDERED_BRANCH_FALLBACK_WARNING = 'ChatGPT complete graph capture failed';

// Report the terminal acquisition failure, not the passive timeout that may
// have preceded a successful second path. Never parse a warning or exception.
function graphIssue(
  error: unknown,
  fallback: ChatGptGraphIssue = 'capture-failed'
): ChatGptGraphIssue {
  if (!(error instanceof ChatGptCurrentBranchError)) return fallback;
  const { code, detailCode } = error;
  if (
    code === 'capture-failed' &&
    isChatGptGraphIssue(detailCode) &&
    detailCode.startsWith('opaque-replay-')
  )
    return detailCode;
  return isChatGptGraphIssue(code) ? code : fallback;
}

function structuredFallbackWarning(error: unknown): string {
  const code = error instanceof ChatGptCurrentBranchError ? error.code : 'capture-failed';
  const detail =
    error instanceof ChatGptCurrentBranchError && error.detailCode ? `:${error.detailCode}` : '';
  const artifacts =
    error instanceof ChatGptCurrentBranchError ? error.archiveCompanion?.artifacts : undefined;
  const hasCanonical = artifacts?.some(artifact => artifact.kind === 'canonical') === true;
  const archiveStatus = hasCanonical
    ? 'raw/manifest/canonical companions were preserved for local saving.'
    : artifacts
      ? 'raw capture and manifest were preserved for local saving; canonical archive was not created.'
      : 'raw/canonical archive was not saved.';
  return `${CHATGPT_RENDERED_BRANCH_FALLBACK_WARNING} (${code}${detail}); partial rendered current branch exported; ${archiveStatus}`;
}

function selectedBranchFailure(error: unknown, fallbackCode: ChatGptGraphIssue): ExtractionResult {
  const code = error instanceof ChatGptCurrentBranchError ? error.code : fallbackCode;
  const detail =
    error instanceof ChatGptCurrentBranchError && error.detailCode ? `:${error.detailCode}` : '';
  const archiveCompanion =
    error instanceof ChatGptCurrentBranchError ? error.archiveCompanion : undefined;
  return {
    success: false,
    chatGptGraphIssue: graphIssue(error, fallbackCode),
    error: `ChatGPT complete graph is unavailable for branch selection (${code}${detail}).`,
    ...(archiveCompanion ? { archiveCompanion } : {}),
  };
}

function opaqueReplayFailure(error: unknown): ExtractionResult {
  const code = error instanceof ChatGptCurrentBranchError ? error.code : 'capture-failed';
  const detail =
    error instanceof ChatGptCurrentBranchError && error.detailCode ? `:${error.detailCode}` : '';
  const archiveCompanion =
    error instanceof ChatGptCurrentBranchError ? error.archiveCompanion : undefined;
  console.warn(`[G2O] ChatGPT strict replay stopped before output: ${code}${detail}`);
  return {
    success: false,
    chatGptGraphIssue: graphIssue(error),
    error: `ChatGPT experimental A-strict replay failed (${code}${detail}); no fallback export was created.`,
    ...(archiveCompanion ? { archiveCompanion } : {}),
  };
}

function isPassiveRequestTimeout(error: unknown): boolean {
  return (
    error instanceof ChatGptCurrentBranchError && error.code === 'conversation-request-timeout'
  );
}

export interface ChatGPTExtractorDependencies {
  captureCurrentBranch?: (
    conversationId: string,
    includeToolContent: boolean
  ) => Promise<StructuredArchiveProjectionResult>;
  captureArchive?: (conversationId: string) => Promise<ChatGptArchiveCapture>;
  selectBranch?: (options: ArchiveBranchPickerOption[]) => Promise<ArchiveBranchPickerSelection>;
  manifestAllowsStructuredCapture?: () => boolean;
  requestOpaqueProbe?: (conversationId: string) => ReturnType<typeof requestChatGptOpaqueProbe>;
  captureReplayCurrentBranch?: (
    conversationId: string,
    includeToolContent: boolean
  ) => Promise<StructuredArchiveProjectionResult>;
  captureReplayArchive?: (conversationId: string) => Promise<ChatGptArchiveCapture>;
}

export type ChatGptBranchExportMode = 'current' | 'selected';

type ProjectionSelection =
  | { kind: 'projection'; projection: StructuredArchiveProjectionResult }
  | { kind: 'cancelled' }
  | { kind: 'selection-failed'; archiveCompanion: ArchiveCompanionBundle }
  | {
      kind: 'all-branches';
      capture: ChatGptArchiveCapture;
      catalog: ArchiveBranchCatalog;
      structuredArchivePresentationContext: StructuredArchivePresentationContext;
    };

type StructuredArchiveProjectionResult = ArchiveProjectionResult & {
  structuredPresentationContext?: StructuredPresentationContext;
};

type ChatGptStructuredRoute =
  | { kind: 'valid'; conversationId: string }
  | { kind: 'invalid-conversation-id' }
  | { kind: 'unsupported' };

/**
 * ChatGPT conversation extractor
 *
 * Implements IConversationExtractor interface
 * @see src/lib/types.ts
 */
export class ChatGPTExtractor extends BaseExtractor {
  readonly platform = 'chatgpt';
  protected override readonly titleUsesFirstUserFallback = true;

  override canExtract(): boolean {
    return (
      super.canExtract() && !isChatGptDotsRoute(window.location.hostname, window.location.pathname)
    );
  }

  /** Include projected reasoning and tool blocks from the verified archive. */
  enableToolContent = false;
  private enableChatGptOpaqueProbe = false;
  private enableChatGptOpaqueReplay = false;
  private branchExportMode: ChatGptBranchExportMode = 'current';

  private readonly captureCurrentBranch: NonNullable<
    ChatGPTExtractorDependencies['captureCurrentBranch']
  >;
  private readonly manifestAllowsStructuredCapture: NonNullable<
    ChatGPTExtractorDependencies['manifestAllowsStructuredCapture']
  >;
  private readonly captureArchive: NonNullable<ChatGPTExtractorDependencies['captureArchive']>;
  private readonly selectBranch: NonNullable<ChatGPTExtractorDependencies['selectBranch']>;
  private readonly requestOpaqueProbe: NonNullable<
    ChatGPTExtractorDependencies['requestOpaqueProbe']
  >;
  private readonly captureReplayCurrentBranch: NonNullable<
    ChatGPTExtractorDependencies['captureReplayCurrentBranch']
  >;
  private readonly captureReplayArchive: NonNullable<
    ChatGPTExtractorDependencies['captureReplayArchive']
  >;

  constructor(dependencies: ChatGPTExtractorDependencies = {}) {
    super();
    this.captureCurrentBranch = dependencies.captureCurrentBranch ?? captureChatGptCurrentBranch;
    this.captureArchive = dependencies.captureArchive ?? captureChatGptArchive;
    this.selectBranch = dependencies.selectBranch ?? (async () => null);
    this.manifestAllowsStructuredCapture =
      dependencies.manifestAllowsStructuredCapture ?? manifestAllowsChatGptStructuredCapture;
    this.requestOpaqueProbe = dependencies.requestOpaqueProbe ?? requestChatGptOpaqueProbe;
    this.captureReplayCurrentBranch =
      dependencies.captureReplayCurrentBranch ?? captureChatGptCurrentBranchViaOpaqueReplay;
    this.captureReplayArchive =
      dependencies.captureReplayArchive ?? captureChatGptArchiveViaOpaqueReplay;
  }

  /** Select a transient presentation without changing persisted extraction settings. */
  setBranchExportMode(mode: ChatGptBranchExportMode): void {
    this.branchExportMode = mode;
  }

  /**
   * Apply user settings for virtualized history and canonical tool-content projection.
   */
  applySettings(settings: SyncSettings): void {
    this.enableAutoScroll = settings.enableAutoScroll ?? false;
    this.enableToolContent = settings.enableToolContent ?? false;
    this.enableChatGptOpaqueProbe = settings.enableChatGptOpaqueProbe ?? false;
    this.enableChatGptOpaqueReplay = settings.enableChatGptOpaqueReplay ?? false;
  }

  /**
   * Use the verified full graph where the manifest permits the background
   * bridge, otherwise retain the established rendered-DOM behavior. A failed
   * graph path emits only a stable value-free terminal code: no provider
   * response, exception text, or conversation identifier reaches the console.
   */
  async extract(): Promise<ExtractionResult> {
    const route = this.structuredCaptureRoute();
    if (route.kind === 'unsupported') {
      return this.branchExportMode === 'selected'
        ? selectedBranchFailure(undefined, 'route-unavailable')
        : super.extract();
    }

    if (route.kind === 'invalid-conversation-id') {
      return this.handlePreSelectionFailure(
        new ChatGptCurrentBranchError('invalid-conversation-id'),
        'invalid-conversation-id'
      );
    }
    const { conversationId } = route;

    if (this.enableChatGptOpaqueProbe) {
      return this.runOpaqueProbe(conversationId);
    }

    if (!this.allowsStructuredCapture()) {
      return this.handlePreSelectionFailure(
        new ChatGptCurrentBranchError('permission-unavailable'),
        'permission-unavailable'
      );
    }

    try {
      return this.finalizeProjectionSelection(
        await this.captureRequestedProjection(conversationId)
      );
    } catch (error) {
      if (this.enableChatGptOpaqueReplay) return opaqueReplayFailure(error);
      return this.handlePreSelectionFailure(error, 'capture-failed');
    }
  }

  private async runOpaqueProbe(conversationId: string): Promise<ExtractionResult> {
    try {
      const result = await this.requestOpaqueProbe(conversationId);
      return {
        success: false,
        error: `ChatGPT experimental metadata-only probe: ${result.data.outcome}. No conversation was exported.`,
      };
    } catch {
      return {
        success: false,
        error:
          'ChatGPT experimental metadata-only probe did not complete. No conversation was exported.',
      };
    }
  }

  private handlePreSelectionFailure(
    error: unknown,
    fallbackCode: ChatGptGraphIssue
  ): Promise<ExtractionResult> | ExtractionResult {
    return this.branchExportMode === 'selected'
      ? selectedBranchFailure(error, fallbackCode)
      : this.extractRenderedFallback(error);
  }

  private finalizeProjectionSelection(selection: ProjectionSelection): ExtractionResult {
    if (selection.kind === 'cancelled') return { success: false, cancelled: true };
    if (selection.kind === 'all-branches') {
      return {
        success: true,
        archiveCompanion: selection.capture.archiveCompanion,
        chatGptAssetExportContext: selection.capture.assetExportContext,
        allBranches: {
          archive: selection.capture.archive,
          catalog: selection.catalog,
          structuredArchivePresentationContext: selection.structuredArchivePresentationContext,
        },
      };
    }
    if (selection.kind === 'selection-failed') {
      return {
        success: false,
        error: 'Selected ChatGPT branch could not be projected from the complete archive.',
        archiveCompanion: selection.archiveCompanion,
      };
    }
    return this.finalizeStructuredProjection(selection.projection);
  }

  private finalizeStructuredProjection(
    projection: StructuredArchiveProjectionResult
  ): ExtractionResult {
    const { data } = projection;
    const guarded =
      this.branchExportMode === 'selected'
        ? super.buildConversationResult(data.messages, data.id, data.title, data.source)
        : this.buildConversationResult(data.messages, data.id, data.title, data.source);
    if (!guarded.success) {
      return {
        ...guarded,
        ...(projection.archiveCompanion ? { archiveCompanion: projection.archiveCompanion } : {}),
      };
    }

    const warnings = [...new Set([...projection.warnings, ...(guarded.warnings ?? [])])];
    return {
      success: true,
      data: { ...data, capture: { mode: 'structured-api', completeness: 'complete' } },
      ...(projection.archiveCompanion && { archiveCompanion: projection.archiveCompanion }),
      ...(projection.chatGptAssetExportContext && {
        chatGptAssetExportContext: projection.chatGptAssetExportContext,
      }),
      ...((projection.structuredPresentationContext ??
        projection.chatGptStructuredPresentationContext) && {
        structuredPresentationContext:
          projection.structuredPresentationContext ??
          projection.chatGptStructuredPresentationContext,
      }),
      ...(projection.chatGptStructuredPresentationContext && {
        chatGptStructuredPresentationContext: projection.chatGptStructuredPresentationContext,
      }),
      ...(warnings.length > 0 ? { warnings } : {}),
    };
  }

  private async captureRequestedProjection(conversationId: string): Promise<ProjectionSelection> {
    if (this.branchExportMode === 'current') {
      if (this.enableChatGptOpaqueReplay) {
        return {
          kind: 'projection',
          projection: await this.captureReplayCurrentBranch(conversationId, this.enableToolContent),
        };
      }
      try {
        return {
          kind: 'projection',
          projection: await this.captureCurrentBranch(conversationId, this.enableToolContent),
        };
      } catch (error) {
        if (!isPassiveRequestTimeout(error)) throw error;
        return {
          kind: 'projection',
          projection: await this.captureReplayCurrentBranch(conversationId, this.enableToolContent),
        };
      }
    }
    return this.captureSelectedBranch(conversationId);
  }

  // eslint-disable-next-line max-lines-per-function -- Keep capture, local selection, and selected/archive evidence together; cancelled paths retain neither.
  private async captureSelectedBranch(conversationId: string): Promise<ProjectionSelection> {
    const includeToolContent = this.enableToolContent;
    let capture: ChatGptArchiveCapture;
    if (this.enableChatGptOpaqueReplay) {
      capture = await this.captureReplayArchive(conversationId);
    } else {
      try {
        capture = await this.captureArchive(conversationId);
      } catch (error) {
        if (!isPassiveRequestTimeout(error)) throw error;
        capture = await this.captureReplayArchive(conversationId);
      }
    }
    try {
      const catalog = getArchiveBranchCatalog(capture.archive);
      const selection = await this.selectBranch(
        buildArchiveBranchPickerOptions(capture.archive, catalog)
      );
      if (selection === null) {
        await discardUncommittedArchiveStages(capture.archiveCompanion);
        return { kind: 'cancelled' };
      }
      if (selection === 'all') {
        const structuredArchivePresentationContext = retainStructuredArchivePresentation({
          source: 'chatgpt',
          archive: capture.archive,
          archiveCompanion: capture.archiveCompanion,
          includeToolContent,
        });
        if (!structuredArchivePresentationContext)
          return { kind: 'selection-failed', archiveCompanion: capture.archiveCompanion };
        return {
          kind: 'all-branches',
          capture,
          catalog,
          structuredArchivePresentationContext,
        };
      }

      const branch = catalog.branches.find(candidate => candidate.ordinal === selection);
      if (!branch) throw new Error('invalid local branch selection');
      const projection = projectArchiveBranch(capture.archive, {
        targetNodeId: branch.targetNodeId,
        includeToolContent,
      });
      const structuredPresentationContext = retainStructuredPresentation({
        source: 'chatgpt',
        archive: capture.archive,
        archiveCompanion: capture.archiveCompanion,
        targetNodeId: branch.targetNodeId,
        selectedNodeIds: projection.selectedNodeIds,
        includeToolContent,
      });
      if (!structuredPresentationContext) throw new Error('invalid structured presentation');
      return {
        kind: 'projection',
        projection: {
          ...projection,
          data: {
            ...projection.data,
            presentation: {
              mode: 'selected-branch',
              captureId: capture.archiveCompanion.captureId,
              branchOrdinal: branch.ordinal,
              branchCount: catalog.branches.length,
              branchPointCount: catalog.branchPointCount,
            },
          },
          archiveCompanion: capture.archiveCompanion,
          chatGptAssetExportContext: capture.assetExportContext,
          structuredPresentationContext,
          chatGptStructuredPresentationContext: retainChatGptStructuredPresentation(
            capture,
            projection,
            includeToolContent,
            structuredPresentationContext
          ),
        },
      };
    } catch {
      return { kind: 'selection-failed', archiveCompanion: capture.archiveCompanion };
    }
  }

  private async extractRenderedFallback(error: unknown): Promise<ExtractionResult> {
    const fallback = await super.extract();
    const chatGptGraphIssue = graphIssue(error);
    const archiveCompanion =
      error instanceof ChatGptCurrentBranchError ? error.archiveCompanion : undefined;
    const warnings = [...(fallback.warnings ?? []), structuredFallbackWarning(error)];
    if (!fallback.success) {
      return {
        ...fallback,
        chatGptGraphIssue,
        ...(archiveCompanion ? { archiveCompanion } : {}),
        warnings,
      };
    }
    return {
      ...fallback,
      chatGptGraphIssue,
      ...(archiveCompanion ? { archiveCompanion } : {}),
      data: fallback.data
        ? {
            ...fallback.data,
            capture: { mode: 'dom-fallback', completeness: 'partial' },
          }
        : undefined,
      warnings,
    };
  }

  // ========== ID & Title Extraction ==========

  /**
   * Extract conversation ID from URL
   *
   * URL formats:
   *   https://chatgpt.com/c/{uuid}
   *   https://chatgpt.com/g/{gpt-slug}/c/{uuid}
   * @returns UUID string or null if not found
   */
  getConversationId(): string | null {
    // Match /c/{uuid} pattern (works for both regular and custom GPT URLs)
    const match = window.location.pathname.match(/\/c\/([a-f0-9-]+)/i);
    return match ? match[1] : null;
  }

  /** Match supported ChatGPT conversation routes and distinguish malformed IDs. */
  private structuredCaptureRoute(): ChatGptStructuredRoute {
    if (window.location.origin !== 'https://chatgpt.com') return { kind: 'unsupported' };

    const standard = /^\/c\/([^/]+)\/?$/.exec(window.location.pathname);
    const custom = /^\/g\/[a-z0-9](?:[a-z0-9-]{0,126}[a-z0-9])?\/c\/([^/]+)\/?$/.exec(
      window.location.pathname
    );
    const conversationId = standard?.[1] ?? custom?.[1];
    if (conversationId === undefined) return { kind: 'unsupported' };
    return isChatGptConversationId(conversationId)
      ? { kind: 'valid', conversationId }
      : { kind: 'invalid-conversation-id' };
  }

  private allowsStructuredCapture(): boolean {
    try {
      return this.manifestAllowsStructuredCapture();
    } catch {
      return false;
    }
  }

  /**
   * Get conversation title
   *
   * Priority:
   * 1. document.title (via getPageTitle())
   * 2. First user message content (truncated to MAX_CONVERSATION_TITLE_LENGTH)
   * 3. Default title
   */
  getTitle(): string {
    return (
      this.getPageTitle() ??
      this.getFirstMessageTitle(USER_MESSAGE_ANY_LAYOUT, 'Untitled ChatGPT Conversation')
    );
  }

  // ========== Message Extraction ==========

  /**
   * Extract all messages from conversation
   *
   * Uses section[data-turn-id] to find conversation turns (with article fallback),
   * then extracts User/Assistant messages in DOM order
   * @see FR-002 in design document
   */
  extractMessages(): ConversationMessage[] {
    const entries = this.harvestWindow();
    if (entries.length === 0) {
      console.warn('[G2O] No conversation turns found with primary selectors');
    }
    return entries.map((entry, index) => ({ ...entry.value, index }));
  }

  /** Current pairs win only where they overlap legacy wrappers; distinct roots survive. */
  private mountedTurns(root: Element | Document = document): MountedChatGptTurn[] {
    const candidates: MountedChatGptTurn[] = [
      ...this.allSelectorMatches(root, SELECTORS.conversationTurn).map(element => ({
        layout: 'pair' as const,
        element,
      })),
      ...this.allSelectorMatches(root, LEGACY_SELECTORS.conversationTurn).map(element => ({
        layout: 'legacy' as const,
        element,
      })),
    ];
    const selected: MountedChatGptTurn[] = [];
    const selectedElements = new Set<Element>();
    const ancestorsWithSelectedDescendant = new Set<Element>();

    for (const candidate of candidates) {
      if (
        selectedElements.has(candidate.element) ||
        ancestorsWithSelectedDescendant.has(candidate.element)
      ) {
        continue;
      }
      let overlapsSelectedAncestor = false;
      for (
        let ancestor = candidate.element.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        if (selectedElements.has(ancestor)) {
          overlapsSelectedAncestor = true;
          break;
        }
      }
      if (overlapsSelectedAncestor) continue;

      selected.push(candidate);
      selectedElements.add(candidate.element);
      for (
        let ancestor = candidate.element.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        ancestorsWithSelectedDescendant.add(ancestor);
      }
    }

    return selected.sort((left, right) => {
      if (left.element === right.element) return 0;
      const position = left.element.compareDocumentPosition(right.element);
      return position & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  }

  private allSelectorMatches(
    root: Element | Document,
    selectors: readonly string[]
  ): HTMLElement[] {
    const matches = new Set<HTMLElement>();
    for (const selector of selectors) {
      root.querySelectorAll<HTMLElement>(selector).forEach(element => matches.add(element));
    }
    return [...matches];
  }

  // ========== Deep Research (issue #283) ==========

  /**
   * How many Deep Research report frames are on the page.
   *
   * A frame is counted once even when it matches both selectors.
   */
  private countDeepResearchFrames(): number {
    const frames = new Set<Element>();
    for (const selector of DEEP_RESEARCH_FRAME_SELECTORS) {
      document.querySelectorAll(selector).forEach(frame => frames.add(frame));
    }
    return frames.size;
  }

  /**
   * Report unreadable Deep Research content instead of letting it vanish.
   *
   * The report body lives in a sandboxed iframe on another origin, so the turn
   * wrapping it extracts as empty and is dropped. Left alone that produces a
   * note holding the user's prompt and no answer — a note that looks complete
   * and is not. Two cases:
   *
   * - **Nothing but the report.** Refuse the save with an explanation; a note
   *   containing only the question is worse than no note.
   * - **A report among ordinary turns.** Save the rest and warn, so the parts
   *   that CAN be captured are not lost to an all-or-nothing failure.
   *
   * Inert when no report frame is present.
   */
  protected buildConversationResult(
    messages: ConversationMessage[],
    conversationId: string,
    title: string,
    source: AIPlatform
  ): ExtractionResult {
    const frames = this.countDeepResearchFrames();
    if (frames === 0) {
      return super.buildConversationResult(messages, conversationId, title, source);
    }

    console.info(`[G2O] ${frames} ChatGPT Deep Research frame(s) detected — content is unreadable`);
    const reports = frames === 1 ? 'report' : 'reports';

    if (!messages.some(message => message.role === 'assistant')) {
      return {
        success: false,
        error:
          `This ChatGPT Deep Research ${reports} cannot be exported: ChatGPT renders ` +
          `${frames === 1 ? 'it' : 'them'} inside a sandboxed iframe on another origin, ` +
          `which a browser extension is not allowed to read (issue #283). ` +
          `Nothing was saved, because the only remaining content was your own prompt.`,
      };
    }

    const result = super.buildConversationResult(messages, conversationId, title, source);
    if (!result.success) return result;
    return {
      ...result,
      warnings: [
        ...(result.warnings ?? []),
        `${frames} Deep Research ${reports} in this conversation ${
          frames === 1 ? 'was' : 'were'
        } not exported — ChatGPT renders ${frames === 1 ? 'it' : 'them'} in a sandboxed ` +
          `cross-origin iframe that cannot be read (issue #283). The rest of the ` +
          `conversation was saved.`,
      ],
    };
  }

  /**
   * Determine a turn's role from data-turn or a nested data-message-author-role.
   */
  private turnRole(turn: Element): string | null {
    const turnRole = turn.getAttribute('data-turn');
    const authorRole = turn
      .querySelector('[data-message-author-role]')
      ?.getAttribute('data-message-author-role');
    return turnRole || authorRole || null;
  }

  /**
   * Auto-scroll config: ChatGPT virtualizes the conversation (ADR-017).
   */
  protected getScrollConfig(): ScrollConfig {
    return {
      container: SCROLL_CONTAINER_ANY_LAYOUT,
      topSettleMs: CHATGPT_TOP_SETTLE_MS,
      harvest: () => this.harvestWindow(),
    };
  }

  /**
   * Conversation-wide ordinal of a turn, from `data-testid="conversation-turn-N"`.
   *
   * N is numbered across the whole conversation and is not renumbered per
   * mounted window: measured on a live desktop session (2026-07-29, issue #353),
   * a mid-scroll window reported turns 17-21 while the top window reported 1-21.
   * That makes it a monotonic order index — the role Claude's `data-index` plays
   * — so accumulation can sort by it instead of relying on window stitching.
   *
   * Returns undefined when the attribute is absent or unparsable, in which case
   * ordering falls back to the merge itself (see `mergeWindow`).
   */
  private turnOrdinal(turn: Element): number | undefined {
    const match = turn.getAttribute('data-testid')?.match(/^conversation-turn-(\d+)$/);
    return match ? Number(match[1]) : undefined;
  }

  /** Harvest current and legacy turns together without discarding mixed roots. */
  private harvestWindow(): HarvestEntry<ConversationMessage>[] {
    return this.mountedTurns().flatMap((turn, index) =>
      turn.layout === 'pair'
        ? this.pairTurnEntries(turn.element, index)
        : this.legacyTurnEntries(turn.element)
    );
  }

  /** A paired current turn emits its prompt and then its rendered answer. */
  private pairTurnEntries(
    turn: HTMLElement,
    windowIndex: number
  ): HarvestEntry<ConversationMessage>[] {
    const userElement = this.queryWithFallback<HTMLElement>(SELECTORS.userMessage, turn);
    const roleElement = this.queryWithFallback<HTMLElement>(SELECTORS.assistantRole, turn);
    const markdown = this.queryAllWithFallback<HTMLElement>(SELECTORS.markdownContent, turn);
    const keys = this.pairTurnKeys(
      turn,
      userElement,
      roleElement ?? markdown[0] ?? null,
      windowIndex
    );
    const entries: HarvestEntry<ConversationMessage>[] = [];

    const user = this.extractUserContent(turn, 'pair');
    if (user) {
      const key = keys.user;
      entries.push({ key, value: { id: key, role: 'user', content: user, index: 0 } });
    }

    if (roleElement || markdown.length > 0) {
      const answer = this.extractAssistantContent(turn, 'pair');
      if (answer) {
        const key = keys.assistant;
        entries.push({
          key,
          value: { id: key, role: 'assistant', content: answer, htmlContent: answer, index: 0 },
        });
      }
    }
    return entries;
  }

  /** A legacy turn contains exactly one role and keeps its global ordinal. */
  private legacyTurnEntries(turn: HTMLElement): HarvestEntry<ConversationMessage>[] {
    const role = this.turnRole(turn);
    if (role !== 'user' && role !== 'assistant') return [];
    const content =
      role === 'user'
        ? this.extractUserContent(turn, 'legacy')
        : this.extractAssistantContent(turn, 'legacy');
    if (!content) return [];
    const key =
      turn.getAttribute('data-turn-id') ??
      turn.querySelector('[data-message-id]')?.getAttribute('data-message-id') ??
      `${role}-${generateHash(content)}`;
    return [
      {
        key,
        value: {
          id: key,
          role,
          content,
          htmlContent: role === 'assistant' ? content : undefined,
          index: 0,
        },
        order: this.turnOrdinal(turn),
      },
    ];
  }

  private messageIdFor(element: Element | null): string | null {
    const raw = element
      ?.closest('[data-chatgpt-search-message-ids]')
      ?.getAttribute('data-chatgpt-search-message-ids')
      ?.trim();
    return raw ? (raw.split(/\s+/u)[0] ?? null) : null;
  }

  private pairTurnKeys(
    turn: HTMLElement,
    userElement: Element | null,
    assistantElement: Element | null,
    windowIndex: number
  ): { user: string; assistant: string } {
    const turnKey = turn.getAttribute('data-turn-key')?.trim() || null;
    const userMessageId = this.messageIdFor(userElement);
    const assistantMessageId = this.messageIdFor(assistantElement);
    // Keyless current turns expose no proven remount-stable identity. The hash
    // plus window ordinal prevents same-window loss, but the DOM fallback stays
    // explicitly partial rather than claiming cross-window certainty.
    const fallback = `keyless-${generateHash(turn.innerHTML)}-${windowIndex}`;
    return {
      user: `${turnKey ?? userMessageId ?? fallback}:user`,
      assistant: `${turnKey ?? assistantMessageId ?? fallback}:assistant`,
    };
  }

  /**
   * Extract user message content (plain text)
   */
  private extractUserContent(turnElement: Element, layout: 'pair' | 'legacy'): string {
    // Find user message content within the turn
    const contentEl = this.queryWithFallback<HTMLElement>(
      layout === 'pair' ? SELECTORS.userMessage : LEGACY_SELECTORS.userMessage,
      turnElement
    );
    if (contentEl?.textContent) {
      return this.sanitizeText(contentEl.textContent);
    }

    if (layout === 'legacy') {
      const fallbackEl = turnElement.querySelector('.whitespace-pre-wrap');
      if (fallbackEl?.textContent) {
        return this.sanitizeText(fallbackEl.textContent);
      }
    }

    return '';
  }

  /**
   * Reasoning-summary label inside a thinking turn (e.g. "Thought for 47s",
   * "Thought for a few seconds").
   *
   * A gpt-*-thinking assistant turn renders short reasoning-summary
   * `.markdown.prose` blocks BEFORE this label and the real answer AFTER it.
   * The summaries and the answer share an identical wrapper structure, so this
   * localized button text is the only available boundary marker (see #281).
   *
   * The English branch requires the trailing "for" keyword so transient
   * control buttons like "Thinking…" / "Continue reasoning" are not matched,
   * while still accepting natural-language durations. Matching is best-effort:
   * unrecognized locales fall back to keeping every block, so the answer is
   * never dropped.
   */
  private static readonly REASONING_LABEL_PATTERN =
    /^(?:thought|thinking|reasoned|worked)\s+for\b|^(?:思考|考え)/i;

  /**
   * Extract assistant response content (HTML for markdown conversion)
   *
   * A single assistant turn can contain MULTIPLE `.markdown.prose` blocks
   * across separate `[data-message-id]` wrappers (issue #281). All answer
   * blocks are collected and joined in DOM order so later parts of the
   * response are not dropped. Reasoning-summary blocks preceding a
   * "Thought for Ns" label are excluded best-effort (Claude-consistent).
   *
   * All HTML is sanitized via DOMPurify to prevent XSS, and utm_source
   * parameters are stripped from citation URLs.
   * @see NFR-001-2 in design document
   */
  private extractAssistantContent(turnElement: Element, layout: 'pair' | 'legacy'): string {
    const markdownEls = this.queryAllWithFallback<HTMLElement>(
      layout === 'pair' ? SELECTORS.markdownContent : LEGACY_SELECTORS.markdownContent,
      turnElement
    );

    if (markdownEls.length > 0) {
      const answerEls = this.selectAnswerBlocks(turnElement, markdownEls);
      return answerEls.map(el => this.sanitizeBlockHtml(el.innerHTML)).join('\n\n');
    }

    if (layout === 'pair') return '';

    // Legacy-only body fallback. Current role labels are never exported.
    const assistantEl = this.queryWithFallback<HTMLElement>(
      LEGACY_SELECTORS.assistantResponse,
      turnElement
    );
    if (assistantEl) {
      return this.sanitizeBlockHtml(assistantEl.innerHTML);
    }

    return '';
  }

  /**
   * Clean citation URLs and sanitize a single content block's HTML.
   */
  private sanitizeBlockHtml(html: string): string {
    return sanitizeHtml(this.cleanCitationUrls(html));
  }

  /**
   * Choose which markdown blocks belong to the answer.
   *
   * With a single block, behavior is unchanged. With multiple blocks, a
   * "Thought for Ns" reasoning label (if detected) marks the boundary: only
   * blocks positioned after it are kept. If no label is found, or excluding
   * reasoning would leave nothing, all blocks are kept so the answer is never
   * lost (safety floor — degrades to "join everything").
   */
  private selectAnswerBlocks(turnElement: Element, blocks: HTMLElement[]): HTMLElement[] {
    if (blocks.length <= 1) {
      return blocks;
    }

    const reasoningLabel = this.findReasoningLabel(turnElement);
    if (!reasoningLabel) {
      return blocks;
    }

    const afterLabel = blocks.filter(
      block =>
        (reasoningLabel.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    );
    return afterLabel.length > 0 ? afterLabel : blocks;
  }

  /**
   * Find the reasoning-summary label button within an assistant turn.
   * Returns the first button whose text matches REASONING_LABEL_PATTERN,
   * or null when none is present (non-thinking response).
   */
  private findReasoningLabel(turnElement: Element): HTMLElement | null {
    const buttons = turnElement.querySelectorAll<HTMLElement>('button');
    for (const button of buttons) {
      const text = button.textContent?.trim() ?? '';
      if (ChatGPTExtractor.REASONING_LABEL_PATTERN.test(text)) {
        return button;
      }
    }
    return null;
  }

  /**
   * Clean utm_source parameter from citation URLs
   *
   * ChatGPT adds ?utm_source=chatgpt.com to citation URLs.
   * Uses DOM-level manipulation instead of regex for safety.
   */
  private cleanCitationUrls(html: string): string {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('a[href]').forEach(el => {
      const anchor = el as HTMLAnchorElement;
      try {
        const url = new URL(anchor.href);
        if (url.searchParams.get('utm_source') === 'chatgpt.com') {
          url.searchParams.delete('utm_source');
          anchor.href = url.toString();
        }
      } catch {
        // malformed href — leave for DOMPurify to handle
      }
    });
    return doc.body.innerHTML;
  }
}
