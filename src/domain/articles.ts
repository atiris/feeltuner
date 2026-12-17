/**
 * Articles: `src/content/articles/<code>/<lang>.md`, a small front matter (a YAML subset:
 * `key: value`, `key: [a, b]`, one nested `activation:` block) and a markdown body read by
 * the help parser. The activation says when Misty may offer the article.
 */

export const ACTIVATION_KEYS = ['concepts', 'families', 'districts', 'areas', 'kinds', 'scenarios', 'keywords'] as const;
export type ActivationKey = (typeof ACTIVATION_KEYS)[number];
export type Activation = Partial<Record<ActivationKey, string[]>>;

export interface ArticleMeta {
  code: string;
  title: string;
  summary: string;
  tags: string[];
  activation: Activation;
}

export interface Article extends ArticleMeta {
  body: string;
}

export const ARTICLE_CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const list = (v: string): string[] => {
  const m = /^\[(.*)\]$/.exec(v.trim());
  return m ? m[1]!.split(',').map((s) => s.trim()).filter(Boolean) : [];
};

/** Splits a file into its meta and body; throws on anything outside the supported subset. */
export function parseArticle(raw: string): Article {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw.replace(/^\uFEFF/, ''));
  if (!m) throw new Error('article: front matter missing');
  const flat: Record<string, string> = {};
  const activation: Activation = {};
  let inActivation = false;
  for (const line of m[1]!.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const nested = /^ {2}(\w+):\s*(.*)$/.exec(line);
    const top = /^(\w+):\s*(.*)$/.exec(line);
    if (nested && inActivation) {
      const key = nested[1] as ActivationKey;
      if (!ACTIVATION_KEYS.includes(key)) throw new Error(`article: unknown activation key ${key}`);
      activation[key] = list(nested[2]!);
    } else if (top) {
      inActivation = top[1] === 'activation';
      if (!inActivation) flat[top[1]!] = top[2]!;
    } else throw new Error(`article: cannot read "${line}"`);
  }
  for (const k of ['code', 'title', 'summary'] as const) if (!flat[k]) throw new Error(`article: ${k} missing`);
  return {
    code: flat.code!,
    title: flat.title!,
    summary: flat.summary!,
    tags: list(flat.tags ?? '[]'),
    activation,
    body: m[2]!.trim(),
  };
}

/** Every `[[article:<code>]]` or `[[article:<code>|text]]` in a text, the codes only. */
export const articleLinkCodes = (text: string): string[] =>
  [...text.matchAll(/\[\[article:([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1]!);
