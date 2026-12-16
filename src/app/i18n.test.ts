import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';
import { detectLang, pluralForm, resolveLang } from './i18n.svelte';

describe('locales', () => {
  it('have identical keys', () => {
    expect(Object.keys(sk).sort()).toEqual(Object.keys(en).sort());
  });

  it('have no empty strings', () => {
    for (const cat of [en, sk]) {
      for (const v of Object.values(cat)) expect(v.trim()).not.toBe('');
    }
  });
});

describe('language detection', () => {
  it('picks the first supported browser language', () => {
    expect(detectLang(['de-DE', 'sk-SK', 'en'])).toBe('sk');
    expect(detectLang(['en-GB'])).toBe('en');
  });

  it('falls back to English', () => {
    expect(detectLang(['de', 'fr'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });

  it('lets an explicit setting win', () => {
    expect(resolveLang('en', ['sk'])).toBe('en');
    expect(resolveLang('auto', ['sk'])).toBe('sk');
  });
});

describe('plural forms', () => {
  it('gives Slovak a few form for 2 to 4 and English only one and other', () => {
    expect(pluralForm('sk', 1)).toBe('one');
    expect(pluralForm('sk', 4)).toBe('few');
    expect(pluralForm('sk', 5)).toBe('other');
    expect(pluralForm('en', 1)).toBe('one');
    expect(pluralForm('en', 3)).toBe('other');
  });
});
