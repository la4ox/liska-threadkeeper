import { describe, expect, it, vi } from 'vitest';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { finalizeOrdinaryInertBody, INERT_BATCH_LIMITS } from '../../src/lib/inert-message-batches';
import {
  MESSAGE_BOUNDARY_FORMAT_MARKER as FORMAT,
  MESSAGE_BOUNDARY_MARKER as MARK,
} from '../../src/lib/message-counter';
import { utf8ByteLength } from '../../src/shared/byte-size';
import {
  finalizeInertUnit,
  InertCodeBlocksError,
  makeTaggedCodeBlocksInert,
} from '../../src/shared/inert-code-blocks';
import { MARKDOWN_WORK_LIMITS, MarkdownWorkBudget } from '../../src/shared/markdown-work-budget';
import { MAX_CONTENT_SIZE } from '../../src/shared/content-limits';
import { stripImagePlaceholders } from '../../src/lib/image-output';
import { flattenLargeCallouts } from '../../src/lib/callout-flatten';

const body = (messages: string[], eol = '\n') =>
  [FORMAT, ...messages.flatMap(message => [MARK, message])].join(eol + eol);
const pad = ('x'.repeat(60_000) + '\n').repeat(8);
const tag = '```sample\n🦊\n```';
const wrapped = '~~~\n' + tag + '\n~~~';
const fixture = () => body([...Array<string>(9).fill(pad), tag]);

