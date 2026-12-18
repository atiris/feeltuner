import { growChildren, type Grown } from './growth';
import { ancestorsOf, basicIds, model as defaultModel, type Audience, type Model } from './model';

/**
 * The drill-down picker (`.specify/home-and-records.md`, Drill-down): a tap on a feeling
 * marks it and unfolds its children, a tap on a child goes one level deeper, and a
 * second tap on the marked feeling pours it. The marked feeling is the last of `path`;
 * an empty path shows the basic feelings.
 */
export interface DrillState {
  path: readonly string[];
}

export const DRILL_ROOT: DrillState = { path: [] };

/** The marked feeling, null on the basic feelings. */
export const markedOf = (state: DrillState): string | null => state.path.at(-1) ?? null;

/** The drops a tap can mark: the basic feelings, else the marked feeling's children, `grown` ones included. */
export function shown(state: DrillState, aud: Audience, grown: Grown = [], m: Model = defaultModel): string[] {
  const marked = markedOf(state);
  return marked === null ? basicIds(aud, m) : growChildren(marked, aud, grown, m);
}

/**
 * One tap: on the marked feeling it pours it (the state stays, the caller decides what
 * comes next), on a crumb of the path it goes back there, on a shown drop it marks it.
 * Anything else changes nothing.
 */
export function tap(state: DrillState, id: string, aud: Audience, grown: Grown = [], m: Model = defaultModel): { state: DrillState; pour: string | null } {
  if (markedOf(state) === id) return { state, pour: id };
  const at = state.path.indexOf(id);
  if (at >= 0) return { state: { path: state.path.slice(0, at + 1) }, pour: null };
  if (shown(state, aud, grown, m).includes(id)) return { state: { path: [...state.path, id] }, pour: null };
  return { state, pour: null };
}

/** The drill path that marks `id`: from the basic feeling above it (or `id` itself when it has none) down to it. */
export function pathTo(id: string, aud: Audience, m: Model = defaultModel): string[] {
  const chain = [...ancestorsOf(id, m).reverse(), id];
  const basic = basicIds(aud, m);
  let from = 0;
  chain.forEach((c, i) => {
    if (basic.includes(c)) from = i;
  });
  return chain.slice(from);
}

/** One level up; the basic feelings stay where they are. */
export const up = (state: DrillState): DrillState => (state.path.length ? { path: state.path.slice(0, -1) } : state);
