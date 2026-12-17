import { describe, expect, it } from 'vitest';
import { helpTopic, journalHref, journalTab, newHref, newKind, parkDue, parseHash, settingsHref, settingsSection, shortcutRoute } from './routes';

describe('compass route', () => {
  it('is a route', () => {
    expect(parseHash('#/compass')).toBe('compass');
  });
});

describe('new route', () => {
  it('is a route and names the record type', () => {
    expect(parseHash('#/new')).toBe('new');
    expect(parseHash('#/new/body')).toBe('new');
    expect(newKind('#/new/body')).toBe('body');
    expect(newKind('#/new')).toBe('');
    expect(newKind('#/journal/body')).toBe('');
    expect(newHref('body')).toBe('#/new/body');
    expect(newHref()).toBe('#/new');
  });
});

describe('park route', () => {
  it('is a route and tells the due filter apart', () => {
    expect(parseHash('#/park')).toBe('park');
    expect(parseHash('#/park/due')).toBe('park');
    expect(parkDue('#/park/due')).toBe(true);
    expect(parkDue('#/park')).toBe(false);
    expect(parkDue('#/journal/due')).toBe(false);
  });
});

describe('shortcutRoute', () => {
  const key = (k: string, mod: Partial<KeyboardEvent> = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...mod });
  it('maps the letter keys to views, in either case; N is the composer, no view', () => {
    expect(shortcutRoute(key('n'))).toBeNull();
    expect(shortcutRoute(key('J'))).toBe('journal');
    expect(shortcutRoute(key('m'))).toBe('me');
  });
  it('ignores other keys and any modifier', () => {
    expect(shortcutRoute(key('x'))).toBeNull();
    expect(shortcutRoute(key('c'))).toBeNull();
    expect(shortcutRoute(key('Escape'))).toBeNull();
    expect(shortcutRoute(key('m', { ctrlKey: true }))).toBeNull();
    expect(shortcutRoute(key('j', { metaKey: true }))).toBeNull();
  });
});

describe('parseHash', () => {
  it('maps hashes to known routes and falls back to home', () => {
    expect(parseHash('')).toBe('');
    expect(parseHash('#/')).toBe('');
    expect(parseHash('#/settings?x=1')).toBe('settings');
    expect(parseHash('#/nope')).toBe('');
  });

  it('reads the help topic only on the help route', () => {
    expect(parseHash('#/help/city')).toBe('help');
    expect(helpTopic('#/help/city')).toBe('city');
    expect(helpTopic('#/help')).toBe('');
    expect(helpTopic('#/city/help')).toBe('');
  });

  it('reads the journal tab only on the journal route', () => {
    expect(journalTab('#/journal')).toBe('entries');
    expect(journalTab('#/journal/stats')).toBe('stats');
    expect(journalTab('#/journal/city')).toBe('city');
    expect(journalTab('#/me/city')).toBe('entries');
    expect(journalHref('city')).toBe('#/journal/city');
    expect(journalHref('entries')).toBe('#/journal');
  });

  it('reads the settings section only on the settings route', () => {
    expect(parseHash('#/settings/language')).toBe('settings');
    expect(settingsSection('#/settings/language')).toBe('language');
    expect(settingsSection('#/settings')).toBeNull();
    expect(settingsSection('#/settings/nope')).toBeNull();
    expect(settingsSection('#/me/data')).toBeNull();
    expect(settingsHref('data')).toBe('#/settings/data');
    expect(settingsSection('#/settings/about')).toBe('about');
  });
});
