import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';
import type { Entry } from './entry';
import { model } from './model';
import { dayRecord } from './day';
import { SAFETY_CONCEPTS, anchorCard, anchorDaysCount, ledHere, needsSafetyCard, usuallyHelps, withHelped } from './whatnow';

const entry = (id: string, concept: string, tag = '', helped?: Record<string, boolean>): Entry => ({
  id,
  profileId: 'default',
  time: 1,
  kind: 'mind',
  feelings: [{ conceptId: concept, intensity: 3 }],
  bodyStates: [],
  body: [],
  tag,
  note: '',
  shareLevel: 'private',
  ...(helped ? { helped } : {}),
});

describe('withHelped', () => {
  it('sets, flips and clears a tap', () => {
    const a = entry('a', 'worry');
    const yes = withHelped(a, 'worry', 'body', true);
    expect(yes.helped).toEqual({ 'worry.body': true });
    expect(withHelped(yes, 'worry', 'body', false).helped).toEqual({ 'worry.body': false });
    expect('helped' in withHelped(yes, 'worry', 'body', true)).toBe(false);
  });
});

describe('usuallyHelps', () => {
  it('ranks goals that helped more often than not', () => {
    const list = [
      entry('1', 'worry', '', { 'worry.body': true, 'worry.understand': true }),
      entry('2', 'worry', '', { 'worry.body': true, 'worry.understand': false }),
      entry('3', 'anger', '', { 'anger.body': false }),
    ];
    expect(usuallyHelps(list, 'worry')).toEqual(['body']);
    expect(usuallyHelps(list, 'anger')).toEqual([]);
  });
});

describe('ledHere', () => {
  it('lists the most frequent tags of other entries with the concept', () => {
    const list = [
      entry('1', 'joy', 'friends'),
      entry('2', 'joy', 'friends'),
      entry('3', 'joy', 'walk'),
      entry('4', 'joy', 'now'),
      entry('5', 'sadness', 'work'),
    ];
    expect(ledHere(list, 'joy', '4')).toEqual(['friends', 'walk']);
  });
});

describe('safety', () => {
  it('covers hopelessness and panic, with help lines in both languages', () => {
    expect(needsSafetyCard(['joy', 'panic'])).toBe(true);
    expect(needsSafetyCard(['joy'])).toBe(false);
    for (const id of SAFETY_CONCEPTS) expect(model.concepts.some((c) => c.id === id)).toBe(true);
    for (const cat of [en, sk] as Record<string, string>[]) {
      expect(cat['safety.sk']).toContain('112');
      expect(cat['safety.intl']).toContain('112');
    }
  });
});

describe('anchorCard', () => {
  const NOON = new Date(2026, 11, 16, 12).getTime();
  const DAY = 86_400_000;
  const low = (daysAgo: number, concept = 'frustration'): Entry => ({ ...entry(`low${daysAgo}`, concept), time: NOON - daysAgo * DAY });
  const day = (daysAgo: number, anchor?: string, wins?: string[]): Entry => ({
    ...dayRecord('default', new Date(NOON - daysAgo * DAY).toLocaleDateString('sv'), [{ area: 'overall', value: 7 }], NOON),
    ...(anchor ? { anchor } : {}),
    ...(wins ? { wins } : {}),
  });
  const lowDays = [low(0), low(1), low(2)];

  it('shows the newest anchor, then the newest win, skipping what was shown today', () => {
    const records = [...lowDays, day(5, 'Old walk'), day(4, 'Coffee in the sun', ['Called the bank'])];
    const first = anchorCard(records, NOON, []);
    expect(first?.text).toBe('Coffee in the sun');
    expect(anchorCard(records, NOON, [first!.id])?.text).toBe('Called the bank');
    expect(anchorCard(records, NOON, [first!.id, anchorCard(records, NOON, [first!.id])!.id])?.text).toBe('Old walk');
  });

  it('needs obstacle or loss to lead each of the last 3 days', () => {
    const texts = [day(4, 'Coffee')];
    expect(anchorCard([...texts, low(0), low(1)], NOON, [])).toBeNull();
    expect(anchorCard([...texts, low(0), low(1), low(2, 'joy')], NOON, [])).toBeNull();
    expect(anchorCard([...texts, low(1), low(2), low(3, 'sadness')], NOON, [])?.text).toBe('Coffee');
    expect(anchorCard([...lowDays], NOON, [])).toBeNull();
  });

  it('counts anchor and win days of the last 14 days', () => {
    expect(anchorDaysCount([day(1, 'a'), day(3, undefined, ['w']), day(2), day(20, 'old')], NOON)).toBe(2);
  });
});
