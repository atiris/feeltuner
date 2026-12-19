import { describe, expect, it } from 'vitest';
import {
  bodyEntryData,
  bodyLogged,
  canConfirm,
  chooseArea,
  chooseSource,
  emptyBodyLog,
  emptyContext,
  entryParts,
  layerOf,
  menuKinds,
  offeredKinds,
  parentDrop,
  pour,
  startDrops,
  toggleArea,
  unpour,
  type DropRef,
} from './composer';
import { basicIds, model, tierOf } from './model';

const c = (id: string): DropRef => ({ kind: 'concept', id });
const s = (id: string): DropRef => ({ kind: 'section', id }) as DropRef;
const ids = (list: DropRef[]): string[] => list.map((d) => d.id);

describe('composer layers', () => {
  it('starts on the eight basic feelings, for an adult with the body section beside them', () => {
    expect(startDrops('adult')).toEqual([...basicIds('adult').map(c), s('body')]);
    expect(startDrops('kid')).toEqual(basicIds('kid').map(c));
  });

  it('leads the first layer with the way-out feeling once', () => {
    expect(ids(layerOf(null, 'adult', undefined, { wayOut: 'hope' }).choices)).toEqual(['hope', ...basicIds('adult'), 'body']);
    const kid = ids(layerOf(null, 'kid', undefined, { wayOut: 'calm' }).choices);
    expect(kid[0]).toBe('calm');
    expect(kid.filter((id) => id === 'calm')).toHaveLength(1);
  });

  it('unfolds a feeling into its children with its similar feelings as corrections', () => {
    const layer = layerOf(c('sadness'), 'adult');
    expect(ids(layer.choices)).toContain('dejection');
    const similar = model.concepts.find((x) => x.id === 'sadness')!.similar;
    expect(ids(layer.corrections)).toEqual(similar.filter((id) => !ids(layer.choices).includes(id)));
  });

  it('keeps a leaf marked with its siblings on the arc', () => {
    const layer = layerOf(c('emptiness'), 'adult');
    expect(layer.marked).toEqual(c('emptiness'));
    expect(ids(layer.choices)).toEqual(['helplessness', 'hopelessness', 'despair', 'worthlessness', 'discouraged']);
  });

  it('opens body and need states from the body section', () => {
    expect(ids(layerOf(s('body'), 'adult').choices)).toEqual(model.bodyStates.map((b) => b.id));
    expect(parentDrop({ kind: 'body', id: 'tired' }, 'adult')).toEqual(s('body'));
  });

  it('goes one layer up: feeling, basic feeling, start', () => {
    expect(parentDrop(c('emptiness'), 'adult')).toEqual(c('dejection'));
    expect(parentDrop(c('worry'), 'adult')).toEqual(c('fear'));
    expect(parentDrop(c('sadness'), 'adult')).toBeNull();
    expect(parentDrop(c('startled'), 'kid')).toEqual(c('surprise'));
    expect(parentDrop(c('surprise'), 'kid')).toBeNull();
  });

  it('shows a child only basic and middle feelings, also among corrections', () => {
    for (const d of startDrops('kid')) {
      const layer = layerOf(d, 'kid');
      for (const x of [...layer.choices, ...layer.corrections]) expect(tierOf(x.id, 'kid'), x.id).not.toBe('fine');
    }
    expect(ids(layerOf(c('surprise'), 'kid').choices)).toEqual(['startled', 'amazed', 'shocked']);
  });
});

