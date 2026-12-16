import { describe, expect, it } from 'vitest';
import {
  OWN_TAGS_MAX,
  SOURCES_MAX,
  SOURCE_TAGS,
  cleanOwnTags,
  cleanSources,
  cycleSource,
  modelSources,
  ownTagOf,
  type Source,
} from './sources';

describe('cleanSources', () => {
  it('keeps valid tags and signs, one sign per tag', () => {
    const raw = [
      { tag: 'nature', sign: '+' },
      { tag: 'nature', sign: '-' },
      { tag: 'screens', sign: '-' },
      { tag: 'unknown_tag', sign: '+' },
      { tag: 'noise', sign: '*' },
      null,
      'x',
    ];
    expect(cleanSources(raw)).toEqual([
      { tag: 'nature', sign: '+' },
      { tag: 'screens', sign: '-' },
    ]);
  });

  it('keeps own tags with a cleaned name and caps the list', () => {
    expect(cleanSources([{ tag: ownTagOf('  tea   time '), sign: '+' }, { tag: 'own:', sign: '+' }])).toEqual([
      { tag: 'own:tea time', sign: '+' },
    ]);
    const many = SOURCE_TAGS.map((tag) => ({ tag, sign: '+' }));
    expect(cleanSources(many)).toHaveLength(SOURCES_MAX);
    expect(cleanSources('nope')).toEqual([]);
  });
});

describe('cleanOwnTags', () => {
  it('trims, cuts to 24, drops duplicates and caps at 20', () => {
    expect(cleanOwnTags([' a ', 'A', 'x'.repeat(40), '', 3])).toEqual(['a', 'x'.repeat(24)]);
    expect(cleanOwnTags(Array.from({ length: 30 }, (_, i) => `t${i}`))).toHaveLength(OWN_TAGS_MAX);
  });
});

describe('cycleSource', () => {
  it('goes off, plus, minus, off', () => {
    let s: Source[] = [];
    s = cycleSource(s, 'nature');
    expect(s).toEqual([{ tag: 'nature', sign: '+' }]);
    s = cycleSource(s, 'nature');
    expect(s).toEqual([{ tag: 'nature', sign: '-' }]);
    expect(cycleSource(s, 'nature')).toEqual([]);
  });

  it('refuses a ninth tag', () => {
    const full: Source[] = SOURCE_TAGS.slice(0, SOURCES_MAX).map((tag) => ({ tag, sign: '+' }));
    expect(cycleSource(full, SOURCE_TAGS[SOURCES_MAX]!)).toEqual(full);
  });
});

describe('modelSources', () => {
  it('never lets an own tag name through', () => {
    expect(modelSources([{ tag: ownTagOf('secret'), sign: '+' }, { tag: 'sun', sign: '-' }])).toEqual([{ tag: 'sun', sign: '-' }]);
  });
});
