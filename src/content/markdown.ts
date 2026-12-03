/**
 * HTML to Markdown conversion — barrel re-export + orchestrator
 *
 * Internal modules:
 * - markdown-rules.ts      — Turndown engine (leaf, no internal deps)
 * - markdown-deep-research.ts — Citation → footnote pipeline
 * - markdown-formatting.ts — Message formatting templates
 */

import {
  formatMessage,
  formatToolContent,
  type GeneratedQuoteSpan,
  type RecordQuoteSpan,
} from './markdown-formatting';
import { isFreshInertRender, type OrdinaryReadingTemplate } from './ordinary-reading-template';
import { neutralizeActiveProviderMarkdown, type TrustedHtmlRange } from './markdown-safety';
import { convertDeepResearchContent } from './markdown-deep-research';
import { generateHash } from '../lib/hash';
import { normalizeLiskaLossDiagnostics } from '../lib/loss-diagnostics';
import { MarkdownWorkBudget } from '../lib/markdown-work-budget';
import { MAX_FILENAME_BASE_LENGTH, FILENAME_ID_SUFFIX_LENGTH } from '../lib/constants';
import type {
  ConversationData,
  ObsidianNote,
  NoteFrontmatter,
  ConversationPresentationMetadata,
  FilenameScheme,
} from '../lib/types';
import { formatDateWithTimezone } from '../lib/date-utils';
import { getDateVariables } from '../lib/path-utils';
import {
  MAX_INERT_MESSAGE_MARKERS,
  MESSAGE_BOUNDARY_FORMAT_MARKER,
  MESSAGE_BOUNDARY_MARKER,
  neutralizeMessageBoundaryMarkers,
} from '../lib/message-counter';

// Re-exports (preserve existing import paths)
export { htmlToMarkdown, escapeAngleBrackets, escapeUserText } from './markdown-rules';
export { convertDeepResearchContent } from './markdown-deep-research';

function readingTrustedDestinations(data: ConversationData): string[] {
  const trusted = new Set<string>();
  for (const message of data.messages) {
    for (const destination of message.trustedMarkdownDestinations ?? []) trusted.add(destination);
  }
  for (const image of data.images ?? []) trusted.add(`g2o-image://${image.id}`);
  return [...trusted];
}

/**
 * Generate a sanitized note filename from the title, per the chosen scheme.
 *
 * The title is always slugified (lowercased, non-alphanumeric runs \u2192 `-`,
 * CJK/Hangul preserved) and truncated. The suffix depends on `scheme`:
 * - `title-id`   \u2192 the first 8 chars of the conversation id (default).
 * - `title-date` \u2192 the local `YYYY-MM-DD` of `date` (save date), matching the
 *   vault-path date tokens.
 *
 * @param title           Conversation title.
 * @param conversationId  Raw conversation id (used by the `title-id` scheme).
 * @param scheme          Naming scheme (default `title-id`).
 * @param date            Date for the `title-date` scheme (default: now).
 */
export function generateFileName(
  title: string,
  conversationId: string,
  scheme: FilenameScheme = 'title-id',
  date: Date = new Date()
): string {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9\u3000-\u9fff\uac00-\ud7af]+/g, '-') // Keep Japanese/Korean chars
      .replace(/^-+|-+$/g, '')
      .substring(0, MAX_FILENAME_BASE_LENGTH) || 'conversation';

  const suffix =
    scheme === 'title-date'
      ? dateSuffix(date)
      : conversationId.substring(0, FILENAME_ID_SUFFIX_LENGTH);
  return `${slug}-${suffix}.md`;
}

/** Local `YYYY-MM-DD` suffix for the `title-date` scheme. */
function dateSuffix(date: Date): string {
  const { YYYY, MM, DD } = getDateVariables(date);
  return `${YYYY}-${MM}-${DD}`;
}

/**
 * Generate content hash for deduplication
 */
export function generateContentHash(content: string): string {
  return generateHash(content);
}

function captureEvidenceFrontmatter(
  data: ConversationData
): Pick<NoteFrontmatter, 'capture_mode' | 'capture_completeness'> {
  if (!data.capture) return {};
  return {
    capture_mode: data.capture.mode,
    capture_completeness: data.capture.completeness,
  };
}

