import { loadQuestions } from '../content/questions';
import type { QuestionCategory } from '../domain/questions';
import { currentLang } from './i18n.svelte';

const state = $state<{ lang: string; list: QuestionCategory[] }>({ lang: '', list: [] });

/** Loads the question categories of the active language once; reactive reads follow. */
export function ensureQuestions(): void {
  const lang = currentLang();
  if (state.lang === lang) return;
  state.lang = lang;
  void loadQuestions(lang).then((list) => {
    if (state.lang === lang) state.list = list;
  });
}

export const questionCategories = (): readonly QuestionCategory[] => state.list;
