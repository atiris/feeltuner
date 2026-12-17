import { parseArticle, type Article } from '../../domain/articles';
import type { Lang } from '../locales';

/** Every article file (`<code>/<lang>.md`), each its own lazy chunk; only the active language is read. */
const files = import.meta.glob('./*/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;

export const articleFilePaths: readonly string[] = Object.keys(files).sort();

const cache: Partial<Record<Lang, Promise<Article[]>>> = {};

/** The articles in a language; a code with no file in it comes in English. */
export function loadArticles(lang: Lang): Promise<Article[]> {
  cache[lang] ??= (async () => {
    const codes = [...new Set(articleFilePaths.map((p) => p.split('/')[1]!))];
    const read = async (code: string, l: string): Promise<Article | undefined> => {
      const load = files[`./${code}/${l}.md`];
      return load ? parseArticle(await load()) : undefined;
    };
    const all = await Promise.all(codes.map(async (c) => (await read(c, lang)) ?? (await read(c, 'en'))!));
    return all.sort((a, b) => a.title.localeCompare(b.title, lang));
  })();
  return cache[lang]!;
}
