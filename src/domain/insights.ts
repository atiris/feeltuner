import { cleanAreas, type AreaId } from './area';
import type { BodyRegion, BodySensation } from './body';
import { moodOf, type Entry } from './entry';
import { dayKey } from './journal';
import type { DayReward } from './rewards';
import type { SourceSign } from './sources';
import type { EnvChip } from './compass';
import type { PartnerEntry } from './partner';
import { RELATIONSHIP_NEEDS, type RelationshipNeed } from './share';
import { model as defaultModel, type FamilyId, type Model } from './model';

/** How far back the noticings look. */
export const INSIGHT_DAYS = 90;
/** A noticing needs at least this many entries behind it. */
export const INSIGHT_MIN = 5;

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night';

/** A plain sentence found in the entries: `n` of `of` entries, never a cause. */
export type Insight =
  | { kind: 'areaHard' | 'areaSoft'; area: AreaId; n: number; of: number }
  | { kind: 'body'; family: FamilyId; region: BodyRegion; sensation: BodySensation; n: number; of: number }
  | { kind: 'daypart'; part: DayPart; n: number; of: number };

export const dayPartOf = (time: number): DayPart => {
  const h = new Date(time).getHours();
  return h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
};

const SHOWN = 3;

/** Up to three noticings over the last 90 days, only where at least five entries stand behind them. */
export function insights(entries: readonly Entry[], now: number, m: Model = defaultModel): Insight[] {
  const from = now - INSIGHT_DAYS * 86_400_000;
  const recent = entries.filter((e) => e.deletedAt === undefined && e.time >= from && e.time <= now);
  const valence = new Map(recent.map((e) => [e.id, moodOf(e.feelings, m)?.valence ?? null]));
  const found: Insight[] = [];

  const byArea = new Map<AreaId, Entry[]>();
  for (const e of recent) {
    if (valence.get(e.id) === null) continue;
    for (const a of cleanAreas(e.areas) ?? []) if (a !== 'unknown' && a !== 'other') byArea.set(a, [...(byArea.get(a) ?? []), e]);
  }
  const areaPick = (sign: 1 | -1, kind: 'areaHard' | 'areaSoft', skip?: AreaId): Insight | undefined => {
    const best = [...byArea]
      .filter(([a, list]) => a !== skip && list.length >= INSIGHT_MIN)
      .map(([area, list]) => ({ area, of: list.length, n: list.filter((e) => valence.get(e.id)! * sign > 0).length }))
      .filter((x) => x.n >= INSIGHT_MIN && x.n / x.of >= 0.6)
      .sort((a, b) => b.n / b.of - a.n / a.of || b.n - a.n || a.area.localeCompare(b.area))[0];
    return best && { kind, ...best };
  };
  const hard = areaPick(-1, 'areaHard');
  if (hard && hard.kind === 'areaHard') found.push(hard);
  const soft = areaPick(1, 'areaSoft', hard && 'area' in hard ? hard.area : undefined);
  if (soft) found.push(soft);

  const familyOf = new Map(m.concepts.map((c) => [c.id, c.family]));
  const withBody = new Map<FamilyId, Entry[]>();
  for (const e of recent) {
    if (!e.body.length || !e.feelings.length) continue;
    const lead = e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a));
    const family = familyOf.get(lead.conceptId);
    if (family) withBody.set(family, [...(withBody.get(family) ?? []), e]);
  }
  const bodyBest = [...withBody]
    .filter(([, list]) => list.length >= INSIGHT_MIN)
    .flatMap(([family, list]) => {
      const counts = new Map<string, number>();
      for (const e of list) for (const k of new Set(e.body.filter((b) => b.sensation).map((b) => `${b.region}|${b.sensation}`))) counts.set(k, (counts.get(k) ?? 0) + 1);
      return [...counts].map(([k, n]) => {
        const [region, sensation] = k.split('|') as [BodyRegion, BodySensation];
        return { kind: 'body' as const, family, region, sensation, n, of: list.length };
      });
    })
    .filter((x) => x.n >= 3 && x.n / x.of >= 0.4)
    .sort((a, b) => b.n / b.of - a.n / a.of || b.n - a.n || `${a.family}${a.region}`.localeCompare(`${b.family}${b.region}`))[0];
  if (bodyBest) found.push(bodyBest);


  const moods = recent.filter((e) => valence.get(e.id) !== null);
  const overall = moods.length ? moods.filter((e) => valence.get(e.id)! < 0).length / moods.length : 0;
  const parts = new Map<DayPart, Entry[]>();
  for (const e of moods) parts.set(dayPartOf(e.time), [...(parts.get(dayPartOf(e.time)) ?? []), e]);
  const partBest = [...parts]
    .filter(([, list]) => list.length >= INSIGHT_MIN)
    .map(([part, list]) => ({ kind: 'daypart' as const, part, of: list.length, n: list.filter((e) => valence.get(e.id)! < 0).length }))
    .filter((x) => x.n / x.of >= overall + 0.2)
    .sort((a, b) => b.n / b.of - a.n / a.of || a.part.localeCompare(b.part))[0];
  if (partBest) found.push(partBest);

  return found.slice(0, SHOWN);
}

