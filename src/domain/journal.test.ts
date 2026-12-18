import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';
import type { Entry, KeyEvent } from './entry';
import { countConcepts, filterEntries, groupByDay, searchBodyStates, searchConcepts, wayOutOf } from './journal';
import { model } from './model';

const entry = (id: string, time: number, conceptIds: string[], tag = ''): Entry => ({
  id,
  profileId: 'default',
  time,
  kind: 'mind',
  feelings: conceptIds.map((conceptId) => ({ conceptId, intensity: 3 })),
  bodyStates: [],
  body: [],
  tag,
  note: '',
  shareLevel: 'private',
});

const DAY = 86_400_000;
const NOW = new Date(2026, 5, 10, 12).getTime();
const textOf = (cat: Record<string, string>) => (key: string) => cat[key] ?? '';

describe('wayOutOf', () => {
  it('is the way-out feeling of a negative latest entry', () => {
    const entries = [entry('1', NOW - DAY, ['joy']), entry('2', NOW, ['sadness'])];
    expect(wayOutOf(entries, 'adult')).toBe('hope');
  });

  it('gives a child the middle ancestor when the way-out feeling is fine', () => {
    expect(wayOutOf([entry('1', NOW, ['betrayed'])], 'adult')).toBe('felt_safe');
    const m = structuredClone(model);
    m.concepts.find((c) => c.id === 'despair')!.toward = 'optimistic';
    expect(wayOutOf([entry('1', NOW, ['despair'])], 'kid', m)).toBe('hope');
  });

  it('is null when the latest entry is not negative or there is none', () => {
    expect(wayOutOf([entry('1', NOW, ['joy'])], 'adult')).toBeNull();
    expect(wayOutOf([], 'adult')).toBeNull();
  });
});

describe('searchConcepts', () => {
  it('finds by label first, then by alias, in the current language', () => {
    const hits = searchConcepts('worr', 'adult', textOf(en));
    expect(hits[0]).toBe('worry');
    expect(searchConcepts('apprehensive', 'adult', textOf(en))).toContain('anxiety');
    expect(searchConcepts('', 'adult', textOf(en))).toEqual([]);
  });

  it('puts the exact word before longer words that start with it', () => {
    expect(searchConcepts('hope', 'adult', textOf(en))[0]).toBe('hope');
    expect(searchConcepts('longing', 'adult', textOf(en))[0]).toBe('longing');
    expect(searchConcepts('tuzba', 'adult', textOf(sk))[0]).toBe('longing');
  });

  it('finds another form of the same word', () => {
    expect(searchConcepts('curious', 'adult', textOf(en))).toContain('curiosity');
    expect(searchBodyStates('unavená', textOf(sk))).toEqual(['tired']);
  });

  it('finds the everyday adjective of a feeling and a body state', () => {
    expect(searchConcepts('angry', 'adult', textOf(en))[0]).toBe('anger');
    expect(searchConcepts('upset', 'adult', textOf(en))).toContain('anger');
    expect(searchConcepts('naštvaný', 'adult', textOf(sk))[0]).toBe('anger');
    expect(searchBodyStates('exhausted', textOf(en))).toEqual(['tired']);
  });

  it('ignores accents', () => {
    expect(searchConcepts('uzkost', 'adult', textOf(sk))[0]).toBe('anxiety');
    expect(searchConcepts('ÚZKOSŤ', 'adult', textOf(sk))[0]).toBe('anxiety');
  });
});

describe('searchBodyStates', () => {
  it('finds a body state by its word, without accents', () => {
    expect(searchBodyStates('unav', textOf(sk))).toEqual(['tired']);
    expect(searchBodyStates('tire', textOf(en))).toEqual(['tired']);
    expect(searchBodyStates('', textOf(en))).toEqual([]);
  });
});

describe('filterEntries', () => {
  const list = [
    entry('a', NOW, ['worry'], 'work'),
    entry('b', NOW - 10 * DAY, ['calm'], 'walk'),
    entry('c', NOW - 20 * DAY, ['fear', 'calm'], 'work'),
  ];
  it('combines every criterion', () => {
    expect(filterEntries(list, { family: 'calm' }).map((e) => e.id)).toEqual(['b', 'c']);
    expect(filterEntries(list, { conceptId: 'fear' }).map((e) => e.id)).toEqual(['c']);
    expect(filterEntries(list, { tag: 'work' }).map((e) => e.id)).toEqual(['a', 'c']);
    expect(filterEntries(list, { tag: 'work', from: NOW - 15 * DAY }).map((e) => e.id)).toEqual(['a']);
    expect(filterEntries(list, {})).toHaveLength(3);
  });
});

describe('groupByDay', () => {
  it('merges entries and events newest first and leaves empty days out', () => {
    const e1 = entry('a', new Date(2026, 5, 10, 9).getTime(), ['worry']);
    const e2 = entry('b', new Date(2026, 5, 10, 18).getTime(), ['calm']);
    const e3 = entry('c', new Date(2026, 5, 7, 8).getTime(), ['fear']);
    const ev: KeyEvent = { id: 'x', profileId: 'default', time: new Date(2026, 5, 10, 12).getTime(), title: 't', note: '' };
    const days = groupByDay([e1, e2, e3], [ev]);
    expect(days.map((d) => d.key)).toEqual(['2026-06-10', '2026-06-07']);
    expect(days[0]!.items.map((i) => (i.kind === 'entry' ? i.entry.id : i.event.id))).toEqual(['b', 'x', 'a']);
    expect(days[0]!.start).toBe(new Date(2026, 5, 10).getTime());
  });
});

describe('countConcepts', () => {
  it('counts repeats in order of first appearance', () => {
    expect(countConcepts(['calm', 'worry', 'calm', 'calm'])).toEqual([
      { id: 'calm', count: 3 },
      { id: 'worry', count: 1 },
    ]);
  });
});
