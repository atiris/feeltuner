import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import { cleanAtmosphere, cleanPerson, newPerson, personAverages, risingTension, type Circle } from './people';
import { suggestScenarios, type SupportInput } from './support';

const NOW = new Date(2026, 11, 16, 12).getTime();
const DAY = 86_400_000;

function rec(kind: Circle, daysAgo: number, atmosphere: Entry['atmosphere'], personId?: string): Entry {
  return {
    id: `${kind}-${daysAgo}-${personId ?? ''}-${Math.random()}`,
    profileId: 'owner',
    kind,
    time: NOW - daysAgo * DAY,
    feelings: [],
    bodyStates: [],
    body: [],
    tag: '',
    note: '',
    shareLevel: 'private',
    ...(atmosphere ? { atmosphere } : {}),
    ...(personId ? { personId } : {}),
  };
}

describe('people', () => {
  it('trims and cuts names, rejects empty ones and unknown roles fall back to other', () => {
    expect(newPerson('owner', '   ', 'family', 'mother')).toBeNull();
    expect(newPerson('owner', 'x'.repeat(60), 'family', 'mother')?.name).toHaveLength(40);
    expect(newPerson('owner', 'Mum', 'family', 'boss')?.role).toBe('other');
    expect(newPerson('owner', 'Ann', 'around', 'colleague', 'p1')).toEqual({ id: 'p1', profileId: 'owner', name: 'Ann', circle: 'around', role: 'colleague' });
    expect(cleanPerson({ id: 'p', profileId: 'owner', name: 'Dad', circle: 'nope', role: 'father' })).toBeNull();
  });

  it('keeps only valid atmosphere scales', () => {
    expect(cleanAtmosphere({ warmth: 4, tension: 0, heard: 2.5, fairness: 5, junk: 1 })).toEqual({ warmth: 4, fairness: 5 });
  });

  it('averages warmth and tension per person over 30 days, only with 3+ entries', () => {
    const records = [
      rec('family', 1, { warmth: 4, tension: 2 }, 'mum'),
      rec('family', 5, { warmth: 2, tension: 4 }, 'mum'),
      rec('family', 9, { warmth: 3 }, 'mum'),
      rec('family', 2, { warmth: 5 }, 'dad'),
      rec('family', 3, { warmth: 5 }, 'dad'),
      rec('family', 45, { warmth: 1 }, 'mum'),
    ];
    expect(personAverages(records, NOW)).toEqual([{ personId: 'mum', circle: 'family', entries: 3, warmth: 3, tension: 3 }]);
  });

  it('flags rising tension when the last 3 entries of one person are above their mean', () => {
    const calm = [rec('around', 25, { tension: 1 }, 'boss'), rec('around', 20, { tension: 1 }, 'boss'), rec('around', 15, { tension: 2 }, 'boss')];
    const up = [rec('around', 6, { tension: 4 }, 'boss'), rec('around', 3, { tension: 4 }, 'boss'), rec('around', 1, { tension: 5 }, 'boss')];
    expect(risingTension([...calm, ...up], NOW)).toEqual(['around']);
    expect(risingTension(calm, NOW)).toEqual([]);
    // Three flat entries are not above their own mean; old ones are not "lately".
    expect(risingTension(up.map((e) => ({ ...e, atmosphere: { tension: 3 } })), NOW)).toEqual([]);
    expect(risingTension([...calm.map((e) => ({ ...e, time: e.time - 5 * DAY })), ...up.map((e) => ({ ...e, time: e.time - 14 * DAY }))], NOW)).toEqual([]);
  });

  it('adds the area reason to an area-triggered scenario while tension rises, without names', () => {
    const input: SupportInput = {
      feelings: [{ conceptId: 'calm', intensity: 2 }],
      bodyStates: [],
      body: [],
      areas: [],
      districtId: null,
      history: [],
      audience: 'self',
    };
    const work = (i: SupportInput) => suggestScenarios(i).scenarioIds.includes('talk_to_colleague');
    expect(work(input)).toBe(false);
    const result = suggestScenarios({ ...input, risingTension: ['around'] });
    expect(result.scenarioIds).toContain('talk_to_colleague');
    expect(result.reasonCodes[result.scenarioIds.indexOf('talk_to_colleague')]).toBe('area');
    expect(suggestScenarios({ ...input, risingTension: ['family'] }).scenarioIds).not.toContain('talk_to_colleague');
  });
});
