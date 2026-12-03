import { describe, expect, it } from 'vitest';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { conversationToNote } from '../../src/content/markdown';
import { ordinaryReadingTemplate } from '../../src/content/ordinary-reading-template';
import { generatedQuoteAuthority } from '../../src/content/generated-quote-authority';
import { DEFAULT_SYNC_SETTINGS } from '../../src/lib/settings-schema';
import { generateNoteContent } from '../../src/lib/note-generator';
import {
  MESSAGE_BOUNDARY_MARKER as MARK,
  MESSAGE_BOUNDARY_FORMAT_MARKER as FORMAT,
} from '../../src/lib/message-counter';
import { MARKDOWN_WORK_LIMITS } from '../../src/shared/markdown-work-budget';
import {
  InertCodeBlocksError,
  makeTaggedCodeBlocksInert,
} from '../../src/shared/inert-code-blocks';
import { finalizeOrdinaryInertBody, INERT_BATCH_LIMITS } from '../../src/lib/inert-message-batches';
import { flattenLargeCallouts } from '../../src/lib/callout-flatten';
import { resolveImagesToConfirmedPaths, stripImagePlaceholders } from '../../src/lib/image-output';
import type { ConversationData, ExtensionSettings, ExtractedImage } from '../../src/lib/types';

const settings: ExtensionSettings = {
  ...DEFAULT_SYNC_SETTINGS,
  obsidianApiKey: '',
  templateOptions: { ...DEFAULT_SYNC_SETTINGS.templateOptions, messageFormat: 'blockquote' },
};
const date = new Date(0);
const sample = '```sample\nsource 🦊\n```';
const filler = 'я'.repeat(735);
const count = 5960;
const data: ConversationData = {
  id: 'synthetic',
  title: 'Synthetic',
  source: 'chatgpt',
  url: '',
  extractedAt: date,
  metadata: {
    messageCount: count,
    userMessageCount: 0,
    assistantMessageCount: count,
    hasCodeBlocks: true,
  },
  messages: Array.from({ length: count }, (_, index) => ({
    id: String(index),
    index,
    role: 'assistant',
    contentFormat: 'markdown',
    content:
      index % 1000 === 0
        ? [sample, '> nested', '![example](https://example.invalid/image)', FORMAT, MARK].join('\n')
        : filler,
  })),
};

