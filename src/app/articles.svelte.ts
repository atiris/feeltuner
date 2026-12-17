import type { Article } from '../domain/articles';
import { loadArticles } from '../content/articles';
import { currentLang } from './i18n.svelte';

const state = $state<{ lang: string; list: Article[] }>({ lang: '', list: [] });

/** Loads the articles of the active language once; reactive reads follow. */
export function ensureArticles(): void {
  const lang = currentLang();
  if (state.lang === lang) return;
  state.lang = lang;
  void loadArticles(lang).then((list) => {
    if (state.lang === lang) state.list = list;
  });
}

export const articles = (): readonly Article[] => state.list;
export const articleOf = (code: string): Article | undefined => state.list.find((a) => a.code === code);
