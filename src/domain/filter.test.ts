import { describe, expect, it } from 'vitest';
import { FILTER_GROUPS, filterConcepts, inGroupOrder, toggleFilter } from './filter';
import { model, tierOf } from './model';

describe('filter', () => {
  it('shows nothing without a chip', () => {
    expect(filterConcepts([], 'adult')).toEqual([]);
  });

  it('widens within a group and narrows across groups', () => {
    const unpleasant = filterConcepts(['unpleasant'], 'adult');
    const both = filterConcepts(['unpleasant', 'pleasant'], 'adult');
    const future = filterConcepts(['unpleasant', 'future'], 'adult');
    expect(both.length).toBeGreaterThan(unpleasant.length);
    expect(future.length).toBeGreaterThan(0);
    expect(future.length).toBeLessThan(unpleasant.length);
    expect(future.every((c) => (c.valence < 0 || c.ambiguous) && c.tags.time === 'future')).toBe(true);
  });

  it('lets an ambiguous feeling fit both tones', () => {
    const fits = (id: string) => (['pleasant', 'unpleasant'] as const).filter((t) => filterConcepts([t], 'adult').some((c) => c.id === id));
    expect(fits('surprise')).toEqual(['pleasant', 'unpleasant']);
    expect(fits('joy')).toEqual(['pleasant']);
    expect(fits('fear')).toEqual(['unpleasant']);
  });

  it('finds a fear for others with someone', () => {
    const ids = filterConcepts(['unpleasant', 'someone', 'others'], 'adult').map((c) => c.id);
    expect(ids).toContain('worry_for');
    expect(filterConcepts(['alone'], 'adult').map((c) => c.id)).not.toContain('worry_for');
  });

  it('gives every feeling a value in every filter group', () => {
    // Energy leaves the middle arousal out on purpose: neither calm nor tense.
    for (const g of FILTER_GROUPS.filter((x) => x.id !== 'energy')) {
      const hit = new Set(g.options.flatMap((o) => filterConcepts([o], 'adult').map((c) => c.id)));
      expect(model.concepts.filter((c) => !hit.has(c.id)).map((c) => c.id), g.id).toEqual([]);
    }
  });

  it('lists the chosen toggles in group order', () => {
    expect(inGroupOrder(['alone', 'calm', 'me'])).toEqual(['calm', 'me', 'alone']);
  });

  it('keeps kids to the basic and middle feelings and lists the general ones last', () => {
    expect(filterConcepts(['pleasant'], 'kid').every((c) => tierOf(c.id, 'kid') !== 'fine')).toBe(true);
    expect(tierOf(filterConcepts(['pleasant'], 'adult').at(-1)!.id, 'adult')).toBe('basic');
  });

  it('toggles a chip', () => {
    expect(toggleFilter(toggleFilter([], 'calm'), 'calm')).toEqual([]);
    expect(toggleFilter(['calm'], 'past')).toEqual(['calm', 'past']);
  });
});
