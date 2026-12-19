import { ancestorsOf, childrenOf, drillChildren, model as defaultModel, visibleTo, type Audience, type Model } from './model';

/**
 * Vocabulary growth (`.specify/emotion-model.md`, Levels - Growth): with the simple vocabulary the level
 * hides the finer feelings; a person opens them where they need them, and each finer
 * feeling they actually record counts as a request. Grown
 * concepts open their children freely; `all` opens every level.
 */
export type Grown = readonly string[] | 'all';

export interface Growth {
  /** Requests for finer words, per concept. */
  finer: Record<string, number>;
  grown: Grown;
}

/** Requests on one concept that grow it together with its siblings. */
export const GROW_AT = 3;
/** Share of the recorded feelings the requests must reach to grow every level... */
export const ALL_SHARE = 0.3;
/** ...once at least this many feelings are recorded. */
export const ALL_MIN = 10;

/** What a tap on a feeling unfolds: `drillChildren`, plus every child of a grown concept in the simple vocabulary. */
export function growChildren(id: string, aud: Audience, grown: Grown = [], m: Model = defaultModel): string[] {
  if (aud === 'kid' && (grown === 'all' || grown.includes(id))) return childrenOf(m, id).map((c) => c.id);
  return drillChildren(id, aud, m);
}

/** Whether the level hides finer feelings below this one, so a request for them makes sense. */
export const hasFiner = (id: string, aud: Audience, grown: Grown = [], m: Model = defaultModel): boolean =>
  aud === 'kid' && growChildren(id, aud, grown, m).length === 0 && childrenOf(m, id).length > 0;

/** The feelings a record asks finer words of: the parent of each recorded feeling the kid level hides. */
export function finerAsked(ids: readonly string[], m: Model = defaultModel): string[] {
  return ids.flatMap((id) => {
    const parent = ancestorsOf(id, m)[0];
    return parent === undefined || visibleTo(id, 'kid', m) ? [] : [parent];
  });
}

/**
 * Counts one request for finer words on `id` (a finer feeling picked below it). At `GROW_AT` requests the concept grows with
 * its siblings; when all requests reach `ALL_SHARE` of the `recorded` feelings (at least
 * `ALL_MIN` of them), every level grows.
 */
export function askFiner(g: Growth, id: string, recorded: number, m: Model = defaultModel): Growth {
  const asked = (g.finer[id] ?? 0) + 1;
  const finer = { ...g.finer, [id]: asked };
  if (g.grown === 'all') return { finer, grown: 'all' };
  const total = Object.values(finer).reduce((a, b) => a + b, 0);
  if (recorded >= ALL_MIN && total >= ALL_SHARE * recorded) return { finer, grown: 'all' };
  if (asked < GROW_AT) return { finer, grown: g.grown };
  const parent = m.concepts.find((c) => c.id === id)?.parent;
  const neighbours = parent === undefined ? [id] : childrenOf(m, parent).map((c) => c.id);
  return { finer, grown: [...new Set([...g.grown, id, ...neighbours])] };
}

/** A stored growth with unknown concepts and bad counts dropped. */
export function cleanGrowth(finer: unknown, grown: unknown, m: Model = defaultModel): Growth {
  const known = new Set(m.concepts.map((c) => c.id));
  const counts = typeof finer === 'object' && finer !== null ? Object.entries(finer) : [];
  return {
    finer: Object.fromEntries(counts.filter(([id, n]) => known.has(id) && Number.isInteger(n) && (n as number) > 0)),
    grown: grown === 'all' ? 'all' : Array.isArray(grown) ? [...new Set(grown.filter((id): id is string => typeof id === 'string' && known.has(id)))] : [],
  };
}
