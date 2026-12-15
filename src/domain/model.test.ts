import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import {
  type Audience,
  type Concept,
  type Model,
  LEVEL_PRIOR,
  answerFactor,
  districtOf,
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
      w.forEach((x, i) => {
        if (w.filter((y, j) => j !== i && y >= x).length < 3) found.add(pool[i]!.id);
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

  it('has complete English text', () => {
    const texts: Record<string, string> = en;
    const missing = modelTextKeys(model).filter((k) => !texts[k]?.trim());
    expect(missing).toEqual([]);
  });
});
