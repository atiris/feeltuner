import { describe, expect, it } from 'vitest';
import { model } from './model';
import { suggestScenarios, type SupportInput } from './support';

const input = (concept: string, intensity = 3, over: Partial<SupportInput> = {}): SupportInput => ({
  feelings: [{ conceptId: concept, intensity }],
  bodyStates: [],
  body: [],
  districtId: null,
  history: [],
  audience: 'self',
  ...over,
});

describe('suggestScenarios', () => {
  it('matches triggers and returns at most three', () => {
    const r = suggestScenarios(input('worry', 2));
    expect(r.scenarioIds).toContain('worry_time');
    expect(r.scenarioIds.length).toBeLessThanOrEqual(3);
    expect(r.reasonCodes).toHaveLength(r.scenarioIds.length);
  });

  it('skips a scenario whose avoid_when holds', () => {
    const scenarios = model.scenarios.filter((s) => s.id === 'worry_time');
    const m = { ...model, scenarios };
    const calm = suggestScenarios({ ...input('worry', 2), feelings: [{ conceptId: 'worry', intensity: 2 }] }, m);
    expect(calm.scenarioIds).toEqual(['worry_time']);
    const both = suggestScenarios(
      { ...input('worry', 2), feelings: [{ conceptId: 'worry', intensity: 2 }, { conceptId: 'panic', intensity: 2 }] },
      m,
    );
    expect(both.scenarioIds).toEqual([]);
  });

  it('offers only body and people scenarios in a safety state', () => {
    const r = suggestScenarios(input('panic', 5));
    expect(r.urgency).toBe('safety');
    expect(r.scenarioIds.length).toBeGreaterThan(0);
    for (const id of r.scenarioIds) {
      expect(['body', 'reconnect']).toContain(model.scenarios.find((s) => s.id === id)!.goal);
    }
  });

  it('puts the scenario of a body mark first, with the body reason', () => {
    const r = suggestScenarios(input('anxiety', 3, { body: [{ region: 'chest', sensation: 'tight' }] }));
    expect(r.scenarioIds[0]).toBe('chest_slow_breath');
    expect(r.reasonCodes[0]).toBe('body');
    const other = suggestScenarios(input('anxiety', 3, { body: [{ region: 'chest', sensation: 'warm' }] }));
    expect(other.scenarioIds).not.toContain('chest_slow_breath');
    const child = suggestScenarios(input('fear', 3, { audience: 'child', body: [{ region: 'stomach', sensation: 'butterflies' }] }));
    expect(child.scenarioIds[0]).toBe('child_tummy_hand');
  });

  it('separates the audiences', () => {
    const child = suggestScenarios(input('fear', 3, { audience: 'child' }));
    expect(child.scenarioIds.length).toBeGreaterThan(0);
    for (const id of child.scenarioIds) expect(model.scenarios.find((s) => s.id === id)!.for).toBe('child');
  });
});
