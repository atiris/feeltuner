import { describe, expect, it } from 'vitest';
import { cleanSkips, nextRow, recordSkips, restingRows, rowsFor } from './anchors';

describe('anchor row skips', () => {
  it('rests a row skipped three days in a row for 7 days, then asks again', () => {
    let skips = recordSkips({}, '2026-12-10', ['wins'], []);
    skips = recordSkips(skips, '2026-12-11', ['wins'], []);
    expect(restingRows(skips, '2026-12-12')).toEqual([]);
    skips = recordSkips(skips, '2026-12-12', ['wins'], []);
    expect(restingRows(skips, '2026-12-13')).toEqual(['wins']);
    expect(restingRows(skips, '2026-12-18')).toEqual(['wins']);
    expect(restingRows(skips, '2026-12-19')).toEqual([]);
  });

  it('restarts the run after a gap, an answer, or the same day twice', () => {
    let skips = recordSkips({}, '2026-12-10', ['gratitude'], []);
    skips = recordSkips(skips, '2026-12-10', ['gratitude'], []);
    skips = recordSkips(skips, '2026-12-12', ['gratitude'], []);
    expect(skips.gratitude?.run).toBe(1);
    expect(recordSkips(skips, '2026-12-13', [], ['gratitude']).gratitude).toBeUndefined();
  });

  it('asks the first unsettled row; kids get only the anchor', () => {
    expect(nextRow(rowsFor(false), ['anchor'])).toBe('wins');
    expect(nextRow(rowsFor(true), ['anchor'])).toBeUndefined();
  });

  it('drops invalid stored skips', () => {
    expect(cleanSkips({ anchor: { last: '2026-12-10', run: 2 }, wins: 3, bogus: {} })).toEqual({ anchor: { last: '2026-12-10', run: 2 } });
  });
});
