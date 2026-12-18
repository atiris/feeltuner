import type en from '../content/locales/en.json';
import { fetchCatalog, matchTag, type Lang } from '../content/locales';

export type { Lang };
export type LangSetting = Lang | 'auto';
export type MessageKey = keyof typeof en;
type Catalog = Record<string, string>;

const catalogs: Partial<Record<Lang, Catalog>> = {};
const pending: Partial<Record<Lang, Promise<Catalog>>> = {};
let latest = 0;

/** Fetches a catalog once; only the active language (and English when a key is missing) is ever loaded. */
function loadCatalog(lang: Lang): Promise<Catalog> {
  pending[lang] ??= fetchCatalog(lang).then(
    (c) => (catalogs[lang] = c),
    (e: unknown) => {
      delete pending[lang];
      throw e;
    },
  );
  return pending[lang]!;
}

/** First supported language in the browser's preference list, else English. */
export function detectLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const hit = matchTag(tag);
    if (hit) return hit;
  }
  return 'en';
}

export function resolveLang(setting: LangSetting, languages: readonly string[]): Lang {
  return setting === 'auto' ? detectLang(languages) : setting;
}

/** The registered languages the browser prefers, in its order, without repeats. */
export function browserLangs(languages: readonly string[]): Lang[] {
  return [...new Set(languages.map(matchTag).filter((l): l is Lang => l !== undefined))];
}

const state = $state<{ setting: LangSetting; lang: Lang; fallbackReady: boolean }>({
  setting: 'auto',
  lang: 'en',
  fallbackReady: false,
});

/** Loads the language the setting names, then switches to it; a later call wins over an earlier slow one. */
export async function applyLangSetting(setting: LangSetting): Promise<void> {
  const call = ++latest;
  const lang = resolveLang(setting, navigator.languages);
  await loadCatalog(lang);
  if (call !== latest) return;
  state.setting = setting;
  state.lang = lang;
  document.documentElement.lang = lang;
}

export const langSetting = (): LangSetting => state.setting;
export const currentLang = (): Lang => state.lang;

/** English fills a key the active catalog lacks; it is fetched the first time that happens. */
function fallback(key: string): string {
  if (!state.fallbackReady) {
    void loadCatalog('en').then(() => (state.fallbackReady = true), () => undefined);
    return key;
  }
  return catalogs.en![key] ?? key;
}

function text(key: string): string {
  return catalogs[state.lang]![key] ?? fallback(key);
}

export function t(key: MessageKey): string {
  return text(key);
}

/** Whether the active catalog has a text, for optional keys such as a concept's `kidLabel`. */
export const hasText = (key: string): boolean => catalogs[state.lang]![key] !== undefined;

/** The plural form a count takes: English has one and other, Slovak adds few (2 to 4). */
export function pluralForm(lang: Lang, n: number): 'one' | 'few' | 'other' {
  const form = new Intl.PluralRules(lang).select(n);
  return form === 'one' || form === 'few' ? form : 'other';
}

/** A message with plural forms, keys `<base>.one|few|other`, with `{n}` replaced by the count. */
export function tn(base: string, n: number): string {
  return text(`${base}.${pluralForm(state.lang, n)}`).replace('{n}', String(n));
}
