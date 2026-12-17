import { describe, expect, it } from 'vitest';
import { filterConcepts, toggleFilter } from './filter';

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
    expect(future.every((c) => c.valence < 0 && c.tags.time === 'future')).toBe(true);
  });

  it('keeps kids to the core feelings and lists the general ones last', () => {
    expect(filterConcepts(['pleasant'], 'kid').every((c) => c.level === 'core')).toBe(true);
    expect(filterConcepts(['pleasant'], 'adult').at(-1)!.level).toBe('core');
  });

  it('toggles a chip', () => {
    expect(toggleFilter(toggleFilter([], 'calm'), 'calm')).toEqual([]);
    expect(toggleFilter(['calm'], 'past')).toEqual(['calm', 'past']);
  });
});
