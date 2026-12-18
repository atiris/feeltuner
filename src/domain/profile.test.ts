import { describe, expect, it } from 'vitest';
import { FREE_TRIES, demoData, isKidMode, isValidPin, lockoutMs, nameTaken } from './profile';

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

describe('kid mode', () => {
  it('follows the kind child or the core level', () => {
    expect(isKidMode({ kind: 'child', level: 'full' })).toBe(true);
    expect(isKidMode({ kind: 'owner', level: 'core' })).toBe(true);
    expect(isKidMode({ kind: 'owner', level: 'full' })).toBe(false);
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
