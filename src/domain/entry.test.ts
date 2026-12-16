import { describe, expect, it } from 'vitest';
import { blendOf, clampIntensity, cutText, moodOf } from './entry';
import { model } from './model';

describe('entry helpers', () => {
  it('clamps and rounds intensity to 1..5', () => {
    expect([0, 1.4, 2.6, 9, -3].map(clampIntensity)).toEqual([1, 1, 3, 5, 1]);
  });

  it('cuts a text without splitting an emoji', () => {
    expect(cutText('abc', 5)).toBe('abc');
    expect(cutText('a😀😀', 3)).toBe('a😀');
    expect(cutText('a😀😀', 4)).toBe('a😀');
    expect(cutText('a😀😀', 2)).toBe('a');
  });

  it('has no mood without a known feeling and leans to the strongest', () => {
    expect(moodOf([])).toBeNull();
    expect(moodOf([{ conceptId: 'nope', intensity: 3 }])).toBeNull();
    const calm = moodOf([{ conceptId: 'calm', intensity: 5 }])!;
    const mixed = moodOf([{ conceptId: 'calm', intensity: 5 }, { conceptId: 'anger', intensity: 1 }])!;
    expect(mixed.hue).toBe(calm.hue);
    expect(mixed.valence).toBeLessThan(calm.valence);
  });

  it('finds a blend in either order and none for an unknown pair', () => {
    const b = model.blends[0]!;
    expect(blendOf(b.pair[0], b.pair[1])).toBe(b);
    expect(blendOf(b.pair[1], b.pair[0])).toBe(b);
    expect(blendOf('calm', 'nope')).toBeUndefined();
  });
});
