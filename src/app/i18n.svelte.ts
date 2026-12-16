import type en from '../content/locales/en.json';

export type Lang = 'en' | 'sk';
export type LangSetting = Lang | 'auto';
export type MessageKey = keyof typeof en;
type Catalog = Record<MessageKey, string>;

export const LANGS: readonly Lang[] = ['en', 'sk'];

/** Only the language in use is fetched; the other loads when it is chosen (both are precached for offline use). */
const loaders: Record<Lang, () => Promise<{ default: Catalog }>> = {
  en: () => import('../content/locales/en.json'),
  sk: () => import('../content/locales/sk.json'),
};
const catalogs: Partial<Record<Lang, Catalog>> = {};
let latest = 0;

/** First supported language in the browser's preference list, else English. */
export function detectLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0];
    const hit = LANGS.find((l) => l === base);
    if (hit) return hit;
  }
  return 'en';
}

export function resolveLang(setting: LangSetting, languages: readonly string[]): Lang {
  return setting === 'auto' ? detectLang(languages) : setting;
}

const state = $state<{ setting: LangSetting; lang: Lang }>({ setting: 'auto', lang: 'en' });

/** Loads the language the setting names, then switches to it; a later call wins over an earlier slow one. */
export async function applyLangSetting(setting: LangSetting): Promise<void> {
  const call = ++latest;
  const lang = resolveLang(setting, navigator.languages);
  catalogs[lang] ??= (await loaders[lang]()).default;
  if (call !== latest) return;
  state.setting = setting;
  state.lang = lang;
  document.documentElement.lang = lang;
}

export const langSetting = (): LangSetting => state.setting;
export const currentLang = (): Lang => state.lang;

export function t(key: MessageKey): string {
  return catalogs[state.lang]![key];
}

/** The plural form a count takes: English has one and other, Slovak adds few (2 to 4). */
export function pluralForm(lang: Lang, n: number): 'one' | 'few' | 'other' {
  const form = new Intl.PluralRules(lang).select(n);
  return form === 'one' || form === 'few' ? form : 'other';
}

/** A message with plural forms, keys `<base>.one|few|other`, with `{n}` replaced by the count. */
export function tn(base: string, n: number): string {
  const form = pluralForm(state.lang, n);
  return catalogs[state.lang]![`${base}.${form}` as MessageKey].replace('{n}', String(n));
}
