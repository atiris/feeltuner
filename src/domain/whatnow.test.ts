import { describe, expect, it } from 'vitest';
import en from '../content/locales/en.json';
import sk from '../content/locales/sk.json';
import type { Entry } from './entry';
import { model } from './model';
import { SAFETY_CONCEPTS, ledHere, needsSafetyCard, usuallyHelps, withHelped } from './whatnow';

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
