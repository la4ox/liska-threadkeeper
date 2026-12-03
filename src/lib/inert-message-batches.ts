/** Ordinary, composer-declared reading bodies only (ADR-103). */
import { fromMarkdown } from 'mdast-util-from-markdown';
import { utf8ByteLength } from '../shared/byte-size';
import { MAX_CONTENT_SIZE } from '../shared/content-limits';
import {
  MARKDOWN_WORK_LIMITS,
  MarkdownChunks,
  MarkdownWorkBudget,
} from '../shared/markdown-work-budget';
import {
  admittedOutputLimit,
  admitInertSource,
  finalizeInertUnit,
  hasPhysicalInertCandidate,
  InertCodeBlocksError,
  makeTaggedCodeBlocksInert,
  type InertCodeBlocksOptions,
} from '../shared/inert-code-blocks';
import {
  MAX_INERT_MESSAGE_MARKERS,
  MESSAGE_BOUNDARY_FORMAT_MARKER,
  MESSAGE_BOUNDARY_MARKER,
} from './message-counter';

const TARGET = MARKDOWN_WORK_LIMITS.parseLength / 8;
const MAX_CHUNKS = (2 * MAX_CONTENT_SIZE) / TARGET + 2;
const MAX_RETRIES = 8;
export const INERT_BATCH_LIMITS = Object.freeze({
  target: TARGET,
  markers: MAX_INERT_MESSAGE_MARKERS,
  chunks: MAX_CHUNKS,
  retries: MAX_RETRIES,
  calls: 2 * (MAX_CHUNKS + MAX_RETRIES),
  parserInput: 2 * MAX_CONTENT_SIZE + 2 * MAX_RETRIES * MARKDOWN_WORK_LIMITS.parseLength,
  scans: 16 * MAX_CONTENT_SIZE,
  edits: MARKDOWN_WORK_LIMITS.edits,
});

function fail(): never {
  throw new InertCodeBlocksError();
}

type Work = 'chunks' | 'retries' | 'calls' | 'parserInput' | 'scans' | 'edits';

/** Every attempted unit, including a rejected guard, spends from the same purse. */
class ViewLedger {
  private spent: Record<Work, number> = {
    chunks: 0,
    retries: 0,
    calls: 0,
    parserInput: 0,
    scans: 0,
    edits: 0,
  };
  private exhausted = false;
  private bytes = 0;

  constructor(private readonly byteLimit: number) {}

  spend(kind: Work, amount = 1): void {
    this.spent[kind] += amount;
    if (this.exhausted || this.spent[kind] > INERT_BATCH_LIMITS[kind]) {
      this.exhausted = true;
      fail();
    }
  }

  append(output: string, chunks: MarkdownChunks): void {
    this.spend('scans', output.length);
    this.bytes += utf8ByteLength(output);
    if (this.bytes > this.byteLimit) fail();
    chunks.append(output);
  }
}

/** Local line/structure/traversal limits are additional to view-wide work. */
class UnitBudget extends MarkdownWorkBudget {
  constructor(private readonly ledger: ViewLedger) {
    super();
  }
  override admitParse(source: string): void {
    this.ledger.spend('calls');
    this.ledger.spend('parserInput', source.length);
    super.admitParse(source);
  }
  override scan(length: number): void {
    this.ledger.spend('scans', length);
    super.scan(length);
  }
  override newEdit(): void {
    this.ledger.spend('edits');
    super.newEdit();
  }
}

function eolEnd(source: string, offset: number): number {
  const c = source.charCodeAt(offset);
  if (c === 13) return offset + (source.charCodeAt(offset + 1) === 10 ? 2 : 1);
  return c === 10 ? offset + 1 : fail();
}

function afterBlankLine(source: string, offset: number): number {
  return eolEnd(source, eolEnd(source, offset));
}

interface Guard {
  start: number;
  end: number; // Includes its terminating newline and the blank line after it.
}

