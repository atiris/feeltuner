import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';
import { HELP_TOPICS, parseInline, parseMarkdown, searchHelp, titleOf, type HelpTopic } from './help';

const pagesOf = (cat: Record<string, string>): Record<HelpTopic, string> =>
  Object.fromEntries(HELP_TOPICS.map((t) => [t, cat[`help.${t}`]!])) as Record<HelpTopic, string>;

describe('parseInline', () => {
  it('reads article links with and without their own text', () => {
    expect(parseInline('see [[article:a-b]] or [[article:c|this]]')).toEqual([
      { kind: 'text', text: 'see ' },
      { kind: 'article', code: 'a-b', text: '' },
      { kind: 'text', text: ' or ' },
      { kind: 'article', code: 'c', text: 'this' },
    ]);
  });

  it('reads bold, italic and safe links; unsafe links become text', () => {
    expect(parseInline('a **b** *c* [d](#/help/city) [e](javascript:x) [f](https://x.org)')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'bold', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'italic', text: 'c' },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'd', href: '#/help/city' },
      { kind: 'text', text: ' ' },
      { kind: 'text', text: 'e' },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'f', href: 'https://x.org' },
    ]);
  });
});

describe('parseMarkdown', () => {
  it('builds headings, paragraphs and lists', () => {
    const blocks = parseMarkdown('# T\n\nOne\ntwo\n\n## H\n\n- a\n- b\n1. x\n\nEnd');
    expect(blocks.map((b) => b.kind)).toEqual(['h1', 'p', 'h2', 'ul', 'ol', 'p']);
    expect(blocks[3]).toMatchObject({ items: [[{ text: 'a' }], [{ text: 'b' }]] });
    expect(blocks[1]).toMatchObject({ inline: [{ text: 'One two' }] });
  });

  it('parses every help page of both languages', () => {
    for (const cat of [en, sk] as Record<string, string>[]) {
      for (const page of Object.values(pagesOf(cat))) {
        expect(parseMarkdown(page)[0]?.kind).toBe('h1');
      }
    }
  });
});

describe('searchHelp', () => {
  it('finds sections by every word, ignoring case and accents', () => {
    const hits = searchHelp('toxic positivity', pagesOf(en));
    expect(hits[0]).toMatchObject({ topic: 'what_now', heading: 'No toxic positivity' });
    expect(searchHelp('NEZABUDNI zzzz', pagesOf(sk))).toEqual([]);
    expect(searchHelp('  ', pagesOf(en))).toEqual([]);
    expect(searchHelp('štvrť', pagesOf(sk)).some((h) => h.topic === 'city')).toBe(true);
    expect(searchHelp('stvrt', pagesOf(sk)).some((h) => h.topic === 'city')).toBe(true);
  });

  it('every page has a title', () => {
    for (const page of Object.values(pagesOf(en))) expect(titleOf(page).length).toBeGreaterThan(2);
  });
});
