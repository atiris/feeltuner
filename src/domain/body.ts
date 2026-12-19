import type { Entry } from './entry';
import { isSpot } from './body-spots';
import type { FamilyId, Model } from './model';

/** Places on the body map; `whole` is the whole body, outside the figure's parts. */
export const BODY_REGIONS = [
  'head',
  'face',
  'throat',
  'chest',
  'heart',
  'stomach',
  'belly',
  'back',
  'shoulders',
  'arms',
  'hands',
  'legs',
  'whole',
] as const;
export type BodyRegion = (typeof BODY_REGIONS)[number];

export const BODY_SENSATIONS = [
  'ache',
  'trembling',
  'butterflies',
  'tingling',
  'numb',
  'prickling',
  'tight',
  'cold',
  'heavy',
  'warm',
  'swollen',
  'pressure',
  'burning',
  'cramp',
  'energy',
] as const;
export type BodySensation = (typeof BODY_SENSATIONS)[number];

/** The simpler set a child picks from. */
export const KID_SENSATIONS: readonly BodySensation[] = ['tight', 'warm', 'cold', 'butterflies', 'ache'];

export const STRENGTH_MIN = 1;
export const STRENGTH_MAX = 5;
export const STRENGTH_DEFAULT = 3;

/** One place on the body: how strongly it is felt, with the sensations and feelings felt there. */
export interface BodyMark {
  region: BodyRegion;
  /** The fine place(s) on the figure (`front.chest`, two joined by `+`), when drawn on the body page. */
  spot?: string;
  /** 1..5. */
  strength: number;
  sensations: BodySensation[];
  /** Feeling concepts felt there. */
  conceptIds: string[];
  /** Pain there, 0..5, when given (body records). */
  pain?: number;
}

/** A new mark: the default strength, nothing felt yet. */
export const newMark = (region: BodyRegion, spot?: string): BodyMark => ({
  region,
  ...(spot ? { spot } : {}),
  strength: STRENGTH_DEFAULT,
  sensations: [],
  conceptIds: [],
});

export const PAIN_MAX = 5;

/** More marks than this on one entry stop being a signal. */
export const BODY_MARKS_MAX = 8;

export const isRegion = (v: unknown): v is BodyRegion => (BODY_REGIONS as readonly unknown[]).includes(v);
export const isSensation = (v: unknown): v is BodySensation => (BODY_SENSATIONS as readonly unknown[]).includes(v);

/** Keeps only valid marks, one per spot (per region without one; the first wins), at most `BODY_MARKS_MAX`. */
export function cleanMarks(raw: unknown): BodyMark[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: BodyMark[] = [];
  for (const x of raw) {
    if (typeof x !== 'object' || x === null) continue;
    const { region, spot, strength, sensations, conceptIds, pain } = x as Record<string, unknown>;
    if (!isRegion(region)) continue;
    const place = isSpot(spot) ? spot : undefined;
    const key = place ?? region;
    if (seen.has(key)) continue;
    seen.add(key);
    const hurt = typeof pain === 'number' && Number.isFinite(pain) ? Math.min(PAIN_MAX, Math.max(0, Math.round(pain))) : undefined;
    const given = typeof strength === 'number' && Number.isFinite(strength) ? Math.round(strength) : STRENGTH_DEFAULT;
    out.push({
      region,
      ...(place ? { spot: place } : {}),
      strength: Math.min(STRENGTH_MAX, Math.max(STRENGTH_MIN, given)),
      sensations: [...new Set(Array.isArray(sensations) ? sensations.filter(isSensation) : [])],
      conceptIds: [...new Set(Array.isArray(conceptIds) ? conceptIds.filter((c): c is string => typeof c === 'string' && c !== '') : [])],
      ...(hurt !== undefined ? { pain: hurt } : {}),
    });
    if (out.length === BODY_MARKS_MAX) break;
  }
  return out;
}

/** The marks with the pain of `region` set (0..5), when that region is marked. */
export const withPain = (marks: readonly BodyMark[], region: BodyRegion, pain: number): BodyMark[] =>
  cleanMarks(marks.map((m) => (m.region === region ? { ...m, pain } : m)));

/** The marks with this region set to one `sensation`, replacing what was there. */
export function withMark(marks: readonly BodyMark[], region: BodyRegion, sensation: BodySensation): BodyMark[] {
  return cleanMarks([...marks.filter((m) => m.region !== region), { ...newMark(region), sensations: [sensation] }]);
}

export const withoutMark = (marks: readonly BodyMark[], region: BodyRegion): BodyMark[] =>
  marks.filter((m) => m.region !== region);

/** A body trigger of a support scenario: the region, and the sensations it fits (any when absent). */
export interface BodyTrigger {
  regions: BodyRegion[];
  sensations?: BodySensation[];
}

export const marksMatch = (marks: readonly BodyMark[], t: BodyTrigger): boolean =>
  marks.some((m) => t.regions.includes(m.region) && m.sensations.some((s) => !t.sensations || t.sensations.includes(s)));

/** Per family, how often each region was marked: "where feelings live". */
export type BodyHeat = Map<FamilyId, Map<BodyRegion, number>>;

/** Counts the marks of live entries in [from, to], each under the family of the entry's strongest feeling. */
export function bodyHeat(entries: readonly Entry[], from: number, to: number, m: Model): BodyHeat {
  const heat: BodyHeat = new Map();
  for (const e of entries) {
    if (e.deletedAt !== undefined || e.time < from || e.time > to || !e.body.length || !e.feelings.length) continue;
    const lead = e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a));
    const family = m.concepts.find((c) => c.id === lead.conceptId)?.family;
    if (!family) continue;
    const regions = heat.get(family) ?? new Map<BodyRegion, number>();
    for (const mark of e.body) regions.set(mark.region, (regions.get(mark.region) ?? 0) + 1);
    heat.set(family, regions);
  }
  return heat;
}

export interface BodyPlace {
  region: BodyRegion;
  /** The sensation marked there most often. */
  sensation: BodySensation;
  /** Entries that marked the region, with any sensation. */
  count: number;
}

/** The most marked regions of live entries in [from, to] (of one family when given), each with its most frequent sensation. */
export function bodyTop(entries: readonly Entry[], from: number, to: number, m: Model, family?: FamilyId, limit = 3): BodyPlace[] {
  const by = new Map<BodyRegion, Map<BodySensation, number>>();
  for (const e of entries) {
    if (e.deletedAt !== undefined || e.time < from || e.time > to || !e.body.length || !e.feelings.length) continue;
    if (family) {
      const lead = e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a));
      if (m.concepts.find((c) => c.id === lead.conceptId)?.family !== family) continue;
    }
    for (const mark of e.body) {
      if (!mark.sensations.length) continue;
      const s = by.get(mark.region) ?? new Map<BodySensation, number>();
      for (const sensation of mark.sensations) s.set(sensation, (s.get(sensation) ?? 0) + 1);
      by.set(mark.region, s);
    }
  }
  return [...by]
    .map(([region, s]) => {
      const ranked = [...s].sort((a, b) => b[1] - a[1] || BODY_SENSATIONS.indexOf(a[0]) - BODY_SENSATIONS.indexOf(b[0]));
      return { region, sensation: ranked[0]![0], count: ranked.reduce((n, [, c]) => n + c, 0) };
    })
    .sort((a, b) => b.count - a.count || BODY_REGIONS.indexOf(a.region) - BODY_REGIONS.indexOf(b.region))
    .slice(0, limit);
}
