import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import {
  type Audience,
  type Concept,
  type Model,
  CHILDREN,
  FAMILY_IDS,
  TIER_PRIOR,
  basicIds,
  drillChildren,
  tierOf,
  visibleTo,
  MAX_DEPTH,
  answerFactor,
  childrenOf,
  conceptDepth,
  districtOf,
  ringNeighbours,
  similarOf,
  model,
  modelErrors,
  modelTextKeys,
} from './model';

/**
 * Concepts that reach the top 3 (ties count against) on some answer path that
 * follows the graph from the root within `depth` questions.
 */
function reachable(m: Model, audience: Audience, depth: number): Set<string> {
  const pool: Concept[] = m.concepts.filter((c) => visibleTo(c.id, audience, m));
  const byId = new Map(m.questions.map((q) => [q.id, q]));
  const found = new Set<string>();
  const walk = (qid: string, weights: number[], asked: string[]) => {
    const q = byId.get(qid)!;
    for (const a of ['yes', 'no', 'maybe'] as const) {
      const w = weights.map((x, i) => x * answerFactor(q, a, pool[i]!));
      // Fewer than 3 others at or above x means x beats the 4th largest weight.
      const fourth = [...w].sort((a, b) => b - a)[3] ?? -Infinity;
      w.forEach((x, i) => {
        if (x > fourth) found.add(pool[i]!.id);
      });
      if (asked.length + 1 < depth) {
        for (const n of q.next) if (!asked.includes(n)) walk(n, w, [...asked, qid]);
      }
    }
  };
  walk(m.roots[audience], pool.map((c) => TIER_PRIOR[tierOf(c.id, audience, m)]), []);
  return found;
}

describe('emotion model', () => {
  it('is valid', () => {
    expect(modelErrors(model)).toEqual([]);
  });

  it('reaches every basic and middle feeling within 4 adult questions', () => {
    // A fine feeling is reached through its middle ancestor, by unfolding it.
    const hit = reachable(model, 'adult', 4);
    expect(model.concepts.filter((c) => tierOf(c.id, 'adult') !== 'fine' && !hit.has(c.id)).map((c) => c.id)).toEqual([]);
  });

  it('reaches every basic feeling within 3 kid questions', () => {
    const hit = reachable(model, 'kid', 3);
    expect(basicIds('kid').filter((id) => !hit.has(id))).toEqual([]);
  });

  it('puts every concept into exactly one district by first match', () => {
    for (const c of model.concepts) expect(districtOf(model, c)).toBeDefined();
  });

  it('reports broken references', () => {
    const broken: Model = structuredClone(model);
    broken.blends[0]!.pair = ['joy', 'nope'];
    broken.districts[0]!.neighbors = ['nowhere'];
    const errors = modelErrors(broken);
    expect(errors.some((e) => e.includes('unknown concept "nope"'))).toBe(true);
    expect(errors.some((e) => e.includes('bad neighbor "nowhere"'))).toBe(true);
  });

  describe('tree', () => {
    /** Concepts reached by tapping down from the basic feelings. */
    const unfold = (aud: Audience) => {
      const seen = new Set<string>();
      const visit = (ids: string[]) => {
        for (const id of ids) {
          seen.add(id);
          visit(drillChildren(id, aud));
        }
      };
      visit(basicIds(aud));
      return seen;
    };

    it('has eight roots, the basic feelings, in 4 + 4 order', () => {
      expect(model.concepts.filter((c) => c.parent === undefined).map((c) => c.id).sort()).toEqual([...model.basic].sort());
      expect(basicIds('adult')).toEqual(['joy', 'calm', 'in_between', 'out_of_sorts', 'sadness', 'fear', 'anger', 'disgust']);
      expect(basicIds('kid')).toEqual(['joy', 'calm', 'surprise', 'out_of_sorts', 'sadness', 'fear', 'anger', 'disgust']);
    });

    it('derives the level from the depth, for a child with surprise as a root', () => {
      expect(['joy', 'worry', 'nervous'].map((id) => tierOf(id, 'adult'))).toEqual(['basic', 'middle', 'fine']);
      expect(['in_between', 'surprise', 'startled'].map((id) => tierOf(id, 'adult'))).toEqual(['basic', 'middle', 'fine']);
      expect(['surprise', 'startled', 'confusion', 'in_between'].map((id) => tierOf(id, 'kid'))).toEqual(['basic', 'middle', 'fine', 'fine']);
    });

    it('keeps every parent at 2-12 children and crosses families only below a root', () => {
      for (const c of model.concepts) {
        const n = childrenOf(model, c.id).length;
        if (n) expect(n, c.id).toBeGreaterThanOrEqual(CHILDREN.min);
        expect(n, c.id).toBeLessThanOrEqual(CHILDREN.max);
        const up = model.concepts.find((x) => x.id === c.parent);
        if (up && up.family !== c.family) expect(up.parent, c.id).toBeUndefined();
      }
    });

    it('has no cycles and stays within the depth limit', () => {
      for (const c of model.concepts) expect(conceptDepth(model, c), c.id).toBeLessThanOrEqual(MAX_DEPTH);
    });

    it('resolves every parent and similar id', () => {
      const ids = new Set(model.concepts.map((c) => c.id));
      for (const c of model.concepts) {
        if (c.parent) expect(ids.has(c.parent), c.id).toBe(true);
        expect(c.similar.length, c.id).toBeGreaterThanOrEqual(1);
        expect(similarOf(model, c.id).every(Boolean), c.id).toBe(true);
      }
    });

    it('reaches every concept by unfolding the basic feelings', () => {
      expect(unfold('adult').size).toBe(model.concepts.length);
    });

    it('lets a child unfold exactly the basic and middle levels', () => {
      const hit = unfold('kid');
      expect([...hit].every((id) => tierOf(id, 'kid') !== 'fine')).toBe(true);
      expect(model.concepts.filter((c) => visibleTo(c.id, 'kid') && !hit.has(c.id)).map((c) => c.id)).toEqual([]);
      expect(drillChildren('surprise', 'kid')).toEqual(['startled', 'amazed', 'shocked']);
      expect(drillChildren('worry', 'kid')).toEqual([]);
    });

    it('reports a root that is not a basic feeling', () => {
      const broken: Model = structuredClone(model);
      delete broken.concepts.find((c) => c.id === 'worry')!.parent;
      expect(modelErrors(broken).some((e) => e.includes('"worry": a root that is not a basic feeling'))).toBe(true);
    });

    it('reports a parent cycle', () => {
      const broken: Model = structuredClone(model);
      broken.concepts.find((c) => c.id === 'sadness')!.parent = 'dejection';
      expect(modelErrors(broken).some((e) => e.includes('parent cycle'))).toBe(true);
    });
  });

  it('closes the family ring with body beside loss', () => {
    expect(model.ring).toHaveLength(FAMILY_IDS.length + 1);
    expect(ringNeighbours(model, 'loss')).toContain('body');
    const [first, last] = [model.ring[0]!, model.ring.at(-1)!];
    expect(ringNeighbours(model, first)[0]).toBe(last);
    expect(ringNeighbours(model, last)[1]).toBe(first);
  });

  it('has complete English text', () => {
    const texts: Record<string, string> = en;
    const missing = modelTextKeys(model).filter((k) => !texts[k]?.trim());
    expect(missing).toEqual([]);
  });
});
