import { describe, expect, it } from 'vitest';
import { readReturn } from './first-run.svelte';

describe('readReturn', () => {
  it('reads the account made on the portal', () => {
    expect(readReturn('?registered=%20mira%20')).toEqual({ kind: 'signin', name: 'mira' });
  });
  it('reads a registration that made no account', () => {
    expect(readReturn('?registration=cancelled')).toEqual({ kind: 'failed' });
    expect(readReturn('?registered=')).toEqual({ kind: 'failed' });
  });
  it('ignores an address without a return', () => {
    expect(readReturn('')).toBeNull();
    expect(readReturn('?other=1')).toBeNull();
  });
});