/** A source tag needs this many days behind its pattern. */
export const SOURCE_PATTERN_MIN = 5;
const SOURCE_PATTERNS_SHOWN = 3;

/** "Tag + went with this district on `n` of `of` days": a count of days, never a cause. */
export interface SourcePattern {
  tag: string;
  sign: SourceSign;
  district: string;
  n: number;
  of: number;
}

/**
 * Per tag and sign: the district that led on most of the days the tag was recorded, only
 * where at least five of those days have a district and it led on at least half of them.
 * `days` are the profile's reward days (`rewards(...).days`); best first.
 */
export function allSourcePatterns(records: readonly Entry[], days: readonly DayReward[]): SourcePattern[] {
  const districtOfDay = new Map(days.flatMap((d) => (d.district ? [[d.key, d.district] as const] : [])));
  const tagDays = new Map<string, Set<string>>();
  for (const e of records) {
    if (e.deletedAt !== undefined) continue;
    const key = e.day ?? dayKey(e.time);
    for (const s of e.sources ?? []) {
      const id = `${s.sign}${s.tag}`;
      tagDays.set(id, (tagDays.get(id) ?? new Set()).add(key));
    }
  }
  const found: SourcePattern[] = [];
  for (const [id, keys] of tagDays) {
    const districts = [...keys].flatMap((k) => districtOfDay.get(k) ?? []);
    if (districts.length < SOURCE_PATTERN_MIN) continue;
    const counts = new Map<string, number>();
    for (const d of districts) counts.set(d, (counts.get(d) ?? 0) + 1);
    const [district, n] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]!;
    if (n * 2 >= districts.length) found.push({ tag: id.slice(1), sign: id[0] as SourceSign, district, n, of: districts.length });
  }
  return found.sort((a, b) => b.n / b.of - a.n / a.of || b.n - a.n || `${a.tag}${a.sign}`.localeCompare(`${b.tag}${b.sign}`));
}

/** The patterns shown on the stats page: the three most telling. */
export const sourcePatterns = (records: readonly Entry[], days: readonly DayReward[]): SourcePattern[] =>
  allSourcePatterns(records, days).slice(0, SOURCE_PATTERNS_SHOWN);

/** The profile's most telling `+` tags with the district they went with, at most `max`. */
export const topPlusSources = (records: readonly Entry[], days: readonly DayReward[], max = 3): { tag: string; district: string }[] =>
  allSourcePatterns(records, days)
    .filter((p) => p.sign === '+')
    .slice(0, max)
    .map(({ tag, district }) => ({ tag, district }));

/** "This chip went with this district on `n` of `of` days": a count of days, never a cause. */
export interface EnvPattern {
  chip: EnvChip;
  district: string;
  n: number;
  of: number;
}

/**
 * Per environment chip: the district that led on most of the days with the chip, only
 * where at least five of those days have a district; best first. `days` are the profile's
 * reward days (`rewards(...).days`).
 */
export function envPatterns(records: readonly Entry[], days: readonly DayReward[]): EnvPattern[] {
  const districtOfDay = new Map(days.flatMap((d) => (d.district ? [[d.key, d.district] as const] : [])));
  const chipDays = new Map<EnvChip, Set<string>>();
  for (const e of records) {
    if (e.kind !== 'day' || e.deletedAt !== undefined || !e.day) continue;
    for (const c of e.env ?? []) chipDays.set(c, (chipDays.get(c) ?? new Set()).add(e.day));
  }
  const found: EnvPattern[] = [];
  for (const [chip, keys] of chipDays) {
    const districts = [...keys].flatMap((k) => districtOfDay.get(k) ?? []);
    if (districts.length < SOURCE_PATTERN_MIN) continue;
    const counts = new Map<string, number>();
    for (const d of districts) counts.set(d, (counts.get(d) ?? 0) + 1);
    const [district, n] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]!;
    found.push({ chip, district, n, of: districts.length });
  }
  return found.sort((a, b) => b.n / b.of - a.n / a.of || b.n - a.n || a.chip.localeCompare(b.chip));
}

/** A give need needs this many partner records behind it. */
export const GIVE_MIN = 3;

/** The need named most often in "what I would like to give" over the last 90 days, from 3 records; `of` counts the records that name one. */
export function partnerGive(records: readonly Pick<PartnerEntry, 'time' | 'give'>[], now: number): { need: RelationshipNeed; n: number; of: number } | undefined {
  const from = now - INSIGHT_DAYS * 86_400_000;
  const given = records.filter((r) => r.time >= from && r.time <= now && r.give.length > 0);
  const counts = new Map<RelationshipNeed, number>();
  for (const r of given) for (const need of new Set(r.give)) counts.set(need, (counts.get(need) ?? 0) + 1);
  const best = [...counts].sort((a, b) => b[1] - a[1] || RELATIONSHIP_NEEDS.indexOf(a[0]) - RELATIONSHIP_NEEDS.indexOf(b[0]))[0];
  return best && best[1] >= GIVE_MIN ? { need: best[0], n: best[1], of: given.length } : undefined;
}
