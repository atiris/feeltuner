import { describe, expect, it } from 'vitest';
import { filterConcepts, toggleFilter } from './filter';
import { tierOf } from './model';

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

  it('lets an ambiguous feeling fit all three tones', () => {
    const fits = (id: string) => (['pleasant', 'ambiguous', 'unpleasant'] as const).filter((t) => filterConcepts([t], 'adult').some((c) => c.id === id));
    expect(fits('surprise')).toEqual(['pleasant', 'ambiguous', 'unpleasant']);
    expect(fits('joy')).toEqual(['pleasant']);
    expect(fits('fear')).toEqual(['unpleasant']);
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
