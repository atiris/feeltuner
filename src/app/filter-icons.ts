import type { FilterId } from '../domain/filter';

const RING = 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0';
const PENTAGON = [
  [12, 4],
  [19.6, 9.5],
  [16.7, 18.5],
  [7.3, 18.5],
  [4.4, 9.5],
] as const;

/** The finder's filter toggles as 24-unit stroke icons in the bead style, one per toggle. */
export const FILTER_ICONS: Record<FilterId, string> = {
  pleasant: `${RING}M9 10h.01M15 10h.01M8.5 14.5q3.5 3 7 0`,
  unpleasant: `${RING}M9 10h.01M15 10h.01M8.5 16.5q3.5-3 7 0`,
  // A leaf for calm, a siren for tense.
  calm: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8',
  tense: 'M7 17v-4a5 5 0 0 1 10 0v4M5 17h14v3H5zM12 3v2M4.6 6.6l1.4 1.4M19.4 6.6L18 8',
  // A spiral turning inward for me, a voice reaching out for someone, a compass for the situation.
  me: 'M19 12a6 6 0 0 1-12 0a5 5 0 0 1 10 0a4 4 0 0 1-8 0a3 3 0 0 1 6 0a2 2 0 0 1-4 0a1 1 0 0 1 2 0',
  someone: 'M5 12h.01M9 8.5a5 5 0 0 1 0 7M13 6a8.5 8.5 0 0 1 0 12M17 3.5a12 12 0 0 1 0 17',
  situation: `${RING}M15.5 8.5l-2 5-5 2 2-5z`,
  past: 'M19 12H5M11 6l-6 6 6 6',
  now: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M12 3v3M12 18v3M3 12h3M18 12h3',
  future: 'M5 12h14M13 6l6 6-6 6',
  // One dot alone; a dot inside a five-node mesh with someone.
  alone: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  others: `M${PENTAGON.map(([x, y]) => `${x} ${y}`).join('L')}Z${PENTAGON.map(([x, y]) => `M12 12L${x} ${y}`).join('')}M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0`,
};
