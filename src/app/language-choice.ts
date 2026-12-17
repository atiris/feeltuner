import { LOCALES, type Lang } from '../content/locales';
import type { ChoiceOption } from './choice-order';
import { browserLangs, currentLang, langSetting, t, type LangSetting } from './i18n.svelte';
import { chooseLanguage } from './profile-state.svelte';

/** The language setting as the choice panel's data: "automatic" pinned, the browser's languages preferred. */
export function languageOptions(): ChoiceOption[] {
  const preferred = browserLangs(navigator.languages);
  return [
    { id: 'auto', label: t('settings.language.auto.browser'), pinned: true },
    ...LOCALES.map((l) => ({ id: l.code, label: l.name, lang: l.code, preferred: preferred.includes(l.code) })),
  ];
}

export function languageSummary(): string {
  const nameOf = (code: Lang): string => LOCALES.find((l) => l.code === code)!.name;
  return langSetting() === 'auto' ? `${t('settings.language.auto')} (${nameOf(currentLang())})` : nameOf(langSetting() as Lang);
}

export function pickLanguage(ids: string[]): void {
  void chooseLanguage(ids[0] as LangSetting);
}
