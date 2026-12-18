import { model as defaultModel, tierOf, visibleTo, type Audience, type Concept, type Model, type Tier } from './model';

/**
 * The feeling filter of the home finder and the composer: toggles over a feeling's valence,
 * arousal and appraisal tags. Toggles of one group widen the choice, groups narrow it; an
 * ambiguous feeling fits both tones.
 */
export const FILTER_GROUPS = [
  { id: 'tone', options: ['pleasant', 'unpleasant'] },
  { id: 'energy', options: ['calm', 'tense'] },
  { id: 'focus', options: ['me', 'someone', 'situation'] },
  { id: 'time', options: ['past', 'now', 'future'] },
  { id: 'company', options: ['alone', 'others'] },
] as const;

export type FilterGroupId = (typeof FILTER_GROUPS)[number]['id'];
export type FilterId = (typeof FILTER_GROUPS)[number]['options'][number];

const TEST: Record<FilterId, (c: Concept) => boolean> = {
  pleasant: (c) => c.valence > 0 || c.ambiguous === true,
  unpleasant: (c) => c.valence < 0 || c.ambiguous === true,
  calm: (c) => c.arousal <= 1,
  tense: (c) => c.arousal >= 3,
  me: (c) => c.tags.focus === 'self' || c.tags.focus === 'act',
  someone: (c) => c.tags.focus === 'other',
  situation: (c) => c.tags.focus === 'situation',
  past: (c) => c.tags.time === 'past',
  now: (c) => c.tags.time === 'now',
  future: (c) => c.tags.time === 'future',
  alone: (c) => c.tags.social === 'alone',
  others: (c) => c.tags.social !== 'alone',
};

const TIER_ORDER: Record<Tier, number> = { fine: 0, middle: 1, basic: 2 };

/** Adds the chip, or removes it when it is already chosen. */
export const toggleFilter = (chosen: readonly FilterId[], id: FilterId): FilterId[] =>
  chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id];

/** The chosen toggles in group order, whatever order they were tapped in. */
export const inGroupOrder = (chosen: readonly FilterId[]): FilterId[] =>
  FILTER_GROUPS.flatMap((g) => g.options).filter((o) => chosen.includes(o));

/** The feelings that match every group with a chosen chip, by default the finest first and the general ones last, nearest the thumb (the composer arc); `generalFirst` turns that round (the home finder lists top down). No chip chosen means no filter (empty). */
export function filterConcepts(chosen: readonly FilterId[], aud: Audience, m: Model = defaultModel, generalFirst = false): Concept[] {
  const way = generalFirst ? -1 : 1;
  if (!chosen.length) return [];
  const groups = FILTER_GROUPS.map((g) => g.options.filter((o) => chosen.includes(o))).filter((g) => g.length);
  return m.concepts
    .filter((c) => visibleTo(c.id, aud, m) && groups.every((g) => g.some((o) => TEST[o](c))))
    .sort((a, b) => way * (TIER_ORDER[tierOf(a.id, aud, m)] - TIER_ORDER[tierOf(b.id, aud, m)]) || a.id.localeCompare(b.id));
}
