import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';

export type Lang = 'en' | 'sk';
export type LangSetting = Lang | 'auto';
export type MessageKey = keyof typeof en;

export const LANGS: readonly Lang[] = ['en', 'sk'];
const catalogs: Record<Lang, Record<MessageKey, string>> = { en, sk };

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

export function applyLangSetting(setting: LangSetting): void {
  state.setting = setting;
  state.lang = resolveLang(setting, navigator.languages);
  document.documentElement.lang = state.lang;
}

export const langSetting = (): LangSetting => state.setting;
export const currentLang = (): Lang => state.lang;

export function t(key: MessageKey): string {
  return catalogs[state.lang][key];
}
