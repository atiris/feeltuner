import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import { cleanAtmosphere, cleanPerson, newPerson, GROUPS, KID_GROUPS, newGroup, personAverages, risingTension } from './people';
import { suggestScenarios, type SupportInput } from './support';

const NOW = new Date(2026, 11, 16, 12).getTime();
const DAY = 86_400_000;

function rec(groupId: string, daysAgo: number, atmosphere: Entry['atmosphere'], personId?: string): Entry {
  return {
    id: `${groupId}-${daysAgo}-${personId ?? ''}-${Math.random()}`,
    profileId: 'owner',
    kind: 'people',
    groupId,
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
  it('trims and cuts names, rejects an empty name or group; groups are built-in or own', () => {
    expect(newPerson('owner', '   ', ['family'])).toBeNull();
    expect(newPerson('owner', 'Ann', [], 'p0')).toEqual({ id: 'p0', profileId: 'owner', name: 'Ann', groups: [] });
    expect(newPerson('owner', 'x'.repeat(60), ['family'])?.name).toHaveLength(40);
    expect(newPerson('owner', 'Ann', ['work', 'family', 'work'], 'p1')).toEqual({ id: 'p1', profileId: 'owner', name: 'Ann', groups: ['work', 'family'] });
    expect(cleanPerson({ id: 'p', profileId: 'owner', name: 'Dad', groups: 3 })).toBeNull();
    expect(newGroup('owner', '  Choir ', 'g1')).toEqual({ id: 'g1', profileId: 'owner', name: 'Choir' });
    expect(newGroup('owner', ' ')).toBeNull();
    expect(GROUPS).toContain('work');
    expect(KID_GROUPS.every((g) => GROUPS.includes(g))).toBe(true);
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
    expect(personAverages(records, NOW)).toEqual([{ groupId: 'family', personId: 'mum', entries: 3, warmth: 3, tension: 3 }]);
  });

  it('flags rising tension when the last 3 entries of one person are above their mean', () => {
    const calm = [rec('work', 25, { tension: 1 }, 'boss'), rec('work', 20, { tension: 1 }, 'boss'), rec('work', 15, { tension: 2 }, 'boss')];
    const up = [rec('work', 6, { tension: 4 }, 'boss'), rec('work', 3, { tension: 4 }, 'boss'), rec('work', 1, { tension: 5 }, 'boss')];
    expect(risingTension([...calm, ...up], NOW)).toEqual(['work']);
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
    const result = suggestScenarios({ ...input, risingTension: ['work'] });
    expect(result.scenarioIds).toContain('talk_to_colleague');
    expect(result.reasonCodes[result.scenarioIds.indexOf('talk_to_colleague')]).toBe('area');
    expect(suggestScenarios({ ...input, risingTension: ['family'] }).scenarioIds).not.toContain('talk_to_colleague');
  });
});
