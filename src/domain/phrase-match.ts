import { fold } from './journal';
import { basicIds, model as defaultModel, visibleTo, type Audience, type Concept, type Model } from './model';
import { NEEDS, RELATIONSHIP_NEEDS, type Need, type RelationshipNeed } from './share';

/**
 * Finding a feeling or a need by a short phrase in the person's own words (plan 56):
 * plain word matching over the labels, glosses and aliases of the active language.
 * Pure; the phrase is only read, never kept.
 */
export type PhraseKind = 'concept' | 'need' | 'relneed';

export interface PhraseRef {
  kind: PhraseKind;
  id: string;
}

export interface PhraseHit extends PhraseRef {
  score: number;
}

export interface PhraseOptions {
  audience: Audience;
  /** The kinds the caller can use; a child's composer has feelings only. */
  kinds: readonly PhraseKind[];
  /** When set, the only feelings the search may find (the finder's filter toggles). */
  only?: ReadonlySet<string>;
}

/** Looks a locale key up in the active language; undefined when it has no text. */
export type TextOf = (key: string) => string | undefined;

/** The most results the search shows. */
export const MAX_HITS = 5;
/** The longest phrase the search field takes and the model reads. */
export const PHRASE_MAX = 200;

/** Words that carry no meaning of their own in a phrase ("I need my partner to be ..."), folded. */
const STOPWORDS = new Set(
  [
    'i a an the my me mine to be is am are was were it its of and or but so for with in on at by about that this',
    'need needs want would like wish feel feeling feels im ive dont not no just really very more much some someone',
    'you your he she him her his we us our they them their be been being get got have has had do does did',
    'ja ma mi mna mne moj moja moje mojho mojej svoj svoja svoje aby by bol bola bolo boli som si sa je su',
    'a aj i ale alebo na do od po pre pri za zo so s z v vo k ku o u to ten ta tie ze len tak uz co ako',
    'potrebujem potrebuje chcem chce chcel chcela citim cityt viac velmi trochu niekto nieco mal mala',
  ]
    .join(' ')
    .split(' '),
);

/** Feelings that often sit behind a missed need: the search offers them with the need. */
const BEHIND_RELNEED: Record<RelationshipNeed, readonly string[]> = {
  words: ['felt_overlooked', 'hurt'],
  time_together: ['longing', 'loneliness'],
  touch: ['longing', 'distant'],
  help: ['overwhelmed', 'resentment'],
  gifts_attention: ['felt_overlooked', 'disappointment'],
  closeness: ['distant', 'loneliness'],
  romance: ['longing', 'felt_overlooked'],
  space: ['overwhelmed', 'irritation'],
  heard: ['felt_misunderstood', 'felt_overlooked'],
  fun: ['boredom', 'tired_of_it'],
};
const BEHIND_NEED: Record<Need, readonly string[]> = {
  presence: ['loneliness'],
  touch: ['longing'],
  words: ['felt_overlooked'],
  help: ['overwhelmed'],
  time: ['longing'],
  space: ['overwhelmed'],
  heard: ['felt_misunderstood'],
  reassure: ['insecure'],
  appreciation: ['felt_overlooked'],
  fairness: ['wronged'],
  fun: ['boredom'],
};

/** Common endings of Slovak and English words, longest first; a stem keeps at least three letters. */
const SUFFIXES = ['ovia', 'ness', 'ami', 'ach', 'ych', 'ymi', 'ich', 'ova', 'ove', 'emu', 'eho', 'ing', 'ou', 'om', 'ej', 'ia', 'ie', 'ed', 'ly', 'es', 'a', 'e', 'i', 'o', 'u', 'y', 's'];
/** A shared start this long makes two stems one word ("romantic" and "romance", "romanticky" and "romantika"). */
const SHARED = 5;
/** A typed word this long already counts as the start of a longer word. */
const PREFIX_MIN = 3;
const PARTNER_BOOST = 1.5;
/** Without a partner word a general need wins a tie with the same relationship need. */
const RELNEED_PLAIN = 0.9;
const GLOSS_WEIGHT = 0.4;
const NEAR = 0.7;
const BEHIND_WEIGHT = 0.6;

function stem(word: string): string {
  // "miss" and "missing" share the stem "miss": a double s is no plural.
  const end = SUFFIXES.find((s) => word.endsWith(s) && word.length - s.length >= 3 && !(s === 's' && word.endsWith('ss')));
  return end ? word.slice(0, -end.length) : word;
}

/** Word starts that put a need into the couple ("partnerovi", "manzelka"): relationship needs then outrank the general ones. */
const PARTNER_WORDS = ['partner', 'boyfriend', 'girlfriend', 'husband', 'wife', 'spouse', 'manzel', 'priatel', 'frajer'];

/** The meaningful words of a text as stems: folded, without stopwords. */
export function phraseStems(text: string): string[] {
  return fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    .map(stem);
}

const shared = (a: string, b: string): number => {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
};

