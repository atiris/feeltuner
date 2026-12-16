import type { Entry } from './entry';

/** Areas always shown first in the adult picker. */
export const MAIN_AREAS = [
  'self',
  'partner',
  'kids',
  'family',
  'work',
  'friends',
  'health',
  'money',
  'home',
  'leisure',
  'world',
  'loss',
] as const;

/** Areas behind "more". */
export const MORE_AREAS = ['pets', 'nature', 'travel', 'community', 'faith', 'past', 'future'] as const;

/** Kid mode adds its own words for school, play and the body. */
const KID_ONLY_AREAS = ['school', 'play', 'body'] as const;

/** Always available: "I don't know" and a short free text. */
export const SPECIAL_AREAS = ['unknown', 'other'] as const;

export const AREAS = [...MAIN_AREAS, ...MORE_AREAS, ...KID_ONLY_AREAS, ...SPECIAL_AREAS] as const;
export type AreaId = (typeof AREAS)[number];

export const KID_AREAS: readonly AreaId[] = ['self', 'family', 'school', 'friends', 'play', 'body', 'unknown'];

/** Where the person is; private, never shared and never sent to a model. */
export const PLACES = ['home', 'outside', 'school', 'work', 'community', 'road', 'other'] as const;
export type PlaceId = (typeof PLACES)[number];
export const isPlace = (v: unknown): v is PlaceId => (PLACES as readonly unknown[]).includes(v);

/** The composer's first choices for "with whom or what"; the other areas wait behind "more". */
export const COMPOSER_AREAS: readonly AreaId[] = ['self', 'partner', 'work', 'family', 'friends', 'pets', 'nature'];

/** The longest free text behind `other`. */
export const AREA_OTHER_MAX = 40;

export const isArea = (v: unknown): v is AreaId => (AREAS as readonly unknown[]).includes(v);

/** Valid, distinct area ids in their given order; `undefined` when none is left. */
export function cleanAreas(raw: unknown): AreaId[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = [...new Set(raw.filter(isArea))];
  return out.length ? out : undefined;
}

/** Trimmed free text, kept only when it is non-empty. */
export const cleanOther = (raw: unknown): string | undefined =>
  typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, AREA_OTHER_MAX) : undefined;

/** How often each area was used in the given entries. */
export function areaUse(entries: readonly Entry[]): Map<AreaId, number> {
  const use = new Map<AreaId, number>();
  for (const e of entries) for (const a of cleanAreas(e.areas) ?? []) use.set(a, (use.get(a) ?? 0) + 1);
  return use;
}

/** The set ordered by use, most used first; unused areas keep their set order. */
export function orderAreas(set: readonly AreaId[], entries: readonly Entry[]): AreaId[] {
  const use = areaUse(entries);
  return set
    .map((id, i) => ({ id, i }))
    .sort((a, b) => (use.get(b.id) ?? 0) - (use.get(a.id) ?? 0) || a.i - b.i)
    .map((x) => x.id);
}

/** The adult picker: main areas ordered by use, "unknown" and "other" always last. */
export const adultPicker = (entries: readonly Entry[]): { main: AreaId[]; more: AreaId[]; special: AreaId[] } => ({
  main: orderAreas(MAIN_AREAS, entries),
  more: orderAreas(MORE_AREAS, entries),
  special: [...SPECIAL_AREAS],
});

/** An `other` text compared without case and extra spaces. */
export const otherKey = (text: string): string => text.trim().replace(/\s+/g, ' ').toLowerCase();

/** An `other` text used often enough to become an area of its own. */
export const OTHER_OWN_MIN = 3;

export interface OwnArea {
  key: string;
  /** The newest spelling of the text. */
  text: string;
  count: number;
}

/** The `other` texts of live entries used at least `OTHER_OWN_MIN` times, most used first. */
export function ownAreas(entries: readonly Entry[]): OwnArea[] {
  const by = new Map<string, OwnArea & { time: number }>();
  for (const e of entries) {
    const text = e.deletedAt === undefined && cleanAreas(e.areas)?.includes('other') ? cleanOther(e.areaOther) : undefined;
    if (!text) continue;
    const key = otherKey(text);
    const hit = by.get(key);
    if (!hit) by.set(key, { key, text, count: 1, time: e.time });
    else {
      hit.count += 1;
      if (e.time >= hit.time) Object.assign(hit, { text, time: e.time });
    }
  }
  return [...by.values()]
    .filter((o) => o.count >= OTHER_OWN_MIN)
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .map(({ key, text, count }) => ({ key, text, count }));
}
