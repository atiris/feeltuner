import { describe, expect, it } from 'vitest';
import { MAIN_AREAS, cleanAreas, cleanOther, orderAreas } from './area';
import type { Entry } from './entry';

const entry = (areas?: string[]): Entry =>
  ({ id: 'x', profileId: 'p', time: 1, feelings: [], bodyStates: [], body: [], tag: '', note: '', shareLevel: 'private', areas }) as unknown as Entry;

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
