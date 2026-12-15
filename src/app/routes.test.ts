import { describe, expect, it } from 'vitest';
import { parseHash } from './routes';

describe('parseHash', () => {
  it('maps hashes to known routes and falls back to home', () => {
    expect(parseHash('')).toBe('');
    expect(parseHash('#/')).toBe('');
    expect(parseHash('#/tune')).toBe('tune');
    expect(parseHash('#/settings?x=1')).toBe('settings');
    expect(parseHash('#/nope')).toBe('');
  });
});
