import { describe, expect, it } from 'vitest';
import { ADULT_FEATURES, FREE_TRIES, SIMPLE_FEATURES, demoData, hasFeature, isValidPin, lockoutMs, modeSwitches, nameTaken, shownMode } from './profile';

describe('pin rules', () => {
  it('accepts exactly four digits', () => {
    expect(isValidPin('0123')).toBe(true);
    for (const bad of ['', '123', '12345', 'abcd', '12 3']) expect(isValidPin(bad)).toBe(false);
  });

  it('locks only after the free tries, doubling up to a cap', () => {
    expect(lockoutMs(FREE_TRIES - 1)).toBe(0);
    expect(lockoutMs(FREE_TRIES)).toBe(30_000);
    expect(lockoutMs(FREE_TRIES + 1)).toBe(60_000);
    expect(lockoutMs(FREE_TRIES + 30)).toBe(15 * 60_000);
  });
});

describe('simple mode', () => {
  it('turns its switches on and the adult features off, keeping the rest', () => {
    const s = modeSwitches({ on: ['sex', 'compass'], off: ['sound', 'diary'] }, 'simple');
    const p = { ...s, kind: 'owner' as const };
    for (const f of SIMPLE_FEATURES) expect(hasFeature(p, f)).toBe(true);
    for (const f of ADULT_FEATURES) expect(hasFeature(p, f)).toBe(false);
    expect(hasFeature(p, 'sound')).toBe(false);
    expect(hasFeature(p, 'sharing')).toBe(true);
  });

  it('complex returns the adult features to their defaults and turns the simple ones off', () => {
    const p = modeSwitches(modeSwitches({ off: ['sound'] }, 'simple'), 'complex');
    for (const f of SIMPLE_FEATURES) expect(hasFeature(p, f)).toBe(false);
    expect(hasFeature(p, 'diary')).toBe(true);
    expect(hasFeature(p, 'partner')).toBe(true);
    expect(hasFeature(p, 'sex')).toBe(false);
    expect(hasFeature(p, 'sound')).toBe(false);
  });

  it('lets a simple-mode adult turn an adult feature back on, never a child', () => {
    const s = modeSwitches({}, 'simple');
    const on = { on: s.on, off: s.off.filter((f) => f !== 'partner') };
    expect(hasFeature({ ...on, kind: 'owner' }, 'partner')).toBe(true);
    expect(hasFeature({ ...on, kind: 'child' }, 'partner')).toBe(false);
    expect(hasFeature({ on: ['sex'], kind: 'child' }, 'sex')).toBe(false);
    expect(hasFeature({ kind: 'child', on: ['faces'] }, 'faces')).toBe(true);
  });

  it('shows the preset the switches match, else the last mode pressed', () => {
    const simple = modeSwitches({}, 'simple');
    expect(shownMode({ ...simple, mode: 'complex' })).toBe('simple');
    expect(shownMode({ ...modeSwitches(simple, 'complex'), mode: 'simple' })).toBe('complex');
    const mixed = { on: simple.on.filter((f) => f !== 'faces'), off: simple.off };
    expect(shownMode({ ...mixed, mode: 'simple' })).toBe('simple');
    expect(shownMode({ ...mixed, mode: 'complex' })).toBe('complex');
  });
});

describe('unique names', () => {
  const people = [
    { id: 'a', name: 'Mia' },
    { id: 'b', name: ' Jano ' },
  ];
  it('finds a name another profile has, trimmed and in any case', () => {
    expect(nameTaken(people, 'mia')).toBe(true);
    expect(nameTaken(people, 'JANO ')).toBe(true);
    expect(nameTaken(people, 'Ema')).toBe(false);
    expect(nameTaken(people, '  ')).toBe(false);
  });
  it('lets a profile keep its own name', () => {
    expect(nameTaken(people, 'Mia', 'a')).toBe(false);
  });
});

describe('demo data', () => {
  it('belongs to the profile and lies in the past', () => {
    const now = Date.now();
    const { entries, events } = demoData('guest', now, 'Weekend at the cottage');
    expect(entries.length).toBeGreaterThan(0);
    expect([...entries, ...events].every((x) => x.profileId === 'guest' && x.time <= now)).toBe(true);
  });
});
