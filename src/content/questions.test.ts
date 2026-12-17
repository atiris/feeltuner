import { describe, expect, it } from 'vitest';
import { cleanQuestionSwitches, familyPool, listedCategories, nextQuestion, parseQuestions, partnerPool, QUESTION_CATEGORY } from '../domain/questions';
import { LOCALES } from './locales';
import { questionFilePaths } from './questions';

const raws = import.meta.glob('./questions/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const parsed = Object.entries(raws).map(([path, raw]) => {
  const [, category, lang] = /\.\/questions\/([^/]+)\/([^/]+)\.md$/.exec(path)!;
  return { category: category!, lang: lang!, file: parseQuestions(raw) };
});
const categories = [...new Set(parsed.map((p) => p.category))];

describe('question files', () => {
  it('lists the files it bundles', () => {
    expect(questionFilePaths.length).toBe(parsed.length);
  });

  it('has every category in every language with equal flags, the folder naming the category', () => {
    for (const c of categories) {
      expect(QUESTION_CATEGORY.test(c), c).toBe(true);
      const files = LOCALES.map((l) => parsed.find((p) => p.category === c && p.lang === l.code)?.file);
      for (const f of files) {
        expect(f, c).toBeTruthy();
        expect(f!.category).toBe(c);
        expect(f!.questions.length, c).toBeGreaterThanOrEqual(15);
        expect(new Set(f!.questions).size, c).toBe(f!.questions.length);
      }
      const [first, ...rest] = files;
      for (const f of rest) expect({ ...f!, title: '', questions: [] }, c).toEqual({ ...first!, title: '', questions: [] });
    }
  });

  it('keeps partner and intimate categories among adults', () => {
    for (const { file } of parsed) if (file.partner || file.intimate) expect(file.audience, file.category).toBe('adult');
  });

  it('rejects what is outside the supported subset', () => {
    expect(() => parseQuestions('no front matter')).toThrow();
    expect(() => parseQuestions('---\ncategory: a\ntitle: T\naudience: x\n---\nQ?')).toThrow();
  });
});

describe('question pools', () => {
  const cats = parsed.filter((p) => p.lang === 'en').map((p) => p.file);
  const by = (id: string) => cats.find((c) => c.category === id)!.questions;

  it('draws the family game by audience and the Fine-tuning switches', () => {
    const adult = familyPool(cats, { kidMode: false });
    expect(adult).toContain(by('gratitude')[0]);
    expect(adult).not.toContain(by('school-day')[0]);
    expect(adult).not.toContain(by('us-two')[0]);
    expect(familyPool(cats, { kidMode: false, kidPlayer: true })).toContain(by('school-day')[0]);
    expect(familyPool(cats, { kidMode: true })).toEqual([...by('animals-and-play'), ...by('school-day')]);
    expect(familyPool(cats, { kidMode: false, overrides: { gratitude: false } })).not.toContain(by('gratitude')[0]);
  });

  it('keeps intimate questions to the partner mode with "record sex"', () => {
    expect(partnerPool(cats, false)).not.toContain(by('intimate')[0]);
    expect(partnerPool(cats, true)).toContain(by('intimate')[0]);
    expect(partnerPool(cats, false)).toContain(by('closeness')[0]);
    expect(listedCategories(cats, false).map((c) => c.category)).not.toContain('us-two');
    expect(cleanQuestionSwitches({ values: false, 'Bad Id': true, x: 'y' })).toEqual({ values: false });
  });
});

describe('nextQuestion', () => {
  const pool = ['a', 'b', 'c'];
  it('skips what was asked and starts over once the pool is used, without repeating the last at once', () => {
    expect(nextQuestion(pool, ['a', 'b'], () => 0)).toBe('c');
    expect(nextQuestion(pool, ['a', 'b', 'c'], () => 0)).toBe('a');
    expect(nextQuestion(pool, ['b', 'a', 'c'], () => 0.99)).toBe('b');
    expect(nextQuestion(['x'], ['x'])).toBe('x');
    expect(nextQuestion([], [])).toBeNull();
  });
});