describe('certified ordinary inert units', () => {
  it('rejects partial UTF-16 ranges and roots that do not cover the entire parser unit', () => {
    for (const alter of ['split-start', 'split-end', 'partial-root'] as const) {
      const parse: typeof fromMarkdown = value => {
        const root = fromMarkdown(value);
        const half = String(value).indexOf('🦊') + 1;
        if (alter === 'partial-root') root.position!.end.offset = String(value).length - 1;
        else if (alter === 'split-start') root.children[0].position!.start.offset = half;
        else root.children[0].position!.end.offset = half;
        return root;
      };
      expect(() => makeTaggedCodeBlocksInert(tag, { parse })).toThrow(InertCodeBlocksError);
    }
  });
  it.each(['\n', '\r', '\r\n'])(
    'has exact block-level guard and physical line proofs (%j)',
    eol => {
      const source = [tag.replaceAll('\n', eol), '', MARK, '', ''].join(eol);
      expect(
        finalizeInertUnit(source, new MarkdownWorkBudget(), fromMarkdown, MAX_CONTENT_SIZE, {
          text: MARK,
          offset: source.indexOf(MARK),
        })
      ).toBe(source.replace(tag.replaceAll('\n', eol), wrapped.replaceAll('\n', eol)));
      for (const opener of ['~~~', '```sample', '<!--open', '<pre>']) {
        const hidden = [opener, '', MARK, '', ''].join(eol);
        expect(
          finalizeInertUnit(hidden, new MarkdownWorkBudget(), fromMarkdown, MAX_CONTENT_SIZE, {
            text: MARK,
            offset: hidden.indexOf(MARK),
          })
        ).toBeNull();
      }
      for (const prefix of ['> ', '- ', ' ', 'prose ']) {
        const nested = prefix + MARK + eol;
        expect(
          finalizeInertUnit(nested, new MarkdownWorkBudget(), fromMarkdown, MAX_CONTENT_SIZE, {
            text: MARK,
            offset: prefix.length,
          })
        ).toBeNull();
      }
    }
  );

  it('revalidates the direct guard after edits; parser exceptions never supply a seam', () => {
    const source = tag + '\n\n' + MARK + '\n\n';
    let calls = 0;
    const parse: typeof fromMarkdown = value => {
      const tree = fromMarkdown(value);
      if (++calls === 2) tree.children.pop();
      return tree;
    };
    expect(
      finalizeInertUnit(source, new MarkdownWorkBudget(), parse, MAX_CONTENT_SIZE, {
        text: MARK,
        offset: source.indexOf(MARK),
      })
    ).toBeNull();
    expect(calls).toBe(2);
  });

  it('never resets a spanning literal at a hidden guard; retries against the original cursor', () => {
    const source = body([
      '~~~~\n' + pad,
      '```sample\nvisible\n```\n~~~~',
      ...Array<string>(8).fill(pad),
      tag,
    ]);
    expect(finalizeOrdinaryInertBody(source, 11)).toBe(source.slice(0, -tag.length) + wrapped);
  });

  it('proves actual offsets after image placeholder neutralization and Obsidian quote flattening', () => {
    const quoted = '> ' + tag.replaceAll('\n', '\n> ');
    const original = body([
      '![image](g2o-image://missing)\n\n' + quoted,
      ...Array<string>(9).fill(pad),
    ]);
    const stripped = stripImagePlaceholders(original);
    // The independent image policy deactivates (rather than deletes) a
    // placeholder when its own whole-body parse cannot certify the context.
    expect(stripped.includes('&#33;&#91;image](g2o-image://missing)')).toBe(true);
    const flat = flattenLargeCallouts(stripped, 2);
    expect(flat.includes(quoted)).toBe(false);
    expect(finalizeOrdinaryInertBody(flat, 10) === flat.replace(tag, wrapped)).toBe(true);
  });

  it('refuses a candidate just beyond a valid seam and a single oversized atom', () => {
    expect(() =>
      finalizeOrdinaryInertBody(body([pad, 'mid ```sample', ...Array<string>(8).fill(pad)]), 10)
    ).toThrow(InertCodeBlocksError);
    expect(() => finalizeOrdinaryInertBody(body([pad.repeat(9) + tag]), 1)).toThrow(
      InertCodeBlocksError
    );
  });

  it('rejects forged, missing, duplicate, indented or trailing markers on candidate-bearing large views', () => {
    const source = fixture();
    const parse = vi.fn(() => {
      throw new Error('invalid source reached parser');
    });
    for (const invalid of [
      source.replace(MARK, ' ' + MARK),
      source.replace(MARK, MARK + ' '),
      source.replace(MARK, MARK + '\n\n' + MARK),
      source.replace(MARK, FORMAT),
      source.replace(MARK, ''),
      source + '\n\n' + MARK,
      source
        .replace(MARK, MARK + '\n\n' + MARK)
        .replace('\n\n' + MARK + '\n\n' + tag, '\n\n' + tag),
    ])
      expect(() => finalizeOrdinaryInertBody(invalid, 10, { parse })).toThrow(InertCodeBlocksError);
    expect(() =>
      finalizeOrdinaryInertBody(source, INERT_BATCH_LIMITS.markers + 1, { parse })
    ).toThrow(InertCodeBlocksError);
    expect(parse).not.toHaveBeenCalled();
  });

  it('charges aggregate multibyte output, including expansion, across units', () => {
    const source = fixture();
    const bytes = utf8ByteLength(source);
    expect(() => finalizeOrdinaryInertBody(source, 10, { maxOutputBytes: bytes + 7 })).toThrow(
      InertCodeBlocksError
    );
    expect(finalizeOrdinaryInertBody(source, 10, { maxOutputBytes: bytes + 8 })).toBe(
      source.replace(tag, wrapped)
    );
  }, 120_000);

  it('refuses the ninth hidden guard across otherwise successful units', () => {
    const source = body([...Array<string>(40).fill(pad), tag]);
    let calls = 0;
    const parse: typeof fromMarkdown = value => {
      const tree = fromMarkdown(value);
      if (++calls % 2) tree.children.pop();
      return tree;
    };
    expect(() => finalizeOrdinaryInertBody(source, 41, { parse })).toThrow(InertCodeBlocksError);
    expect(calls).toBe(2 * INERT_BATCH_LIMITS.retries + 1);
  }, 120_000);

  it('admits a near-32 MiB UTF-8 aggregate without allocating a full-view syntax tree', () => {
    const payload = ('猫'.repeat(45_000) + '\n').repeat(8);
    const source = body([...Array<string>(31).fill(payload), tag]);
    expect(utf8ByteLength(source)).toBeGreaterThan(MAX_CONTENT_SIZE - 128_000);
    expect(utf8ByteLength(source) + 8).toBeLessThan(MAX_CONTENT_SIZE);
    expect(finalizeOrdinaryInertBody(source, 32)).toBe(source.replace(tag, wrapped));
  }, 120_000);

  it('bounded inputs remain differential-equal; large markerless candidates remain fixed failures', () => {
    const small = body([tag, '> ' + tag.replaceAll('\n', '\n> '), '~~~\n' + tag + '\n~~~']);
    expect(finalizeOrdinaryInertBody(small, 3)).toBe(makeTaggedCodeBlocksInert(small));
    expect(() => finalizeOrdinaryInertBody(pad.repeat(9) + tag, 9)).toThrow(InertCodeBlocksError);
    const candidateFree = body([pad.repeat(9)]);
    const parse = vi.fn(() => {
      throw new Error();
    });
    expect(finalizeOrdinaryInertBody(candidateFree, 1, { parse })).toBe(candidateFree);
    expect(parse).not.toHaveBeenCalled();
  });
});
