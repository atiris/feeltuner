import { describe, expect, it } from 'vitest';
import { basicIds, model } from '../domain/model';
import { faceOf } from './face';

describe('kids faces', () => {
  const core = model.concepts.filter((c) => basicIds('kid').includes(c.id) || c.id === 'worry');
  const face = (id: string) => {
    const c = core.find((x) => x.id === id)!;
    return faceOf(c.family, c.valence / 2);
  };

  it('gives every basic feeling its own expression', () => {
    const keys = core.map((c) => JSON.stringify(faceOf(c.family, c.valence / 2)));
    expect(core.length).toBe(9);
    expect(new Set(keys).size).toBe(core.length);
  });

  it('reads the family in the features', () => {
    expect(face('fear')).toMatchObject({ eyes: 'wide', open: true });
    expect(face('worry')).toMatchObject({ eyes: 'wide', open: false });
    expect(face('anger').brows).not.toBeNull();
    expect(face('calm').eyes).toBe('closed');
    expect(face('out_of_sorts').mouth).not.toBe(face('sadness').mouth);
    expect(face('joy')).toMatchObject({ eyes: 'dot', brows: null, open: false });
  });
});