describe('composer pour', () => {
  it('keeps pour order, moves a repeat to the end and splits feelings from body states', () => {
    let list = pour([], c('sadness'), 4);
    list = pour(list, { kind: 'body', id: 'tired' });
    list = pour(list, c('worry'), 9);
    list = pour(list, c('sadness'), 2);
    list = pour(list, s('loss'));
    expect(entryParts(list)).toEqual({
      feelings: [
        { conceptId: 'worry', intensity: 5 },
        { conceptId: 'sadness', intensity: 2 },
      ],
      bodyStates: ['tired'],
    });
  });

  it('adds the context drops to the ring only once a feeling is poured', () => {
    const bare = ids(layerOf(null, 'adult').choices);
    const withContext = ids(layerOf(null, 'adult', model, { context: true }).choices);
    expect(withContext).toEqual([...bare, 'source', 'place', 'body', 'note']);
  });

  it('asks where it comes from, and around a second time which part of it', () => {
    const source: DropRef = { kind: 'context', id: 'source' };
    const around: DropRef = { kind: 'source', id: 'around' };
    expect(ids(layerOf(source, 'adult').choices)).toEqual(['body', 'partner', 'family', 'around', 'day', 'unknown']);
    expect(ids(layerOf(around, 'adult').choices)).toEqual(['work', 'friends', 'community']);
    expect(ids(layerOf(source, 'kid').choices)).toContain('school');
    expect(parentDrop(around, 'adult')).toEqual(source);
    expect(parentDrop({ kind: 'area', id: 'work' }, 'adult')).toEqual(around);
    expect(parentDrop({ kind: 'area', id: 'school' }, 'kid')).toEqual(source);
  });

  it('turns the answer into the entry areas', () => {
    const ctx = emptyContext();
    expect(chooseSource(ctx, 'body')).toMatchObject({ source: 'body', areas: ['health'] });
    expect(chooseSource(ctx, 'day')).toMatchObject({ source: 'day', areas: ['health'] });
    expect(chooseSource(ctx, 'partner')).toMatchObject({ source: 'partner', areas: ['partner'] });
    // The same answer again takes it back.
    expect(chooseSource(chooseSource(ctx, 'family'), 'family')).toMatchObject({ source: null, areas: ['self'] });
    // Around keeps any of its areas together and drops an earlier answer.
    const work = chooseArea(chooseSource(ctx, 'partner'), 'work', 'adult');
    expect(work).toMatchObject({ source: 'around', areas: ['work'] });
    const both = chooseArea(work, 'friends', 'adult');
    expect(both.areas).toEqual(['work', 'friends']);
    expect(chooseArea(chooseArea(both, 'work', 'adult'), 'friends', 'adult')).toMatchObject({ source: null, areas: ['self'] });
    // A child's areas toggle without a source.
    expect(chooseArea(ctx, 'school', 'kid')).toMatchObject({ source: null, areas: ['school'] });
  });

  it('keeps self as the default area until another one is chosen', () => {
    expect(emptyContext().areas).toEqual(['self']);
    expect(toggleArea(['self'], 'partner')).toEqual(['partner']);
    expect(toggleArea(['partner'], 'work')).toEqual(['partner', 'work']);
    expect(toggleArea(['partner'], 'partner')).toEqual(['self']);
  });

  it('pours only feelings and body states', () => {
    expect(pour([], { kind: 'context', id: 'note' })).toEqual([]);
    expect(pour([], { kind: 'place', id: 'home' })).toEqual([]);
  });

  it('confirms only with a feeling poured', () => {
    expect(canConfirm([])).toBe(false);
    expect(canConfirm(pour([], { kind: 'body', id: 'tired' }))).toBe(false);
    expect(canConfirm(pour([], c('joy')))).toBe(true);
  });

  it('takes one poured drop out and keeps the rest in order', () => {
    const list = pour(pour(pour([], c('joy')), c('worry')), { kind: 'body', id: 'tired' });
    expect(unpour(list, c('worry')).map((p) => p.ref.id)).toEqual(['joy', 'tired']);
  });
});

describe('composer record kinds', () => {
  it('offers body and day to adults only, outside the sandbox, and intimate only with record sex', () => {
    expect(offeredKinds(false, false, false, false, true)).toEqual(['mind', 'body', 'partner', 'people', 'day']);
    expect(offeredKinds(false, false, false, true, true)).toEqual(['mind', 'body', 'partner', 'people', 'day', 'intimate']);
    expect(offeredKinds(false, false, true, true, true)).toEqual(['mind', 'body', 'people', 'day']);
    expect(offeredKinds(false, false, false, false, false)).toEqual(['mind', 'body', 'people', 'day']);
    expect(offeredKinds(true, false, false, true, true)).toEqual(['mind']);
    expect(offeredKinds(false, true, false, true, true)).toEqual(['mind']);
  });

  it('lists the quick menu in the spec order per audience', () => {
    expect(menuKinds(false, false, false, true, true, true, true)).toEqual(['mind', 'body', 'people', 'day', 'diary', 'partner', 'intimate', 'cycle']);
    expect(menuKinds(false, false, false, false, false, false, false)).toEqual(['mind', 'body', 'people', 'day']);
    expect(menuKinds(false, false, true, true, true, true, true)).toEqual(['mind', 'body', 'people', 'day']);
    expect(menuKinds(true, false, false, true, true, true, true)).toEqual(['mind', 'body']);
    expect(menuKinds(false, true, false, true, true, true, true)).toEqual(['mind']);
  });

  it('keeps only what a body record was given', () => {
    expect(bodyLogged(emptyBodyLog())).toBe(false);
    const log = { ...emptyBodyLog(), energy: 2, sleepHours: 6.5, states: ['tired', 'tired'] };
    expect(bodyLogged(log)).toBe(true);
    expect(bodyEntryData(log)).toEqual({ bodyStates: ['tired'], body: [], energy: 2, sleepHours: 6.5 });
    expect(bodyEntryData({ ...emptyBodyLog(), sleepHours: 6.3 })).toEqual({ bodyStates: [], body: [] });
    const noted = { ...emptyBodyLog(), note: '  stiff neck ' };
    expect(bodyLogged(noted)).toBe(true);
    expect(bodyEntryData(noted).note).toBe('stiff neck');
  });
});
