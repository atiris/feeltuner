import { cleanAreas, otherKey, ownAreas, type AreaId } from './area';
import { hasFeelings, moodOf, type Entry } from './entry';
import { FAMILY_IDS, model as defaultModel, type FamilyId, type Model } from './model';

export type Bucket = 'week' | 'month';

/** Start of the local week (Monday) or month containing the time. */
export function bucketStart(time: number, bucket: Bucket): number {
  const d = new Date(time);
  if (bucket === 'month') return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}

const nextBucket = (start: number, bucket: Bucket): number => {
  const d = new Date(start);
  return bucket === 'month'
    ? new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getTime();
};

/** Live entries with feelings: body and day records never count in the feeling stats. */
const live = (entries: readonly Entry[]): Entry[] => entries.filter((e) => e.deletedAt === undefined && hasFeelings(e));

export interface FamilyShares {
  start: number;
  /** Intensity-weighted share per family, summing to 1 (all 0 for a bucket without entries). */
  shares: Record<FamilyId, number>;
  /** Entries in the bucket. */
  count: number;
}

export interface IntensityPoint {
  start: number;
  /** Mean feeling intensity (1..5), null for a bucket without entries. */
  mean: number | null;
}

/** Every bucket from the first entry to the last, empty ones included so the time axis is even. */
function buckets(entries: readonly Entry[], bucket: Bucket): { start: number; entries: Entry[] }[] {
  const all = live(entries);
  if (!all.length) return [];
  const first = bucketStart(Math.min(...all.map((e) => e.time)), bucket);
  const last = bucketStart(Math.max(...all.map((e) => e.time)), bucket);
  const out: { start: number; entries: Entry[] }[] = [];
  for (let s = first; s <= last; s = nextBucket(s, bucket)) out.push({ start: s, entries: [] });
  const at = new Map(out.map((b) => [b.start, b]));
  for (const e of all) at.get(bucketStart(e.time, bucket))!.entries.push(e);
  return out;
}

export function familyShares(entries: readonly Entry[], bucket: Bucket, m: Model = defaultModel): FamilyShares[] {
  const family = new Map(m.concepts.map((c) => [c.id, c.family]));
  return buckets(entries, bucket).map(({ start, entries: es }) => {
    const sums = Object.fromEntries(FAMILY_IDS.map((f) => [f, 0])) as Record<FamilyId, number>;
    let total = 0;
    for (const e of es) {
      for (const f of e.feelings) {
        const fam = family.get(f.conceptId);
        if (fam) {
          sums[fam] += f.intensity;
          total += f.intensity;
        }
      }
    }
    for (const f of FAMILY_IDS) sums[f] = total ? sums[f] / total : 0;
    return { start, shares: sums, count: es.length };
  });
}

export function intensityTrend(entries: readonly Entry[], bucket: Bucket): IntensityPoint[] {
  return buckets(entries, bucket).map(({ start, entries: es }) => {
    const all = es.flatMap((e) => e.feelings.map((f) => f.intensity));
    return { start, mean: all.length ? all.reduce((a, b) => a + b, 0) / all.length : null };
  });
}

export interface AreaStat {
  area: AreaId;
  /** For `other` only: the repeated text this row stands for; the plain `other` row has none. */
  otherText?: string;
  /** Entries that name the area. */
  count: number;
  /** Share of the entries that name any area (an entry with two areas counts in both). */
  share: number;
  /** Mean valence of those entries, -1..1. */
  valence: number;
  /** The feelings that dominate the area, by number of entries. */
  top: ConceptCount[];
}

/** Where the feelings come from over the given entries, the most named area first. */
export function areaStats(entries: readonly Entry[], topLimit = 3, m: Model = defaultModel): AreaStat[] {
  const own = new Map(ownAreas(entries).map((o) => [o.key, o.text]));
  const by = new Map<string, { area: AreaId; otherText: string | undefined; list: Entry[] }>();
  let named = 0;
  for (const e of live(entries)) {
    const areas = cleanAreas(e.areas);
    if (!areas || !moodOf(e.feelings, m)) continue;
    named += 1;
    for (const a of areas) {
      const text = a === 'other' && e.areaOther ? own.get(otherKey(e.areaOther)) : undefined;
      const id = text === undefined ? a : `other:${otherKey(text)}`;
      const row = by.get(id) ?? { area: a, otherText: text, list: [] };
      row.list.push(e);
      by.set(id, row);
    }
  }
  return [...by.values()]
    .map(({ area, otherText, list }) => ({
      area,
      ...(otherText === undefined ? {} : { otherText }),
      count: list.length,
      share: list.length / named,
      valence: list.reduce((s, e) => s + moodOf(e.feelings, m)!.valence, 0) / list.length,
      top: topConcepts(list, topLimit),
    }))
    .sort((a, b) => b.count - a.count || a.area.localeCompare(b.area) || (a.otherText ?? '').localeCompare(b.otherText ?? ''));
}

export interface ConceptCount {
  conceptId: string;
  /** Entries that hold the concept. */
  count: number;
}

export function topConcepts(entries: readonly Entry[], limit = 5): ConceptCount[] {
  const counts = new Map<string, number>();
  for (const e of live(entries)) {
    for (const id of new Set(e.feelings.map((f) => f.conceptId))) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts]
    .map(([conceptId, count]) => ({ conceptId, count }))
    .sort((a, b) => b.count - a.count || a.conceptId.localeCompare(b.conceptId))
    .slice(0, limit);
}

export interface TagCell {
  tag: string;
  /** Entries with this feeling and this tag. */
  count: number;
}

export interface ConceptTagRow {
  conceptId: string;
  /** Entries that hold the feeling: the denominator of every cell in the row. */
  total: number;
  cells: TagCell[];
}

/** For the top feelings, how often each of the most used tags goes with them; counts, not percentages. */
export function conceptTagTable(entries: readonly Entry[], concepts = 5, tags = 4): { tags: string[]; rows: ConceptTagRow[] } {
  const tagged = live(entries).filter((e) => e.tag);
  const tagCounts = new Map<string, number>();
  for (const e of tagged) tagCounts.set(e.tag, (tagCounts.get(e.tag) ?? 0) + 1);
  const columns = [...tagCounts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, tags)
    .map(([tag]) => tag);
  const rows = topConcepts(entries, concepts).map(({ conceptId, count }) => ({
    conceptId,
    total: count,
    cells: columns.map((tag) => ({
      tag,
      count: tagged.filter((e) => e.tag === tag && e.feelings.some((f) => f.conceptId === conceptId)).length,
    })),
  }));
  return { tags: columns, rows };
}
