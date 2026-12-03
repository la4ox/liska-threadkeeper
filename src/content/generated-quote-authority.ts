import { hasPhysicalInertCandidate } from '../shared/inert-code-blocks';
import { MARKDOWN_WORK_LIMITS, MarkdownWorkBudget } from '../shared/markdown-work-budget';
import { MAX_CONTENT_SIZE } from '../shared/content-limits';
import {
  MAX_INERT_MESSAGE_MARKERS,
  MESSAGE_BOUNDARY_FORMAT_MARKER,
  MESSAGE_BOUNDARY_MARKER,
} from '../lib/message-counter';
import type { GeneratedQuoteSpan } from './markdown-formatting';

const none = () => false;

function emitterSpanInMessage(
  source: string,
  span: GeneratedQuoteSpan,
  marker: number,
  next: number,
  priorEnd: number
): boolean {
  const { start, end } = span;
  return (
    Number.isSafeInteger(start) &&
    Number.isSafeInteger(end) &&
    start >= priorEnd &&
    end > start &&
    end <= next &&
    Number.isSafeInteger(marker) &&
    source.startsWith(MESSAGE_BOUNDARY_MARKER, marker) &&
    start >= marker + MESSAGE_BOUNDARY_MARKER.length + 2 &&
    source[start - 1] === '\n' &&
    source.startsWith('> ', start) &&
    (end === start + 1 || end === source.length || source[end] === '\n')
  );
}

function quoteCursor(source: string, active: GeneratedQuoteSpan[]): (offset: number) => boolean {
  let index = 0;
  return offset => {
    while (index < active.length && active[index].end <= offset) index++;
    return (
      index < active.length &&
      active[index].start <= offset &&
      source[offset - 1] === '\n' &&
      source.startsWith('> ', offset)
    );
  };
}

function eligibleSource(
  source: string,
  spans: readonly GeneratedQuoteSpan[],
  html: ReadonlyMap<number, number>
): boolean {
  return (
    source.length > MARKDOWN_WORK_LIMITS.parseLength &&
    source.length <= MAX_CONTENT_SIZE &&
    spans.length > 0 &&
    spans.length <= 4 * MAX_INERT_MESSAGE_MARKERS &&
    html.size <= MAX_INERT_MESSAGE_MARKERS + 1 &&
    html.get(0) === MESSAGE_BOUNDARY_FORMAT_MARKER.length &&
    source.startsWith(`${MESSAGE_BOUNDARY_FORMAT_MARKER}\n\n${MESSAGE_BOUNDARY_MARKER}\n\n`)
  );
}

/**
 * Only exact, original formatter-emitted quote runs in an owned message can
 * authorize its first prefix. Never decode entities or carry ranges across
 * transformations. Any inconsistent range discards the entire exception.
 */
export function generatedQuoteAuthority(
  source: string,
  spans: readonly GeneratedQuoteSpan[],
  trustedHtml: ReadonlyMap<number, number>
): (offset: number) => boolean {
  if (!eligibleSource(source, spans, trustedHtml)) return none;
  const markers = [...trustedHtml.keys()].slice(1);
  const active: GeneratedQuoteSpan[] = [];
  const budget = new MarkdownWorkBudget(); // One bounded linear scan of disjoint spans; no parser.
  let message = 0;
  let priorEnd = 0;
  for (const { start, end } of spans) {
    while (message + 1 < markers.length && markers[message + 1] < start) message++;
    if (
      !emitterSpanInMessage(
        source,
        { start, end },
        markers[message],
        markers[message + 1] ?? source.length,
        priorEnd
      )
    )
      return none;
    priorEnd = end;
    if (end === start + 1) continue; // Header only; no tagged source.
    const run = source.slice(start, end);
    if (!hasPhysicalInertCandidate(run, budget)) continue;
    // quoteLines prefixes every LF-delimited input line. A stale/non-emitter
    // span, a lone CR, or an embedded purported message boundary is not proof.
    if (
      /\r|\n(?!> )/.test(run) ||
      run.includes(MESSAGE_BOUNDARY_MARKER) ||
      run.includes(MESSAGE_BOUNDARY_FORMAT_MARKER)
    )
      return none;
    active.push({ start, end });
  }
  return quoteCursor(source, active);
}