describe('large authored ordinary reading export', () => {
  it('renders 5960 messages with sparse tagged blocks at the real blockquote settings', () => {
    const note = conversationToNote(data, ordinaryReadingTemplate(settings), date);
    expect(note.body.length).toBeGreaterThan(MARKDOWN_WORK_LIMITS.parseLength);
    expect(note.body.match(/^> ```sample$/gm)).toHaveLength(6);
    expect(note.body).not.toContain('> > nested');
    expect(note.body).not.toContain('![example]');
    expect(note.body.split(MARK).length - 1).toBe(count);
    const output = generateNoteContent(note, settings);
    expect(output.match(/^> ~~~\n> ```sample\n> source 🦊\n> ```\n> ~~~$/gm)).toHaveLength(6);
    const canonicalBody = output.slice(output.indexOf(FORMAT));
    const lengths: number[] = [];
    const parse: typeof fromMarkdown = value => {
      lengths.push(String(value).length);
      return fromMarkdown(value);
    };
    expect(finalizeOrdinaryInertBody(canonicalBody, count, { parse })).toBe(canonicalBody);
    expect(lengths.length).toBeGreaterThan(1);
    expect(lengths.length).toBeLessThan(40);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(MARKDOWN_WORK_LIMITS.parseLength);
    expect(lengths.reduce((sum, length) => sum + length, 0)).toBeLessThan(
      INERT_BATCH_LIMITS.parserInput
    );
    // Check the actual destination transformations before the shared final sink.
    expect(stripImagePlaceholders(note.body)).toBe(note.body);
    expect(flattenLargeCallouts(note.body, 200)).toBe(note.body);
    for (const changed of [
      { messageBoundaryFormat: undefined },
      { frontmatter: { ...note.frontmatter, type: 'deep-research' } },
    ]) {
      expect(() => generateNoteContent({ ...note, ...changed }, settings)).toThrow(
        InertCodeBlocksError
      );
    }
  }, 120_000); // Real multi-megabyte composition and two full proofs under V8 coverage.

  it('retains legacy upstream bytes for opt-out and append-enabled settings', () => {
    const disabled = { ...settings, enableInertCodeBlocks: false };
    const note = conversationToNote(data, ordinaryReadingTemplate(disabled), date);
    expect(note.body.match(/^&gt; ```sample$/gm)).toHaveLength(6);
    expect(generateNoteContent(note, disabled).endsWith(note.body)).toBe(true);
    expect(ordinaryReadingTemplate({ ...settings, enableAppendMode: true })).toBe(
      settings.templateOptions
    );
    expect(ordinaryReadingTemplate(disabled)).toBe(settings.templateOptions);
    expect(() =>
      generateNoteContent(conversationToNote(data, ordinaryReadingTemplate(settings), date), {
        ...settings,
        enableAppendMode: true,
      })
    ).toThrow(InertCodeBlocksError);
  });

  it('retains fresh ordinary ownership before a destination crosses the parse threshold', () => {
    const small = {
      ...data,
      metadata: {
        ...data.metadata,
        messageCount: 1,
        assistantMessageCount: 1,
      },
      messages: data.messages.slice(0, 1),
    };
    const note = conversationToNote(small, ordinaryReadingTemplate(settings), date);
    expect(note.body.length).toBeLessThan(MARKDOWN_WORK_LIMITS.parseLength);
    expect(note.messageBoundaryFormat).toBe('v1');

    const placeholder = '![image](g2o-image://img-1)';
    const fixed = [FORMAT, MARK, sample, placeholder, MARK, 'tail'].join('\n\n');
    const target = MARKDOWN_WORK_LIMITS.parseLength - 20;
    const remaining = target - fixed.length;
    const lines: string[] = [];
    let rest = remaining;
    while (rest > 0) {
      const length = Math.min(60_000, rest);
      lines.push('x'.repeat(length));
      rest -= length + (rest > length ? 1 : 0);
    }
    const source = [FORMAT, MARK, sample, placeholder, MARK, lines.join('\n')].join('\n\n');
    expect(source.length).toBeLessThan(MARKDOWN_WORK_LIMITS.parseLength);
    const image: ExtractedImage = {
      id: 'img-1',
      mimeType: 'image/png',
      data: 'UE5H',
      alt: 'image',
    };
    const expanded = resolveImagesToConfirmedPaths(
      source,
      [image],
      new Map([['img-1', `_liska-assets/v1/${'a'.repeat(64)}.png`]])
    ).body;
    expect(expanded.length).toBeGreaterThan(MARKDOWN_WORK_LIMITS.parseLength);
    const generated = generateNoteContent(
      {
        ...note,
        body: expanded,
        frontmatter: { ...note.frontmatter, message_count: 2 },
      },
      settings
    );
    expect(generated).toContain('```sample');
    const selectedBranch = generateNoteContent(
      {
        ...note,
        body: expanded,
        frontmatter: {
          ...note.frontmatter,
          message_count: 2,
          presentation_mode: 'selected-branch',
        },
      },
      settings
    );
    expect(selectedBranch).toContain('presentation_mode: selected-branch');
  }, 120_000);

  it.each(['callout', 'plain'] as const)(
    'retains only emitted quote prefixes for %s',
    messageFormat => {
      const render = {
        ...settings,
        templateOptions: { ...settings.templateOptions, messageFormat },
      };
      const note = conversationToNote(data, ordinaryReadingTemplate(render), date);
      const first = note.body.slice(
        note.body.indexOf(MARK) + MARK.length,
        note.body.indexOf(MARK, note.body.indexOf(MARK) + MARK.length)
      );
      const content = makeTaggedCodeBlocksInert(first);
      expect(
        content.includes(messageFormat === 'callout' ? '> ~~~\n> ```sample' : '~~~\n```sample')
      ).toBe(true);
    }
  );

  it('ignores stale emitter coordinates and requires an owned v1 message region', () => {
    const prefix = FORMAT + '\n\n' + MARK + '\n\n';
    const run = '> ```sample\n> > nested\n> ```';
    const source = prefix + run + '\n' + 'x'.repeat(MARKDOWN_WORK_LIMITS.parseLength);
    const marker = FORMAT.length + 2;
    const html = new Map([
      [0, FORMAT.length],
      [marker, marker + MARK.length],
    ]);
    const span = { start: prefix.length, end: prefix.length + run.length };
    expect(generatedQuoteAuthority(source, [span], html)(span.start)).toBe(true);
    expect(generatedQuoteAuthority(source, [span], html)(source.indexOf('> nested'))).toBe(false);
    expect(generatedQuoteAuthority(source, [span], new Map())(span.start)).toBe(false);
    expect(
      generatedQuoteAuthority(source, [{ ...span, start: span.start + 1 }], html)(span.start)
    ).toBe(false);
    expect(
      generatedQuoteAuthority(source.replace('> > nested', 'a > nested'), [span], html)(span.start)
    ).toBe(false);
    expect(
      generatedQuoteAuthority(source.replace(MARK, 'x' + MARK), [span], html)(span.start)
    ).toBe(false);
  });
});
