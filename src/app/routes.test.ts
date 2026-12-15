import { describe, expect, it } from 'vitest';
import { helpTopic, parseHash } from './routes';

describe('parseHash', () => {
  it('maps hashes to known routes and falls back to home', () => {
    expect(parseHash('')).toBe('');
    expect(parseHash('#/')).toBe('');
    expect(parseHash('#/tune')).toBe('tune');
    expect(parseHash('#/settings?x=1')).toBe('settings');
    expect(parseHash('#/nope')).toBe('');
  });

  it('reads the help topic only on the help route', () => {
    expect(parseHash('#/help/city')).toBe('help');
    expect(helpTopic('#/help/city')).toBe('city');
    expect(helpTopic('#/help')).toBe('');
    expect(helpTopic('#/city/help')).toBe('');
  });
});
