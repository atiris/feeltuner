import { describe, expect, it } from 'vitest';
import { closeThought, dueThoughts, loadHigh, loadPoints, openThoughts, parkedThought, parseParked, returnChoices, withReturn } from './parking';

const NOW = new Date(2026, 11, 16, 14, 0).getTime();
const make = (id: string, over = {}) => ({ ...parkedThought(id, 'p', 'call the bank', NOW)!, ...over });

describe('parked thoughts', () => {
  it('cuts the text and refuses an empty one', () => {
    expect(parkedThought('a', 'p', '   ', NOW)).toBeNull();
    expect(parkedThought('a', 'p', 'x'.repeat(400), NOW)!.text).toHaveLength(280);
  });

  it('round-trips through parse and drops what is not valid', () => {
    const t = withReturn(make('a'), NOW + 1000);
    expect(parseParked(JSON.parse(JSON.stringify(t)))).toEqual(t);
    expect(parseParked({ ...t, state: 'gone' })).toBeNull();
    expect(parseParked({ ...t, created: 'x' })).toBeNull();
    expect(parseParked(null)).toBeNull();
  });

  it('closes: done keeps the text, letting go drops it, both drop the return time', () => {
    const open = withReturn(make('a'), NOW + 1000);
    expect(closeThought(open, 'done', NOW)).toMatchObject({ state: 'done', text: 'call the bank', closed: NOW });
    const gone = closeThought(open, 'let_go', NOW);
    expect(gone.text).toBe('');
    expect(gone.returnAt).toBeUndefined();
    expect(parseParked(gone)).not.toBeNull();
  });

  it('lists the open ones newest first and the due ones earliest first', () => {
    const a = make('a', { created: 1, returnAt: NOW - 10 });
    const b = make('b', { created: 2, returnAt: NOW - 20 });
    const c = make('c', { created: 3, returnAt: NOW + 5 });
    const d = closeThought(make('d', { created: 4 }), 'done', NOW);
    expect(openThoughts([a, b, c, d]).map((x) => x.id)).toEqual(['c', 'b', 'a']);
    expect(dueThoughts([a, b, c, d], NOW).map((x) => x.id)).toEqual(['b', 'a']);
  });

  it('offers this evening, or in an hour once it has passed, and tomorrow morning', () => {
    const early = returnChoices(NOW);
    expect(new Date(early.evening).getHours()).toBe(19);
    expect(new Date(early.tomorrow).getDate()).toBe(17);
    const late = new Date(2026, 11, 16, 21, 0).getTime();
    expect(returnChoices(late).evening).toBe(late + 3_600_000);
  });
});

describe('load', () => {
  const pts = (...v: [string, number][]) => v.map(([day, value]) => ({ day, value }));
  it('is high with calm of 3 or less on two of the last three days', () => {
    expect(loadHigh({ calm: pts(['2026-12-16', 3], ['2026-12-15', 2]), focus: [], parked: 0 }, NOW)).toBe(true);
    expect(loadHigh({ calm: pts(['2026-12-16', 3], ['2026-12-15', 6]), focus: [], parked: 0 }, NOW)).toBe(false);
    expect(loadHigh({ calm: pts(['2026-12-16', 3], ['2026-12-12', 1]), focus: [], parked: 0 }, NOW)).toBe(false);
  });
  it('is high with low focus on two of the last three days too', () => {
    expect(loadHigh({ calm: [], focus: pts(['2026-12-16', 3], ['2026-12-15', 1]), parked: 0 }, NOW)).toBe(true);
    expect(loadHigh({ calm: pts(['2026-12-16', 2]), focus: pts(['2026-12-15', 2]), parked: 0 }, NOW)).toBe(false);
  });
  it('is high with seven open thoughts', () => {
    expect(loadHigh({ calm: [], focus: [], parked: 6 }, NOW)).toBe(false);
    expect(loadHigh({ calm: [], focus: [], parked: 7 }, NOW)).toBe(true);
  });
  it('reads the digits of the last 7 days of an area', () => {
    const days = [
      { day: '2026-12-16', ratings: [{ area: 'calm', value: 2 }] },
      { day: '2026-12-10', ratings: [{ area: 'calm', value: 5 }] },
      { day: '2026-12-15', ratings: [{ area: 'focus', value: 5 }] },
      { day: '2026-12-14', ratings: [{ area: 'calm', value: 4 }], deletedAt: 1 },
    ];
    expect(loadPoints(days, 'calm', NOW)).toEqual([{ day: '2026-12-16', value: 2 }, { day: '2026-12-10', value: 5 }]);
  });
});