/** 1 for the same stem, 0.7 for a long shared start or a typed word that starts the item's word ("smut" for "smutok"), else 0. */
const near = (a: string, b: string): number =>
  a === b ? 1 : shared(a, b) >= SHARED || (a.length >= PREFIX_MIN && b.startsWith(a)) ? NEAR : 0;

interface Item extends PhraseRef {
  /** Label and alias stems. */
  words: string[];
  gloss: string[];
}

function items(text: TextOf, opts: PhraseOptions, m: Model): Item[] {
  const read = (key: string): string => text(key) ?? '';
  const out: Item[] = [];
  const add = (kind: PhraseKind, id: string, label: string, gloss: string, aliases: string): void => {
    out.push({ kind, id, words: phraseStems(`${read(label)} ${read(aliases)}`), gloss: phraseStems(read(gloss)) });
  };
  if (opts.kinds.includes('concept'))
    for (const c of usable(m, opts)) add('concept', c.id, `concept.${c.id}.label`, `concept.${c.id}.gloss`, `concept.${c.id}.aliases`);
  if (opts.kinds.includes('need')) for (const id of NEEDS) add('need', id, `need.${id}`, `need.${id}.alt`, `need.${id}.aliases`);
  if (opts.kinds.includes('relneed'))
    for (const id of RELATIONSHIP_NEEDS) add('relneed', id, `relneed.${id}`, `relneed.${id}.gloss`, `relneed.${id}.aliases`);
  return out;
}

const usable = (m: Model, opts: PhraseOptions): Concept[] =>
  m.concepts.filter((c) => visibleTo(c.id, opts.audience, m) && (!opts.only || opts.only.has(c.id)));

/** Every item the phrase touches, best first; the score adds the best match of each phrase word. */
export function rankPhrase(phrase: string, text: TextOf, opts: PhraseOptions, m: Model = defaultModel): PhraseHit[] {
  const words = phraseStems(phrase);
  if (!words.length) return [];
  const partner = fold(phrase)
    .split(/[^\p{L}]+/u)
    .some((w) => PARTNER_WORDS.some((p) => w.startsWith(p)));
  const hits: PhraseHit[] = [];
  for (const it of items(text, opts, m)) {
    let score = 0;
    for (const w of words) {
      const best = Math.max(0, ...it.words.map((x) => near(w, x)), ...it.gloss.map((x) => near(w, x) * GLOSS_WEIGHT));
      score += best;
    }
    if (it.kind === 'relneed') score *= partner ? PARTNER_BOOST : RELNEED_PLAIN;
    if (score > 0) hits.push({ kind: it.kind, id: it.id, score });
  }
  return hits.sort((a, b) => b.score - a.score);
}

/** The top results for a phrase: the best matches, with the feelings that often sit behind a found need. */
export function matchPhrase(phrase: string, text: TextOf, opts: PhraseOptions, m: Model = defaultModel): PhraseHit[] {
  const ranked = rankPhrase(phrase, text, opts, m);
  const byKey = new Map(ranked.map((h) => [phraseKey(h), h]));
  if (opts.kinds.includes('concept')) {
    const known = new Set(usable(m, opts).map((c) => c.id));
    for (const need of ranked.filter((h) => h.kind !== 'concept').slice(0, 3)) {
      const behind = need.kind === 'relneed' ? BEHIND_RELNEED[need.id as RelationshipNeed] : BEHIND_NEED[need.id as Need];
      for (const id of behind) {
        if (!known.has(id)) continue;
        const score = need.score * BEHIND_WEIGHT;
        const had = byKey.get(id);
        if (!had || had.score < score) byKey.set(id, { kind: 'concept', id, score });
      }
    }
  }
  return [...byKey.values()].sort((a, b) => b.score - a.score).slice(0, MAX_HITS);
}

/** A ref as one id: a concept by its own id, a need as `need.<id>`, a relationship need as `relneed.<id>`. */
export const phraseKey = (r: PhraseRef): string => (r.kind === 'concept' ? r.id : `${r.kind}.${r.id}`);

/** The most items the model is shown, so the small model gets a short list. */
export const MAX_CANDIDATES = 40;
const WORD_CANDIDATES = 20;

/**
 * What the model may choose from: the word matching's top 20, the basic feelings,
 * then the needs, at most 40 in all.
 */
export function phraseCandidates(ranked: readonly PhraseHit[], opts: PhraseOptions, m: Model = defaultModel): PhraseRef[] {
  const out = new Map<string, PhraseRef>();
  const add = (r: PhraseRef): void => {
    if (out.size < MAX_CANDIDATES) out.set(phraseKey(r), { kind: r.kind, id: r.id });
  };
  ranked.slice(0, WORD_CANDIDATES).forEach(add);
  // The basic feelings before the needs: the needs alone could fill the list.
  if (opts.kinds.includes('concept')) for (const id of basicIds(opts.audience, m)) if (!opts.only || opts.only.has(id)) add({ kind: 'concept', id });
  if (opts.kinds.includes('need')) for (const id of NEEDS) add({ kind: 'need', id });
  if (opts.kinds.includes('relneed')) for (const id of RELATIONSHIP_NEEDS) add({ kind: 'relneed', id });
  return [...out.values()];
}
