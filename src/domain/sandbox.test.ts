import { describe, expect, it } from 'vitest';
import { blendCard } from './sandbox';

describe('blendCard', () => {
  it('finds a curated pair in either order', () => {
    expect(blendCard(['fear', 'joy']).curated.map((b) => b.id)).toEqual(['stage_fright']);
    expect(blendCard(['joy', 'fear']).curated.map((b) => b.id)).toEqual(['stage_fright']);
  });

  it('shows an uncurated pair as plain feelings and finds curated pairs inside three', () => {
    expect(blendCard(['joy', 'anger']).curated).toEqual([]);
    expect(blendCard(['joy', 'fear', 'sadness']).curated.map((b) => b.id).sort()).toEqual(['bittersweet', 'stage_fright']);
  });
});
