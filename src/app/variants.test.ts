import { describe, expect, it } from 'vitest';
import { variantInstruction } from './variants.svelte';

describe('variantInstruction', () => {
  it('names each area with its look and verdict in one Slovak line', () => {
    expect(
      variantInstruction({ backdrop: 'B', misty: 'A', menu: 'C' }, { backdrop: 'happy', misty: 'more', menu: 'happy' }),
    ).toBe('Varianty: pozadie B (spokojný), Misty A (ďalšie varianty), menu C (spokojný)');
  });
});
