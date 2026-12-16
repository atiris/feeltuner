import { describe, expect, it } from 'vitest';
import { MAIN_AREAS, cleanAreas, cleanOther, orderAreas, ownAreas } from './area';
import type { Entry } from './entry';
import { filterEntries } from './journal';
import { areaStats } from './stats';

const entry = (areas?: string[]): Entry =>
  ({ id: 'x', profileId: 'p', time: 1, feelings: [], bodyStates: [], body: [], tag: '', note: '', shareLevel: 'private', areas }) as unknown as Entry;

describe('areaStats and the area filter', () => {
  const felt = (areas: string[] | undefined, conceptId: string): Entry =>
    ({ ...entry(areas), feelings: [{ conceptId, intensity: 3 }] }) as Entry;

  it('counts entries per area with mean valence and dominant feelings', () => {
    const entries = [felt(['work'], 'anxiety'), felt(['work', 'home'], 'anxiety'), felt(['home'], 'calm'), felt(undefined, 'fear')];
    const stats = areaStats(entries);
    expect(stats.map((s) => [s.area, s.count])).toEqual([['home', 2], ['work', 2]]);
    const work = stats.find((s) => s.area === 'work')!;
    expect(work.share).toBeCloseTo(2 / 3);
    expect(work.valence).toBeLessThan(0);
    expect(work.top[0]).toEqual({ conceptId: 'anxiety', count: 2 });
  });

  it('filters the journal by area', () => {
    const entries = [felt(['work'], 'calm'), felt(['home'], 'calm'), felt(undefined, 'calm')];
    expect(filterEntries(entries, { area: 'work' })).toEqual([entries[0]]);
  });
});

describe('areas', () => {
  it('keeps valid distinct ids and drops the rest', () => {
    expect(cleanAreas(['work', 'bogus', 'work', 'unknown'])).toEqual(['work', 'unknown']);
    expect(cleanAreas(['bogus'])).toBeUndefined();
    expect(cleanAreas(undefined)).toBeUndefined();
  });

  it('trims and limits the free text', () => {
    expect(cleanOther('  boss  ')).toBe('boss');
    expect(cleanOther('   ')).toBeUndefined();
    expect(cleanOther('x'.repeat(100))).toHaveLength(40);
  });

  it('orders by use and keeps the set order for ties', () => {
    const entries = [entry(['work']), entry(['work', 'money']), entry(['money']), entry(['work'])];
    const order = orderAreas(MAIN_AREAS, entries);
    expect(order.slice(0, 2)).toEqual(['work', 'money']);
    expect(order[2]).toBe('self');
    expect(orderAreas(MAIN_AREAS, [])).toEqual([...MAIN_AREAS]);
  });
});

describe('own areas from repeated other texts', () => {
  const other = (text: string, time = 1): Entry =>
    ({ ...entry(['other']), time, areaOther: text, feelings: [{ conceptId: 'anxiety', intensity: 3 }] }) as Entry;

  it('promotes a text used three times, ignoring case and spaces', () => {
    const list = [other('Commute', 1), other(' commute ', 2), other('COMMUTE', 3), other('boss'), other('boss')];
    expect(ownAreas(list)).toEqual([{ key: 'commute', text: 'COMMUTE', count: 3 }]);
  });

  it('gives the promoted text its own row in the stats and leaves the rest in other', () => {
    const list = [other('commute'), other('commute'), other('commute'), other('boss')];
    const rows = areaStats(list);
    expect(rows.map((r) => [r.area, r.otherText, r.count])).toEqual([
      ['other', 'commute', 3],
      ['other', undefined, 1],
    ]);
  });
});
