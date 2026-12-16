import { describe, expect, it } from 'vitest';
import { helpTopic, parseHash, shortcutRoute } from './routes';

describe('shortcutRoute', () => {
  const key = (k: string, mod: Partial<KeyboardEvent> = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...mod });
  it('maps the letter keys to views, in either case', () => {
    expect(shortcutRoute(key('t'))).toBe('tune');
    expect(shortcutRoute(key('Q'))).toBe('log');
    expect(shortcutRoute(key('j'))).toBe('journal');
    expect(shortcutRoute(key('c'))).toBe('city');
  });
  it('ignores other keys and any modifier', () => {
    expect(shortcutRoute(key('x'))).toBeNull();
    expect(shortcutRoute(key('Escape'))).toBeNull();
    expect(shortcutRoute(key('c', { ctrlKey: true }))).toBeNull();
    expect(shortcutRoute(key('t', { metaKey: true }))).toBeNull();
  });
});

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
