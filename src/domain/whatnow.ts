import { MAIN_AREAS, type AreaId } from './area';
import type { Entry } from './entry';
import { GOALS, model as defaultModel, type Goal, type Model } from './model';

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
