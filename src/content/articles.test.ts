import { describe, expect, it } from 'vitest';
import { ACTIVATION_KEYS, ARTICLE_CODE, articleLinkCodes, parseArticle, type Article } from '../domain/articles';
import { MAIN_AREAS, MORE_AREAS } from '../domain/area';
import { RECORD_KINDS } from '../domain/composer';
import { parseMarkdown } from '../domain/help';
import { model } from '../domain/model';
import { LOCALES } from './locales';
import { articleFilePaths } from './articles';
import { scenarioFiles } from './scenarios';

const raws = import.meta.glob('./articles/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const texts = import.meta.glob(['./locales/*.json', './scenarios/*.json'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const parsed = Object.entries(raws).map(([path, raw]) => {
  const [, code, file] = /\.\/articles\/([^/]+)\/([^/]+)\.md$/.exec(path)!;
  return { code: code!, lang: file!, article: parseArticle(raw), raw };
});
const codes = [...new Set(parsed.map((p) => p.code))];

const VALID: Record<string, readonly string[] | undefined> = {
  concepts: model.concepts.map((c) => c.id),
  families: model.families.map((f) => f.id),
  districts: model.districts.map((d) => d.id),
  areas: [...MAIN_AREAS, ...MORE_AREAS],
  kinds: RECORD_KINDS,
  scenarios: scenarioFiles.map((s) => s.id),
};

describe('articles', () => {
  it('lists the files it bundles', () => {
    expect(articleFilePaths.length).toBe(parsed.length);
  });

  it('has a file per language for every code, and the code is the folder', () => {
    for (const code of codes) {
      expect(ARTICLE_CODE.test(code), code).toBe(true);
      for (const l of LOCALES) expect(parsed.find((p) => p.code === code && p.lang === l.code), `${code}/${l.code}`).toBeTruthy();
    }
    for (const p of parsed) expect(p.article.code).toBe(p.code);
  });

  it('keeps tags and activation equal across languages and every id real', () => {
    for (const code of codes) {
      const [first, ...rest] = parsed.filter((p) => p.code === code).map((p) => p.article);
      for (const a of rest) {
        expect(a.activation, code).toEqual(first!.activation);
        expect(a.tags, code).toEqual(first!.tags);
      }
      for (const key of ACTIVATION_KEYS) {
        const valid = VALID[key];
        if (valid) for (const id of first!.activation[key] ?? []) expect(valid, `${code} ${key} ${id}`).toContain(id);
      }
    }
  });

  it('writes bodies the help markdown reads: a title first, no raw markup left over', () => {
    for (const { article, code, lang } of parsed) {
      const blocks = parseMarkdown(article.body);
      expect(blocks[0]?.kind, `${code}/${lang}`).toBe('h1');
      expect(article.body, `${code}/${lang}`).not.toMatch(/[<>`]|\n{3,}/);
    }
  });

  it('resolves every article link in locales, scenarios and articles', () => {
    const all = [...Object.values(texts), ...parsed.map((p) => p.raw)];
    for (const text of all) for (const code of articleLinkCodes(text)) expect(codes, code).toContain(code);
    for (const s of scenarioFiles) if (s.article) expect(codes, s.id).toContain(s.article);
  });

  it('has a tag label in every locale for every article tag', () => {
    const locales = Object.entries(texts).filter(([path]) => path.startsWith('./locales/'));
    expect(locales.length).toBe(LOCALES.length);
    for (const [path, raw] of locales) {
      const labels = JSON.parse(raw) as Record<string, string>;
      for (const p of parsed) for (const tag of p.article.tags) expect(labels[`articles.tag.${tag}`], `${path} ${tag}`).toBeTruthy();
    }
  });

  it('parses the supported subset only', () => {
    const a: Article = parseArticle('---\ncode: x\ntitle: T\nsummary: S\ntags: [a, b]\nactivation:\n  areas: [kids]\n---\n# T\n\nBody');
    expect(a).toMatchObject({ code: 'x', tags: ['a', 'b'], activation: { areas: ['kids'] }, body: '# T\n\nBody' });
    expect(() => parseArticle('# no front matter')).toThrow();
    expect(() => parseArticle('---\ncode: x\ntitle: T\nsummary: S\nactivation:\n  nope: [a]\n---\nb')).toThrow();
  });
});
