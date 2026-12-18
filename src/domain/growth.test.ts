import { describe, expect, it } from 'vitest';
import { shown, tap } from './drill';
import { ALL_MIN, GROW_AT, askFiner, cleanGrowth, finerAsked, growChildren, hasFiner, type Growth } from './growth';
import { childrenOf, model, tierOf } from './model';

const NONE: Growth = { finer: {}, grown: [] };
const ask = (g: Growth, id: string, times: number, recorded = 0): Growth => {
  let out = g;
  for (let i = 0; i < times; i++) out = askFiner(out, id, recorded);
  return out;
};

describe('vocabulary growth', () => {
  it('offers finer words where the kid level hides them, never to adults', () => {
    expect(tierOf('dejection', 'kid')).toBe('middle');
    expect(hasFiner('dejection', 'kid')).toBe(true);
    expect(hasFiner('dejection', 'adult')).toBe(false);
    expect(hasFiner('emptiness', 'kid')).toBe(false);
    expect(growChildren('dejection', 'kid')).toEqual([]);
  });

  it('grows a concept with its siblings at the third request', () => {
    const twice = ask(NONE, 'dejection', GROW_AT - 1);
    expect(twice).toEqual({ finer: { dejection: 2 }, grown: [] });
    const grown = askFiner(twice, 'dejection', 100);
    const siblings = childrenOf(model, 'sadness').map((c) => c.id);
    expect(grown.grown).toEqual(expect.arrayContaining(['dejection', ...siblings]));
    expect(hasFiner('dejection', 'kid', grown.grown)).toBe(false);
    expect(shown({ path: ['sadness', 'dejection'] }, 'kid', grown.grown)).toEqual(childrenOf(model, 'dejection').map((c) => c.id));
    expect(tap({ path: ['sadness', 'dejection'] }, 'emptiness', 'kid', grown.grown).state.path).toEqual(['sadness', 'dejection', 'emptiness']);
  });

  it('grows every level once requests reach 30 % of at least ten recorded feelings', () => {
    expect(ask(NONE, 'dejection', 2, ALL_MIN - 1).grown).toEqual([]);
    expect(ask(NONE, 'dejection', 2, ALL_MIN).grown).toEqual([]);
    expect(ask(NONE, 'dejection', 2, 6).grown).toEqual([]);
    const all = ask(NONE, 'dejection', 3, ALL_MIN);
    expect(all.grown).toBe('all');
    expect(growChildren('emptiness', 'kid', 'all')).toEqual(childrenOf(model, 'emptiness').map((c) => c.id));
    expect(askFiner(all, 'dejection', 1000)).toEqual({ finer: { dejection: 4 }, grown: 'all' });
  });

  it('counts a recorded finer feeling for its parent, never one the level shows', () => {
    expect(finerAsked(['emptiness', 'sadness', 'dejection'])).toEqual(['dejection']);
    expect(finerAsked(['calm'])).toEqual([]);
  });

  it('cleans stored growth', () => {
    expect(cleanGrowth({ dejection: 2, nope: 3, calm: -1, worry: 1.5 }, ['dejection', 'nope', 7])).toEqual({ finer: { dejection: 2 }, grown: ['dejection'] });
    expect(cleanGrowth(null, 'all')).toEqual({ finer: {}, grown: 'all' });
    expect(cleanGrowth('x', 'some')).toEqual(NONE);
  });
});