function requirePresentationInteger(value: number, field: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Invalid archive presentation ${field}.`);
  }
  return value;
}

function presentationFrontmatter(
  presentation: ConversationPresentationMetadata | undefined
): Pick<
  NoteFrontmatter,
  | 'presentation_mode'
  | 'branch_ordinal'
  | 'branch_count'
  | 'branch_point_count'
  | 'archive_capture_id'
> {
  if (!presentation) return {};
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,239}$/.test(presentation.captureId)) {
    throw new Error('Invalid archive presentation capture ID.');
  }

  const branchCount = requirePresentationInteger(presentation.branchCount, 'branch count');
  const branchPointCount = requirePresentationInteger(
    presentation.branchPointCount,
    'branch-point count'
  );
  const branchOrdinal =
    'branchOrdinal' in presentation
      ? requirePresentationInteger(presentation.branchOrdinal, 'branch ordinal')
      : undefined;
  if (branchOrdinal !== undefined && (branchOrdinal < 1 || branchOrdinal > branchCount)) {
    throw new Error('Invalid archive presentation branch ordinal.');
  }

  return {
    presentation_mode: presentation.mode,
    ...(branchOrdinal === undefined ? {} : { branch_ordinal: branchOrdinal }),
    branch_count: branchCount,
    branch_point_count: branchPointCount,
    archive_capture_id: presentation.captureId,
  };
}

function presentationFileName(
  baseFileName: string,
  presentation: ConversationPresentationMetadata | undefined
): string {
  if (!presentation) return baseFileName;
  const captureSuffix = presentation.captureId.slice(-36).toLowerCase();
  const stem = baseFileName.endsWith('.md') ? baseFileName.slice(0, -3) : baseFileName;
  if (presentation.mode === 'all-branches-index') {
    return `${stem}--branches--${captureSuffix}.md`;
  }
  const width = Math.max(3, String(presentation.branchCount).length);
  const ordinal = String(presentation.branchOrdinal).padStart(width, '0');
  return `${stem}--branch-${ordinal}--${captureSuffix}.md`;
}

/**
 * Convert conversation data to Obsidian note
 */
export function conversationToNote(
  data: ConversationData,
  options: OrdinaryReadingTemplate,
  renderedAt: Date = new Date()
): ObsidianNote {
  const timezone = options.timezone ?? 'UTC';
  const now = formatDateWithTimezone(renderedAt, timezone);
  const lossDiagnostics = normalizeLiskaLossDiagnostics(data.liskaLossDiagnostics);

  // Generate frontmatter
  const frontmatter: NoteFrontmatter = {
    id: `${data.source}_${data.id}`,
    title: data.title,
    source: data.source,
    ...(data.type && { type: data.type }),
    url: data.url,
    created: formatDateWithTimezone(data.extractedAt, timezone),
    modified: now,
    tags:
      data.type === 'deep-research'
        ? ['ai-research', 'deep-research', data.source]
        : ['ai-conversation', data.source],
    message_count: data.messages.length,
    ...(lossDiagnostics.length > 0 && { liska_loss_diagnostics: lossDiagnostics }),
    ...captureEvidenceFrontmatter(data),
    ...presentationFrontmatter(data.presentation),
  };

  const body =
    data.type === 'deep-research'
      ? deepResearchBody(data)
      : ordinaryConversationBody(data, options);

  // Generate filename and content hash
  const fileName = presentationFileName(
    generateFileName(data.title, data.id, options.filenameScheme, renderedAt),
    data.presentation
  );
  const contentHash = generateContentHash(body);

  return {
    fileName,
    frontmatter,
    body,
    contentHash,
    ...(isFreshInertRender(options) &&
      data.type !== 'deep-research' &&
      data.presentation?.mode !== 'all-branches-index' && { messageBoundaryFormat: 'v1' }),
    ...(data.domHistoryLoad !== undefined && { domHistoryLoad: data.domHistoryLoad }),
    images: data.images ?? [],
  };
}

function deepResearchBody(data: ConversationData): string {
  if (data.messages.length === 0) return '';
  const budget = new MarkdownWorkBudget();
  // References are appended after HTML conversion, so apply the reading
  // policy only after the entire report is composed. Reports do not own
  // message sentinels, including copies preserved inside literal code.
  return neutralizeActiveProviderMarkdown(
    neutralizeMessageBoundaryMarkers(
      convertDeepResearchContent(data.messages[0].content, data.links, budget)
    ),
    readingTrustedDestinations(data),
    [],
    budget
  );
}

function ordinaryConversationBody(
  data: ConversationData,
  options: OrdinaryReadingTemplate
): string {
  const budget = new MarkdownWorkBudget();
  const chunks = [`${MESSAGE_BOUNDARY_FORMAT_MARKER}\n\n`];
  let sourceLength = chunks[0].length;
  const append = (chunk: string): void => {
    chunks.push(chunk);
    sourceLength += chunk.length;
  };
  const trustedHtmlRanges: TrustedHtmlRange[] = [
    { start: 0, end: MESSAGE_BOUNDARY_FORMAT_MARKER.length },
  ];
  const quoteSpans: GeneratedQuoteSpan[] = [];
  const record: RecordQuoteSpan | undefined = recordLargeQuotes(data, options)
    ? span => quoteSpans.push({ start: sourceLength + span.start, end: sourceLength + span.end })
    : undefined;
  data.messages.forEach((message, index) => {
    if (index > 0) append('\n\n');
    const markerStart = sourceLength;
    append(MESSAGE_BOUNDARY_MARKER);
    trustedHtmlRanges.push({ start: markerStart, end: sourceLength });

    append('\n\n');
    if (message.toolContent) {
      append(formatToolContent(message.toolContent, options, record));
      append('\n\n');
    }
    append(
      formatMessage(
        message.content,
        message.role,
        options,
        data.source,
        message.contentFormat,
        budget,
        record
      )
    );
  });
  return neutralizeActiveProviderMarkdown(
    chunks.join(''),
    readingTrustedDestinations(data),
    trustedHtmlRanges,
    budget,
    quoteSpans
  );
}

function recordLargeQuotes(data: ConversationData, options: OrdinaryReadingTemplate): boolean {
  return (
    isFreshInertRender(options) &&
    data.messages.length <= MAX_INERT_MESSAGE_MARKERS &&
    data.presentation?.mode !== 'all-branches-index'
  );
}
