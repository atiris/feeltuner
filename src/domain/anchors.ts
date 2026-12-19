import { shiftDay } from './day';

/** The rows the day record asks after the ratings, one at a time. */
export const ANCHOR_ROWS = ['anchor', 'wins', 'gratitude'] as const;
export type AnchorRow = (typeof ANCHOR_ROWS)[number];

/** The simple vocabulary asks only the first row. */
export const KID_ANCHOR_ROWS: readonly AnchorRow[] = ['anchor'];

/** Days in a row a row is skipped before it rests, and how long it rests. */
const SKIPS_TO_REST = 3;
const REST_DAYS = 7;

/** Per row: the last day it was skipped, how many days in a row, and the day it is asked again. */
export type AnchorSkips = Partial<Record<AnchorRow, { last: string; run: number; until?: string }>>;

/** The rows asked on a day: all for a grown-up, the first for a kid. */
export const rowsFor = (kids: boolean): readonly AnchorRow[] => (kids ? KID_ANCHOR_ROWS : ANCHOR_ROWS);

/** Rows that are resting on `today`: skipped three days in a row, not asked again for 7 days. */
export function restingRows(skips: AnchorSkips, today: string): AnchorRow[] {
  return ANCHOR_ROWS.filter((r) => {
    const until = skips[r]?.until;
    return until !== undefined && today < until;
  });
}

/** The skips after the person skipped `skipped` rows and answered `answered` rows of `day`. */
export function recordSkips(skips: AnchorSkips, day: string, skipped: readonly AnchorRow[], answered: readonly AnchorRow[]): AnchorSkips {
  const next: AnchorSkips = { ...skips };
  for (const row of answered) delete next[row];
  for (const row of skipped) {
    const was = next[row];
    if (was?.last === day) continue;
    const run = was && !was.until && shiftDay(was.last, 1) === day ? was.run + 1 : 1;
    next[row] = run >= SKIPS_TO_REST ? { last: day, run: 0, until: shiftDay(day, REST_DAYS) } : { last: day, run };
  }
  return next;
}

/** Valid stored skips; anything else is dropped. */
export function cleanSkips(raw: unknown): AnchorSkips {
  const out: AnchorSkips = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const row of ANCHOR_ROWS) {
    const v = (raw as Record<string, unknown>)[row];
    if (typeof v !== 'object' || v === null) continue;
    const { last, run, until } = v as Record<string, unknown>;
    if (typeof last !== 'string' || typeof run !== 'number') continue;
    out[row] = { last, run, ...(typeof until === 'string' ? { until } : {}) };
  }
  return out;
}

/** The row Misty asks now: the first offered row that is neither answered, skipped nor resting. */
export function nextRow(offered: readonly AnchorRow[], settled: readonly AnchorRow[]): AnchorRow | undefined {
  return offered.find((r) => !settled.includes(r));
}
