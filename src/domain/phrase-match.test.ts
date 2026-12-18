import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';
import { MAX_CANDIDATES, MAX_HITS, matchPhrase, phraseCandidates, phraseKey, rankPhrase, type PhraseOptions, type TextOf } from './phrase-match';

const of =
  (catalog: Record<string, string>): TextOf =>
  (key) =>
    catalog[key];
const EN = of(en);
const SK = of(sk);
const ALL: PhraseOptions = { audience: 'adult', kinds: ['concept', 'need', 'relneed'] };
const keys = (phrase: string, text: TextOf, opts = ALL): string[] => matchPhrase(phrase, text, opts).map(phraseKey);

describe('matchPhrase', () => {
  it.each([
    ['en', 'I need my partner to be romantic', EN],
    ['sk', 'Potrebujem, aby bol môj partner romantický', SK],
    ['sk without accents', 'potrebujem aby bol moj partner romanticky', SK],
  ])("finds the owner's example (%s): romance first, the feelings behind it", (_, phrase, text) => {
    const found = keys(phrase, text);
    expect(found[0]).toBe('relneed.romance');
    expect(found).toEqual(expect.arrayContaining(['longing', 'felt_overlooked']));
    expect(found.length).toBeLessThanOrEqual(MAX_HITS);
  });

  it.each([
    ['en', 'I feel invisible at work', EN, 'felt_overlooked'],
    ['sk', 'cítim sa osamelý', SK, 'loneliness'],
    ['en', 'I just want a hug', EN, 'need.touch'],
    ['sk', 'potrebujem objatie od manžela', SK, 'relneed.touch'],
    ['sk', 'chcem mať chvíľu pokoj a ticho', SK, 'need.space'],
  ])('finds a single word (%s): %s', (_, phrase, text, id) => {
    expect(keys(phrase, text)).toContain(id);
  });

  it('finds a word by its start', () => {
    expect(keys('smut', SK)).toContain('sadness');
    expect(keys('afr', EN)).toContain('fear');
  });

  it('finds only the feelings the filter lets through', () => {
    const only = new Set(['worry_for']);
    expect(keys('strach', SK, { audience: 'adult', kinds: ['concept'], only })).toEqual(['worry_for']);
    expect(phraseCandidates(rankPhrase('strach', SK, { audience: 'adult', kinds: ['concept'], only }), { audience: 'adult', kinds: ['concept'], only })).toEqual([
      { kind: 'concept', id: 'worry_for' },
    ]);
  });

  it('a partner word puts the relationship need above the general one', () => {
    expect(keys('I want a hug', EN).indexOf('need.touch')).toBeLessThan(keys('I want a hug', EN).indexOf('relneed.touch'));
    const partner = keys('I want a hug from my husband', EN);
    expect(partner.indexOf('relneed.touch')).toBeLessThan(partner.indexOf('need.touch'));
  });

  it('gives nothing for empty or stopword-only phrases, and keeps to the kinds and audience asked', () => {
    expect(matchPhrase('', EN, ALL)).toEqual([]);
    expect(matchPhrase('I need my', EN, ALL)).toEqual([]);
    const kid = matchPhrase('I miss my grandma and need a hug', EN, { audience: 'kid', kinds: ['concept'] });
    expect(kid.every((h) => h.kind === 'concept')).toBe(true);
    expect(kid.map((h) => h.id)).toContain('longing');
    expect(keys('I need my partner to be romantic', EN, { audience: 'kid', kinds: ['concept'] })).not.toContain('relneed.romance');
  });
});

describe('phraseCandidates', () => {
  it('lists the word hits first, then the basic feelings and the needs, at most 40 and once each', () => {
    const ranked = rankPhrase('I need my partner to be romantic', EN, ALL);
    const list = phraseCandidates(ranked, ALL).map(phraseKey);
    expect(list[0]).toBe('relneed.romance');
    expect(list.length).toBeLessThanOrEqual(MAX_CANDIDATES);
    expect(new Set(list).size).toBe(list.length);
    expect(list).toEqual(expect.arrayContaining(['need.space', 'relneed.fun', 'out_of_sorts', 'joy']));
  });

  it('keeps every basic feeling even when many words match', () => {
    const ranked = rankPhrase('sad angry scared alone tired hurt hug help time talk fair fun', EN, ALL);
    expect(ranked.length).toBeGreaterThan(20);
    const list = phraseCandidates(ranked, ALL).map(phraseKey);
    expect(list.length).toBeLessThanOrEqual(MAX_CANDIDATES);
    expect(list).toEqual(expect.arrayContaining(['joy', 'calm', 'in_between', 'out_of_sorts', 'sadness', 'fear', 'anger', 'disgust']));
  });
});
