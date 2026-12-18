import { describe, expect, it } from 'vitest';
import { DRILL_ROOT, markedOf, pathTo, shown, tap, up, type DrillState } from './drill';
import { basicIds, drillChildren, tierOf } from './model';

const taps = (ids: string[], aud: 'adult' | 'kid', from: DrillState = DRILL_ROOT): { state: DrillState; pour: string | null } => {
  let out = { state: from, pour: null as string | null };
  for (const id of ids) out = tap(out.state, id, aud);
  return out;
};

describe('drill-down', () => {
  it('shows the basic feelings first', () => {
    expect(shown(DRILL_ROOT, 'adult')).toEqual(basicIds('adult'));
    expect(markedOf(DRILL_ROOT)).toBeNull();
  });

  it('pours a basic feeling on the second tap', () => {
    const first = tap(DRILL_ROOT, 'anger', 'adult');
    expect(first).toEqual({ state: { path: ['anger'] }, pour: null });
    expect(shown(first.state, 'adult')).toEqual(drillChildren('anger', 'adult'));
    expect(tap(first.state, 'anger', 'adult').pour).toBe('anger');
  });

  it('goes three levels down, then pours the finest', () => {
    const { state, pour } = taps(['sadness', 'dejection', 'emptiness'], 'adult');
    expect(pour).toBeNull();
    expect(state.path).toEqual(['sadness', 'dejection', 'emptiness']);
    expect(shown(state, 'adult')).toEqual([]);
    expect(tap(state, 'emptiness', 'adult')).toEqual({ state, pour: 'emptiness' });
  });

  it('lets a child mark a middle feeling without children, then pour it', () => {
    const middle = drillChildren('sadness', 'kid')[0]!;
    expect(tierOf(middle, 'kid')).toBe('middle');
    const { state } = taps(['sadness', middle], 'kid');
    expect(markedOf(state)).toBe(middle);
    expect(shown(state, 'kid')).toEqual([]);
    expect(tap(state, middle, 'kid').pour).toBe(middle);
  });

  it('goes back by a crumb or one level up, and ignores what is not shown', () => {
    const { state } = taps(['sadness', 'dejection', 'emptiness'], 'adult');
    expect(tap(state, 'sadness', 'adult')).toEqual({ state: { path: ['sadness'] }, pour: null });
    expect(up(state)).toEqual({ path: ['sadness', 'dejection'] });
    expect(up(DRILL_ROOT)).toBe(DRILL_ROOT);
    expect(tap(state, 'joy', 'adult')).toEqual({ state, pour: null });
  });

  it('gives the path that marks a found feeling, from its basic feeling', () => {
    expect(pathTo('emptiness', 'adult')).toEqual(['sadness', 'dejection', 'emptiness']);
    expect(pathTo('joy', 'adult')).toEqual(['joy']);
    expect(taps(pathTo('emptiness', 'adult'), 'adult').state.path).toEqual(pathTo('emptiness', 'adult'));
  });
});
