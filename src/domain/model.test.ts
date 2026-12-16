import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import {
  type Audience,
  type Concept,
  type Model,
  FAMILY_IDS,
  LEVEL_PRIOR,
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
  const pool: Concept[] = m.concepts.filter((c) => audience === 'adult' || c.level === 'core');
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
  walk(m.roots[audience], pool.map((c) => LEVEL_PRIOR[c.level]), []);
  return found;
}

describe('emotion model', () => {
  it('is valid', () => {
    expect(modelErrors(model)).toEqual([]);
  });

  it('reaches every adult concept within 4 questions', () => {
    const hit = reachable(model, 'adult', 4);
    expect(model.concepts.map((c) => c.id).filter((id) => !hit.has(id))).toEqual([]);
  });

  it('reaches every core concept within 3 kid questions', () => {
    const hit = reachable(model, 'kid', 3);
    const core = model.concepts.filter((c) => c.level === 'core').map((c) => c.id);
    expect(core.length).toBeGreaterThanOrEqual(6);
    expect(core.filter((id) => !hit.has(id))).toEqual([]);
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
    /** Concepts reached by unfolding every family from its top feelings, kid mode keeps core only. */
    const unfold = (keep: (c: Concept) => boolean) => {
      const seen = new Set<string>();
      const visit = (cs: Concept[]) => {
        for (const c of cs.filter(keep)) {
          seen.add(c.id);
          visit(childrenOf(model, { concept: c.id }));
        }
      };
      for (const f of FAMILY_IDS) visit(childrenOf(model, { family: f }));
      return seen;
    };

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

    it('never leaves a parent with a single child', () => {
      for (const c of model.concepts) expect(childrenOf(model, { concept: c.id }).length, c.id).not.toBe(1);
    });

    it('reaches every concept by unfolding the families', () => {
      expect(unfold(() => true).size).toBe(model.concepts.length);
    });

    it('reaches every core concept in kid mode', () => {
      const hit = unfold((c) => c.level === 'core');
      expect(model.concepts.filter((c) => c.level === 'core' && !hit.has(c.id)).map((c) => c.id)).toEqual([]);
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
