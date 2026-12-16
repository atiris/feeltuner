import { MAIN_AREAS, type AreaId } from './area';
import type { Entry } from './entry';
import { dayKeyOf, shiftDay } from './day';
import { GOALS, model as defaultModel, type FamilyId, type Goal, type Model } from './model';

/** Concepts that get the calm safety card with help lines next to their advice. */
export const SAFETY_CONCEPTS: readonly string[] = ['hopelessness', 'panic'];

export const needsSafetyCard = (conceptIds: readonly string[]): boolean =>
  conceptIds.some((id) => SAFETY_CONCEPTS.includes(id));

/** The key of a "did it help?" tap on an entry. */
export const helpedKey = (conceptId: string, goal: Goal): string => `${conceptId}.${goal}`;

/** The entry with one tap set; tapping the same answer again clears it. */
export function withHelped(entry: Entry, conceptId: string, goal: Goal, helped: boolean): Entry {
  const key = helpedKey(conceptId, goal);
  const next = { ...entry.helped };
  if (next[key] === helped) delete next[key];
  else next[key] = helped;
  const { helped: _old, ...rest } = entry;
  return Object.keys(next).length ? { ...rest, helped: next } : rest;
}

/** Goals that helped for this concept more often than not, best first. */
export function usuallyHelps(entries: readonly Entry[], conceptId: string, m: Model = defaultModel): Goal[] {
  const score = new Map<Goal, number>();
  for (const e of entries) {
    for (const goal of GOALS) {
      const tap = e.helped?.[helpedKey(conceptId, goal)];
      if (tap !== undefined) score.set(goal, (score.get(goal) ?? 0) + (tap ? 1 : -1));
    }
  }
  const order = m.advice.find((a) => a.kind === 'concept' && a.id === conceptId)?.steps ?? [];
  return [...score]
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([goal]) => goal);
}

/** The tags most often written on other entries of this concept: what usually leads here. */
export function ledHere(entries: readonly Entry[], conceptId: string, exceptId?: string, limit = 3): string[] {
  const count = new Map<string, number>();
  for (const e of entries) {
    if (e.id === exceptId || !e.tag || !e.feelings.some((f) => f.conceptId === conceptId)) continue;
    count.set(e.tag, (count.get(e.tag) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([tag]) => tag);
}

/** Areas with a reviewed step of their own: the main areas and the kid ones; "unknown" and "other" get none. */
export const AREA_STEP_AREAS: readonly AreaId[] = [...MAIN_AREAS, 'school', 'play', 'body'];

/** The first area of an entry that has an area step. */
export const areaStepOf = (areas: readonly AreaId[] | undefined): AreaId | undefined =>
  areas?.find((a) => AREA_STEP_AREAS.includes(a));

/** Families that make a day "low" when they lead it; the anchor card answers them. */
export const LOW_FAMILIES: readonly FamilyId[] = ['obstacle', 'loss'];
const LOW_DAYS = 3;

/** The family with the largest intensity-weighted share on each local day that has feelings. */
function leadingFamilyByDay(entries: readonly Entry[], m: Model): Map<string, FamilyId> {
  const family = new Map(m.concepts.map((c) => [c.id, c.family]));
  const sums = new Map<string, Map<FamilyId, number>>();
  for (const e of entries) {
    if (e.deletedAt !== undefined) continue;
    const day = dayKeyOf(e.time);
    const sum = sums.get(day) ?? new Map<FamilyId, number>();
    for (const f of e.feelings) {
      const fam = family.get(f.conceptId);
      if (fam) sum.set(fam, (sum.get(fam) ?? 0) + f.intensity);
    }
    sums.set(day, sum);
  }
  const lead = new Map<string, FamilyId>();
  for (const [day, sum] of sums) {
    const top = [...sum].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    if (top) lead.set(day, top[0]);
  }
  return lead;
}

/**
 * Whether obstacle or loss feelings lead each of the last 3 days. Today may still be
 * empty: then the window is the 3 days before it. A day without feelings breaks the run.
 */
export function lowDaysLead(entries: readonly Entry[], now: number, m: Model = defaultModel): boolean {
  const lead = leadingFamilyByDay(entries, m);
  const today = dayKeyOf(now);
  const end = lead.has(today) ? today : shiftDay(today, -1);
  return Array.from({ length: LOW_DAYS }, (_, i) => lead.get(shiftDay(end, -i))).every(
    (f) => f !== undefined && LOW_FAMILIES.includes(f),
  );
}

/** One of the person's own anchors or wins, chosen for the low-days card. */
export interface AnchorPick {
  /** Stable id of the text, for "shown today". */
  id: string;
  day: string;
  text: string;
}

/**
 * The newest own anchor or win that was not shown today, when low feelings have led the
 * last 3 days; null otherwise. Rules only: the texts never go to a model.
 */
export function anchorCard(records: readonly Entry[], now: number, shown: readonly string[], m: Model = defaultModel): AnchorPick | null {
  if (!lowDaysLead(records, now, m)) return null;
  const days = records
    .filter((e) => e.kind === 'day' && e.deletedAt === undefined && e.day)
    .sort((a, b) => (a.day! < b.day! ? 1 : a.day! > b.day! ? -1 : 0));
  for (const e of days) {
    const picks = [
      ...(e.anchor ? [{ id: `${e.id}:anchor`, day: e.day!, text: e.anchor }] : []),
      ...(e.wins ?? []).map((text, i) => ({ id: `${e.id}:win:${i}`, day: e.day!, text })),
    ];
    const pick = picks.find((p) => !shown.includes(p.id));
    if (pick) return pick;
  }
  return null;
}

/** Days with an anchor or a win in the last 14 days up to `now`; the advice rules read the count. */
export function anchorDaysCount(records: readonly Entry[], now: number): number {
  const to = dayKeyOf(now);
  const from = shiftDay(to, -13);
  return records.filter((e) => e.kind === 'day' && e.deletedAt === undefined && !!e.day && e.day >= from && e.day <= to && (!!e.anchor || !!e.wins?.length)).length;
}
