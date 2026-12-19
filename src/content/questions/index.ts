import { parseQuestions, type QuestionCategory } from '../../domain/questions';
import type { Lang } from '../locales';
import { questionLevels } from './levels';

/** Every question file (`<category>/<lang>.md`), each its own lazy chunk; only the active language is read. */
const files = import.meta.glob('./*/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;

export const questionFilePaths: readonly string[] = Object.keys(files).sort();

const cache: Partial<Record<Lang, Promise<QuestionCategory[]>>> = {};

/** The question categories in a language; a category with no file in it comes in English. */
export function loadQuestions(lang: Lang): Promise<QuestionCategory[]> {
  cache[lang] ??= (async () => {
    const categories = [...new Set(questionFilePaths.map((p) => p.split('/')[1]!))];
    const read = async (category: string, l: string): Promise<QuestionCategory | undefined> => {
      const load = files[`./${category}/${l}.md`];
      if (!load) return undefined;
      const parsed = parseQuestions(await load());
      return parsed.partner ? { ...parsed, levels: questionLevels(category) } : parsed;
    };
    return Promise.all(categories.map(async (c) => (await read(c, lang)) ?? (await read(c, 'en'))!));
  })();
  return cache[lang]!;
}
