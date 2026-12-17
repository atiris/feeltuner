/**
 * Conversation questions: `src/content/questions/<category>/<lang>.md`, a small front matter
 * (`key: value`) and a body of one question per line (`.specify/guidance.md`, Question game).
 */

export const QUESTION_AUDIENCES = ['all', 'adult', 'kid'] as const;
export type QuestionAudience = (typeof QUESTION_AUDIENCES)[number];

export interface QuestionCategory {
  category: string;
  title: string;
  audience: QuestionAudience;
  /** Only in the partner mode, not listed in Fine-tuning. */
  partner: boolean;
  /** Only with "record sex" on. */
  intimate: boolean;
  /** On or off in Fine-tuning until the person chooses. */
  default: boolean;
  questions: string[];
}

export const QUESTION_CATEGORY = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const flag = (v: string | undefined, key: string): boolean => {
  if (v === undefined || v === 'false') return false;
  if (v === 'true') return true;
  throw new Error(`questions: ${key} must be true or false`);
};

/** Splits a file into its meta and questions; throws on anything outside the supported subset. */
export function parseQuestions(raw: string): QuestionCategory {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw.replace(/^\uFEFF/, ''));
  if (!m) throw new Error('questions: front matter missing');
  const flat: Record<string, string> = {};
  for (const line of m[1]!.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^(\w+):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`questions: cannot read "${line}"`);
    flat[kv[1]!] = kv[2]!;
  }
  for (const k of ['category', 'title'] as const) if (!flat[k]) throw new Error(`questions: ${k} missing`);
  const audience = (flat.audience ?? 'all') as QuestionAudience;
  if (!QUESTION_AUDIENCES.includes(audience)) throw new Error(`questions: bad audience ${audience}`);
  return {
    category: flat.category!,
    title: flat.title!,
    audience,
    partner: flag(flat.partner, 'partner'),
    intimate: flag(flat.intimate, 'intimate'),
    default: flag(flat.default ?? 'true', 'default'),
    questions: m[2]!.split(/\r?\n/).map((l) => l.trim()).filter(Boolean),
  };
}

/** Valid stored switches: category ids with a boolean, nothing else. */
export function cleanQuestionSwitches(raw: unknown): Record<string, boolean> {
  if (typeof raw !== 'object' || raw === null) return {};
  return Object.fromEntries(Object.entries(raw).filter(([k, v]) => QUESTION_CATEGORY.test(k) && typeof v === 'boolean'));
}

/** Who the pool is drawn for: kid mode shows only kid categories, a child player gets the kid ones too. */
export interface PoolFor {
  kidMode: boolean;
  /** The player is a child (a child profile). */
  kidPlayer?: boolean;
  /** Fine-tuning switches by category id; the file's default holds when absent. */
  overrides?: Readonly<Record<string, boolean>>;
}

/** Categories Fine-tuning lists: not partner-only, not intimate, in the audience of the mode. */
export const listedCategories = (cats: readonly QuestionCategory[], kidMode: boolean): QuestionCategory[] =>
  cats.filter((c) => !c.partner && !c.intimate && (kidMode ? c.audience === 'kid' : c.audience !== 'kid'));

export const categoryOn = (c: QuestionCategory, overrides?: Readonly<Record<string, boolean>>): boolean => overrides?.[c.category] ?? c.default;

/** The questions of the family game for one player. */
export function familyPool(cats: readonly QuestionCategory[], { kidMode, kidPlayer = false, overrides }: PoolFor): string[] {
  const audiences: QuestionAudience[] = kidMode ? ['kid'] : kidPlayer ? ['all', 'kid'] : ['all'];
  return cats
    .filter((c) => !c.partner && !c.intimate && audiences.includes(c.audience) && categoryOn(c, overrides))
    .flatMap((c) => c.questions);
}

/** The questions of the partner mode: every partner category, the intimate ones only with "record sex". */
export const partnerPool = (cats: readonly QuestionCategory[], sex: boolean): string[] =>
  cats.filter((c) => c.partner && (sex || !c.intimate)).flatMap((c) => c.questions);

/**
 * A random question of the pool that is not in the history; once every question was asked
 * the history starts over (the question just asked is not drawn again at once). Null for an empty pool.
 */
export function nextQuestion(pool: readonly string[], history: readonly string[], rng: () => number = Math.random): string | null {
  if (!pool.length) return null;
  let fresh = pool.filter((q) => !history.includes(q));
  if (!fresh.length) fresh = pool.length > 1 ? pool.filter((q) => q !== history[history.length - 1]) : [...pool];
  return fresh[Math.min(fresh.length - 1, Math.floor(rng() * fresh.length))]!;
}