/** Strict source shape, not Markdown authority. Each occurrence is accounted once. */
function collectGuards(source: string, count: number, ledger: ViewLedger): Guard[] {
  if (!Number.isSafeInteger(count) || count < 1 || count > INERT_BATCH_LIMITS.markers) fail();
  ledger.spend('scans', 3 * source.length);
  if (source.indexOf(MESSAGE_BOUNDARY_FORMAT_MARKER, 1) !== -1) fail();
  const first = afterBlankLine(source, MESSAGE_BOUNDARY_FORMAT_MARKER.length);
  const guards: Guard[] = [];
  let end = first;
  for (;;) {
    const start = source.indexOf(MESSAGE_BOUNDARY_MARKER, end);
    if (start < 0) break;
    // Endpoints abut only ASCII marker/newline characters, hence cannot
    // bisect a UTF-16 surrogate pair (also true of 0 and source.length).
    const before = source.charCodeAt(start - 1);
    if (
      guards.length >= count ||
      (before !== 10 && before !== 13) ||
      (guards.length === 0 ? start !== first : !/\S/.test(source.slice(end, start)))
    )
      fail();
    end = afterBlankLine(source, start + MESSAGE_BOUNDARY_MARKER.length);
    guards.push({ start, end });
  }
  if (guards.length !== count || !/\S/.test(source.slice(end))) fail();
  return guards;
}

function certifiedBatches(
  source: string,
  guards: Guard[],
  byteLimit: number,
  ledger: ViewLedger,
  parse: typeof fromMarkdown
): string {
  const chunks = new MarkdownChunks();
  let cursor = 0;
  let nextGuard = 0;
  while (cursor < source.length) {
    ledger.spend('chunks');
    let target = TARGET;
    for (;;) {
      // Greedily fill the target with whole messages. If the next single
      // group is larger, it may use the full per-parser limit, never more.
      while (nextGuard + 1 < guards.length && guards[nextGuard + 1].end <= cursor + target) {
        nextGuard++;
      }
      const guard = source.length <= cursor + target ? undefined : guards[nextGuard];
      const end = guard?.end ?? source.length;
      if (end <= cursor || end - cursor > MARKDOWN_WORK_LIMITS.parseLength) fail();
      const unit = source.slice(cursor, end);
      ledger.spend('scans', unit.length); // Edits assembly/byte admission.
      const out = finalizeInertUnit(
        unit,
        new UnitBudget(ledger),
        parse,
        byteLimit,
        guard && { text: MESSAGE_BOUNDARY_MARKER, offset: guard.start - cursor }
      );
      if (out !== null) {
        ledger.append(out, chunks);
        cursor = end;
        nextGuard++;
        break;
      }
      // An opaque guard is not a cut. Keep the original cursor and input
      // state, extend through more messages, or reject the entire view.
      ledger.spend('retries');
      if (end - cursor >= MARKDOWN_WORK_LIMITS.parseLength) fail();
      nextGuard++;
      target = Math.min(MARKDOWN_WORK_LIMITS.parseLength, Math.max(target * 2, end - cursor + 1));
    }
  }
  return chunks.toString();
}

/**
 * Small / non-declared inputs use the original whole-body semantics. The
 * complete source is scanned for physical candidates before any batching.
 */
export function finalizeOrdinaryInertBody(
  source: string,
  expectedMessages: number,
  options: InertCodeBlocksOptions = {}
): string {
  try {
    if (
      source.length <= MARKDOWN_WORK_LIMITS.parseLength ||
      !source.startsWith(MESSAGE_BOUNDARY_FORMAT_MARKER)
    )
      return makeTaggedCodeBlocksInert(source, options);
    const byteLimit = admittedOutputLimit(options);
    admitInertSource(source, byteLimit);
    const ledger = new ViewLedger(byteLimit);
    ledger.spend('scans', source.length); // UTF-8 admission.
    if (!hasPhysicalInertCandidate(source, new UnitBudget(ledger))) return source;
    const guards = collectGuards(source, expectedMessages, ledger);
    return certifiedBatches(source, guards, byteLimit, ledger, options.parse ?? fromMarkdown);
  } catch {
    fail();
  }
}
