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
export const MORE_AREAS = ['pets', 'travel', 'community', 'faith', 'past', 'future'] as const;

/** Kid mode adds its own words for school, play and the body. */
const KID_ONLY_AREAS = ['school', 'play', 'body'] as const;

/** Always available: "I don't know" and a short free text. */
export const SPECIAL_AREAS = ['unknown', 'other'] as const;

export const AREAS = [...MAIN_AREAS, ...MORE_AREAS, ...KID_ONLY_AREAS, ...SPECIAL_AREAS] as const;
export type AreaId = (typeof AREAS)[number];

export const KID_AREAS: readonly AreaId[] = ['self', 'family', 'school', 'friends', 'play', 'body', 'unknown'];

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
