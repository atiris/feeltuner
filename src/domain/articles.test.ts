import { describe, expect, it } from 'vitest';
import { matchArticles, type ArticleInput } from './articles';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const kids = { code: 'kids-frustration', activation: { concepts: ['frustration'], areas: ['kids'], keywords: ['tantrum'] } };
const input = (over: Partial<ArticleInput> = {}): ArticleInput => ({
  conceptIds: ['frustration'],
  families: [],
  areas: ['kids'],
  kind: 'mind',
  district: null,
  note: '',
  weekAreas: [],
  ...over,
});

describe('matchArticles', () => {
  it('offers the best match above the threshold', () => {
    expect(matchArticles(input(), [kids], [], NOW)).toBe('kids-frustration');
  });
  it('offers nothing for a weak match', () => {
    expect(matchArticles(input({ conceptIds: ['joy'], areas: [], note: 'tantrum' }), [kids], [], NOW)).toBeUndefined();
  });
  it('is quiet for 14 days after an offer', () => {
    const trace = [{ code: 'kids-frustration', time: NOW - 3 * DAY, dismissed: false }];
    expect(matchArticles(input(), [kids], trace, NOW)).toBeUndefined();
    expect(matchArticles(input(), [kids], [{ ...trace[0]!, time: NOW - 15 * DAY }], NOW)).toBe('kids-frustration');
  });
  it('stops after two dismissals', () => {
    const old = (n: number) => ({ code: 'kids-frustration', time: NOW - (20 + n * 20) * DAY, dismissed: true });
    expect(matchArticles(input(), [kids], [old(0)], NOW)).toBe('kids-frustration');
    expect(matchArticles(input(), [kids], [old(0), old(1)], NOW)).toBeUndefined();
  });
});
