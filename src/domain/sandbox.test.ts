import { describe, expect, it } from 'vitest';
import { ShakeDetector, blendCard, blendIdOf, trayConcepts } from './sandbox';

describe('trayConcepts', () => {
  it('filters by family and keeps kids to core concepts', () => {
    const all = trayConcepts(null, 'adult');
    expect(trayConcepts('calm', 'adult').every((c) => c.family === 'calm')).toBe(true);
    const kids = trayConcepts(null, 'kid');
    expect(kids.length).toBeLessThan(all.length);
    expect(kids.every((c) => c.level === 'core')).toBe(true);
  });
});

describe('blendCard', () => {
  it('finds a curated pair in either order', () => {
    expect(blendCard(['fear', 'joy']).curated.map((b) => b.id)).toEqual(['stage_fright']);
    expect(blendIdOf(['joy', 'fear'])).toBe('stage_fright');
  });

  it('shows an uncurated pair as plain feelings and finds curated pairs inside three', () => {
    expect(blendCard(['joy', 'anger']).curated).toEqual([]);
    expect(blendCard(['joy', 'fear', 'sadness']).curated.map((b) => b.id).sort()).toEqual(['bittersweet', 'stage_fright']);
    expect(blendIdOf(['joy', 'fear', 'sadness'])).toBeUndefined();
  });
});

describe('ShakeDetector', () => {
  it('needs several hard jolts close together', () => {
    const d = new ShakeDetector();
    expect(d.push(0, 1, 1, 1)).toBe(false);
    expect(d.push(100, 20, 0, 0)).toBe(false);
    expect(d.push(200, 0, 20, 0)).toBe(false);
    expect(d.push(300, 0, 0, 20)).toBe(false);
    expect(d.push(400, 20, 0, 0)).toBe(true);
  });

  it('forgets slow jolts', () => {
    const d = new ShakeDetector();
    for (let i = 0; i < 6; i++) expect(d.push(i * 1000, 25, 0, 0)).toBe(false);
  });
});
