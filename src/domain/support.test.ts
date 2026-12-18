import { describe, expect, it } from 'vitest';
import { newMark } from './body';
import type { Entry } from './entry';
import { model } from './model';
import { reasonHits, suggestScenarios, type SupportInput } from './support';

const input = (concept: string, intensity = 3, over: Partial<SupportInput> = {}): SupportInput => ({
  feelings: [{ conceptId: concept, intensity }],
  bodyStates: [],
  areas: [],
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

  it('offers a prevention scenario for a drift or a long stay only, with the trend reason', () => {
    const pick = (over: Partial<SupportInput>) => {
      const r = suggestScenarios(input('calm', 2, over));
      return Object.fromEntries(r.scenarioIds.map((id, i) => [id, r.reasonCodes[i]]));
    };
    expect(pick({ driftToward: 'crossroads', feelings: [{ conceptId: 'surprise', intensity: 3 }] })).toMatchObject({ prevent_crossroads: 'trend' });
    expect(pick({ dwell: { district: 'lowlands', days: 14 } })).toMatchObject({ long_stay_lowlands: 'trend' });
    const quiet = Object.keys(pick({ dwell: { district: 'lowlands', days: 13 } }));
    expect(quiet.filter((id) => id.startsWith('prevent_') || id.startsWith('long_stay_'))).toEqual([]);
  });

  it('adds the general reason to the anchor scenarios only while anchor days are scarce', () => {
    const only = { ...model, scenarios: model.scenarios.filter((s) => s.id === 'gratitude_three') };
    const hits = (anchorDays?: number) =>
      reasonHits(only.scenarios[0]!, input('gratitude', 3, { anchorDays }), only).filter(([, code]) => code === 'general');
    expect(hits(1)).toHaveLength(1);
    expect(hits(2)).toHaveLength(0);
    expect(hits(undefined)).toHaveLength(0);
  });

  it('adds the body reason to the calming scenarios when the mental load is high', () => {
    const now = new Date(2026, 11, 16, 14).getTime();
    const worry = model.scenarios.find((s) => s.id === 'worry_time')!;
    const rest = model.scenarios.find((s) => s.id === 'gratitude_three')!;
    const body = (load: SupportInput['load']) =>
      reasonHits(worry, input('worry', 2, { now, load }), model).filter(([, code]) => code === 'body');
    const heavy = { calm: [{ day: '2026-12-16', value: 2 }, { day: '2026-12-15', value: 3 }], focus: [], parked: 0 };
    expect(body(heavy)).toHaveLength(1);
    expect(body({ ...heavy, calm: [], parked: 7 })).toHaveLength(1);
    expect(body({ calm: [], focus: [], parked: 6 })).toHaveLength(0);
    expect(body(undefined)).toHaveLength(0);
    expect(reasonHits(rest, input('worry', 2, { now, load: heavy }), model).filter(([, c]) => c === 'body')).toHaveLength(0);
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
    const r = suggestScenarios(input('anxiety', 3, { body: [{ ...newMark('chest'), sensations: ['tight'] }] }));
    expect(r.scenarioIds[0]).toBe('chest_slow_breath');
    expect(r.reasonCodes[0]).toBe('body');
    const other = suggestScenarios(input('anxiety', 3, { body: [{ ...newMark('chest'), sensations: ['warm'] }] }));
    expect(other.scenarioIds).not.toContain('chest_slow_breath');
    const child = suggestScenarios(input('fear', 3, { audience: 'child', body: [{ ...newMark('stomach'), sensations: ['butterflies'] }] }));
    expect(child.scenarioIds[0]).toBe('child_tummy_hand');
  });

  it('picks area steps with the area reason, and only for the named area', () => {
    const work = suggestScenarios(input('stress', 2, { areas: ['work'] }));
    expect(work.scenarioIds).toContain('decompress_after_work');
    expect(work.reasonCodes[work.scenarioIds.indexOf('decompress_after_work')]).toBe('area');
    const kids = suggestScenarios(input('anger', 3, { areas: ['kids'] }));
    expect(kids.scenarioIds).toContain('kids_calm_first');
    const none = suggestScenarios(input('stress', 2));
    expect(none.scenarioIds).not.toContain('decompress_after_work');
    expect(none.scenarioIds).not.toContain('kids_calm_first');
  });

  it('counts a frequent area over the last 7 days only', () => {
    const now = Date.UTC(2026, 11, 15, 12);
    const at = (daysAgo: number, areas: Entry['areas']): Entry => ({
      id: `e${daysAgo}${areas?.[0]}`,
      profileId: 'p',
      time: now - daysAgo * 86_400_000,
      kind: 'mind',
      feelings: [{ conceptId: 'stress', intensity: 3 }],
      bodyStates: [],
      body: [],
      shareLevel: 'private',
      areas,
      tag: '',
      note: '',
    });
    const m = { ...model, scenarios: model.scenarios.filter((s) => s.id === 'work_boundary') };
    const state = (history: Entry[]) => input('stress', 3, { areas: [], history, now });
    const often = [0, 1, 2, 3].map((d) => at(d, ['work']));
    expect(suggestScenarios(state(often), m).scenarioIds).toContain('work_boundary');
    const old = [0, 1, 8, 9].map((d) => at(d, ['work']));
    expect(suggestScenarios(state(old), m).scenarioIds).not.toContain('work_boundary');
  });

  it('adds the general reason to walk_outside only after 3 recorded days without outside or nature', () => {
    const only = { ...model, scenarios: model.scenarios.filter((s) => s.id === 'walk_outside') };
    const base = input('joy', 3);
    expect(suggestScenarios({ ...base, env: ['screens', 'daylight'] }, only).reasonCodes).toEqual(['general']);
    expect(suggestScenarios({ ...base, env: ['nature'] }, only).scenarioIds).toEqual([]);
    expect(suggestScenarios(base, only).scenarioIds).toEqual([]);
  });

  it('separates the audiences', () => {
    const child = suggestScenarios(input('fear', 3, { audience: 'child' }));
    expect(child.scenarioIds.length).toBeGreaterThan(0);
    for (const id of child.scenarioIds) expect(model.scenarios.find((s) => s.id === id)!.for).toBe('child');
  });

  it('offers the scenario of a recent plus tag, helped when the tag went with a lighter district', () => {
    const only = { ...model, scenarios: model.scenarios.filter((s) => s.id === 'walk_outside') };
    const base = input('joy', 3, { districtId: 'lowlands' });
    expect(suggestScenarios(base, only).scenarioIds).toEqual([]);
    const recent = { sources: { recent: [{ tag: 'nature', sign: '+' as const }], plus: [] } };
    const r = suggestScenarios({ ...base, ...recent }, only);
    expect(r.scenarioIds).toEqual(['walk_outside']);
    expect(r.reasonCodes).toEqual(['general']);
    const top = { sources: { recent: [], plus: [{ tag: 'nature', district: 'harbor' }] } };
    expect(suggestScenarios({ ...base, ...top }, only).reasonCodes).toEqual(['helped']);
    const minus = { sources: { recent: [{ tag: 'nature', sign: '-' as const }], plus: [] } };
    expect(suggestScenarios({ ...base, ...minus }, only).scenarioIds).toEqual([]);
  });
});

describe('desired state', () => {
  it('offers a scenario from the own paths toward the desired state as helped', () => {
    const desired = { state: 'calm' as const, paths: [{ kind: 'scenario' as const, id: 'gratitude_three', n: 3, m: 4 }] };
    const r = suggestScenarios(input('worry', 2, { desired }));
    expect(r.reasonCodes[r.scenarioIds.indexOf('gratitude_three')]).toBe('helped');
    expect(suggestScenarios(input('worry', 2)).scenarioIds).not.toContain('gratitude_three');
  });
});
