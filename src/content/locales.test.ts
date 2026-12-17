import { describe, expect, it } from 'vitest';
import en from './locales/en.json';
import sk from './locales/sk.json';
import { HELP_TOPICS } from '../domain/help';
import { LOCALES, matchTag } from './locales';

const catalogs: Record<'en' | 'sk', Record<string, string>> = { en, sk };
const MODEL_PREFIXES = ['family.', 'concept.', 'body.', 'question.', 'picture.', 'blend.', 'district.', 'advice.'];

/** Problems of a help text against the allowed markdown subset: one `#` title first,
 * `##`/`###` headings, paragraphs, `- ` and `1. ` lists, `**bold**`, `*italic*` and links to `#/...` or `https://...`; nothing else. */
function markdownProblems(text: string): string[] {
  const problems: string[] = [];
  const lines = text.split('\n');
  if (!/^# \S/.test(lines[0] ?? '')) problems.push('must start with a "# " title');
  lines.forEach((line, i) => {
    const at = `line ${i + 1}`;
    if (line !== line.trimEnd()) problems.push(`${at}: trailing space`);
    if (i > 0 && line.startsWith('# ')) problems.push(`${at}: second title`);
    if (/^#{4,}/.test(line) || /^#+[^#\s]/.test(line)) problems.push(`${at}: bad heading`);
    if (/^\s+\S/.test(line)) problems.push(`${at}: indentation`);
    if (/^(\* |\+ |> |\||```|---|___)/.test(line)) problems.push(`${at}: unsupported block`);
    const body = line
      .replace(/^(#{1,3} |- |\d+\. )/, '')
      .replace(/\[\[article:[a-z0-9-]+(\|[^\]]+)?\]\]/g, '')
      .replace(/\[[^\]]+\]\((#\/[a-z0-9_/]*|https:\/\/[^\s)]+)\)/g, '');
    if (/[<>`[\]_\\]|!\[|https?:/.test(body)) problems.push(`${at}: unsupported inline syntax`);
    const stars = body.replace(/\*\*[^*]+\*\*/g, '').replace(/\*[^*\s][^*]*\*/g, '');
    if (stars.includes('*')) problems.push(`${at}: stray or unbalanced *`);
  });
  if (/\n{3,}/.test(text)) problems.push('more than one blank line in a row');
  return problems;
}

const files = import.meta.glob<Record<string, string>>('./locales/*.json', { eager: true, import: 'default' });

describe('registry', () => {
  it('lists exactly the catalog files, each with the keys of en.json', () => {
    const codes = Object.keys(files).map((f) => /([^/]+)\.json$/.exec(f)![1]!);
    expect(codes.sort()).toEqual(LOCALES.map((l) => l.code).sort());
    for (const [file, cat] of Object.entries(files)) {
      expect(Object.keys(cat).sort(), file).toEqual(Object.keys(en).sort());
    }
  });

  it('matches the full browser tag, then its base', () => {
    expect(matchTag('sk-SK')).toBe('sk');
    expect(matchTag('EN')).toBe('en');
    expect(matchTag('de-DE')).toBeUndefined();
  });
});

describe('slovak catalog', () => {
  it('replaces every English model placeholder', () => {
    const copied = Object.keys(en).filter(
      (k) => MODEL_PREFIXES.some((p) => k.startsWith(p)) && catalogs.sk[k] === catalogs.en[k],
    );
    expect(copied).toEqual([]);
  });
});

describe('help', () => {
  it('has every topic in both languages', () => {
    for (const cat of Object.values(catalogs)) {
      const keys = Object.keys(cat).filter((k) => k.startsWith('help.')).sort();
      expect(keys).toEqual(HELP_TOPICS.map((t) => `help.${t}`).sort());
    }
  });

  it('uses only the allowed markdown subset', () => {
    for (const [lang, cat] of Object.entries(catalogs)) {
      for (const [key, text] of Object.entries(cat)) {
        if (key.startsWith('help.')) expect(markdownProblems(text), `${lang} ${key}`).toEqual([]);
      }
    }
  });

  it('rejects syntax outside the subset', () => {
    expect(markdownProblems('# T\n\nA [link](x).')).not.toEqual([]);
    expect(markdownProblems('# T\n\nA [link](#/help/city) and *italic*.')).toEqual([]);
    expect(markdownProblems('# T\n\n*italic')).not.toEqual([]);
    expect(markdownProblems('No title')).not.toEqual([]);
    expect(markdownProblems('# T\n\n## Part\n\n- **bold** item\n1. step')).toEqual([]);
  });
});
