import { describe, expect, it } from 'vitest';
import { canConfirm, entryParts, layerOf, parentDrop, pour, startDrops, type DropRef } from './composer';
import { model } from './model';

const c = (id: string): DropRef => ({ kind: 'concept', id });
const s = (id: string): DropRef => ({ kind: 'section', id }) as DropRef;
const ids = (list: DropRef[]): string[] => list.map((d) => d.id);

describe('composer layers', () => {
  it('starts on the ring of ten sections for an adult and on the core feelings for a child', () => {
    expect(ids(startDrops('adult'))).toEqual(model.ring);
    const kid = startDrops('kid');
    expect(kid.every((d) => d.kind === 'concept')).toBe(true);
    expect(kid.map((d) => model.concepts.find((x) => x.id === d.id)!.level)).toEqual(kid.map(() => 'core'));
  });

  it('spills a family into its top feelings with the ring neighbours as corrections', () => {
    const layer = layerOf(s('loss'), 'adult');
    expect(ids(layer.choices)).toEqual(['sadness', 'boredom']);
    expect(ids(layer.corrections)).toEqual(['social', 'body']);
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
    expect(ids(layer.choices)).toEqual(['helplessness', 'hopelessness', 'despair', 'worthlessness']);
  });

  it('opens body and need states from the body section', () => {
    expect(ids(layerOf(s('body'), 'adult').choices)).toEqual(model.bodyStates.map((b) => b.id));
    expect(parentDrop({ kind: 'body', id: 'tired' }, 'adult')).toEqual(s('body'));
  });

  it('goes one layer up: feeling, family, start', () => {
    expect(parentDrop(c('emptiness'), 'adult')).toEqual(c('dejection'));
    expect(parentDrop(c('sadness'), 'adult')).toEqual(s('loss'));
    expect(parentDrop(s('loss'), 'adult')).toBeNull();
    expect(parentDrop(c('sadness'), 'kid')).toBeNull();
  });

  it('shows a child only core feelings, also among corrections', () => {
    for (const d of startDrops('kid')) {
      const layer = layerOf(d, 'kid');
      for (const x of [...layer.choices, ...layer.corrections]) {
        expect(model.concepts.find((k) => k.id === x.id)?.level).toBe('core');
      }
    }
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

  it('confirms only with a feeling poured', () => {
    expect(canConfirm([])).toBe(false);
    expect(canConfirm(pour([], { kind: 'body', id: 'tired' }))).toBe(false);
    expect(canConfirm(pour([], c('joy')))).toBe(true);
  });
});
