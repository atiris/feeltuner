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

/** What `matchArticles` reads of the moment: the entry just logged and the entries of the last 7 days. */
export interface ArticleInput {
  conceptIds: readonly string[];
  families: readonly string[];
  areas: readonly string[];
  kind: string;
  district: string | null;
  note: string;
  /** Areas of the entries of the last 7 days, the current one included (one list per entry). */
  weekAreas: readonly (readonly string[])[];
  scenarioIds?: readonly string[];
}

/** One article offer in the recommendation log, reduced to what the matching needs. */
export interface OfferTrace {
  code: string;
  time: number;
  dismissed: boolean;
}

export const ARTICLE_THRESHOLD = 5;
export const OFFER_COOLDOWN_MS = 14 * 86_400_000;
export const OFFER_MAX_DISMISSED = 2;

const WEIGHTS = { concepts: 3, families: 2, areas: 3, weekAreas: 1, kinds: 1, districts: 1, scenarios: 2, keywords: 1.5 } as const;

/** The score of one article against the moment; 0 when its activation names nothing the moment has. */
export function articleScore(meta: Pick<ArticleMeta, 'activation'>, input: ArticleInput): number {
  const a = meta.activation;
  const has = (key: ActivationKey, values: readonly string[]): boolean => !!a[key]?.some((v) => values.includes(v));
  const note = input.note.toLowerCase();
  let score = 0;
  if (has('concepts', input.conceptIds)) score += WEIGHTS.concepts;
  if (has('families', input.families)) score += WEIGHTS.families;
  if (has('areas', input.areas)) score += WEIGHTS.areas;
  else if (a.areas?.length && input.weekAreas.filter((w) => w.some((x) => a.areas!.includes(x))).length >= 2) score += WEIGHTS.weekAreas;
  if (has('kinds', [input.kind])) score += WEIGHTS.kinds;
  if (input.district && has('districts', [input.district])) score += WEIGHTS.districts;
  if (has('scenarios', input.scenarioIds ?? [])) score += WEIGHTS.scenarios;
  if (a.keywords?.some((k) => note.includes(k.toLowerCase()))) score += WEIGHTS.keywords;
  return score;
}

/**
 * The one article Misty may offer: the best score at or above the threshold, not offered in
 * the last 14 days and not dismissed twice. Ties go to the code order.
 */
export function matchArticles(
  input: ArticleInput,
  articles: readonly Pick<ArticleMeta, 'code' | 'activation'>[],
  trace: readonly OfferTrace[],
  now: number,
): string | undefined {
  const allowed = articles.filter((a) => {
    const mine = trace.filter((t) => t.code === a.code);
    return !mine.some((t) => now - t.time < OFFER_COOLDOWN_MS) && mine.filter((t) => t.dismissed).length < OFFER_MAX_DISMISSED;
  });
  return allowed
    .map((a) => ({ code: a.code, score: articleScore(a, input) }))
    .filter((x) => x.score >= ARTICLE_THRESHOLD)
    .sort((a, b) => b.score - a.score || a.code.localeCompare(b.code))[0]?.code;
}
