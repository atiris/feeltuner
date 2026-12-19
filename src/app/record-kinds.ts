import type { RecordKind } from '../domain/composer';

/** Each record type's icon: its composer bead and its well in the journal list. */
export const KIND_ICON: Record<RecordKind, string> = {
  mind: 'M12 4c3 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0C6.5 11 9 8 12 4z',
  body: 'M12 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10l6 1.5 6-1.5M12 11.5V15l-3 6M12 15l3 6',
  day: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7',
  people: 'M8 9m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16.5 9.5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3.5 19c0-3 2.2-4.5 4.5-4.5s4.5 1.5 4.5 4.5M14 15c.8-.4 1.6-.5 2.5-.5 2 0 4 1.2 4 4.5',
  partner: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  intimate: 'M15 4a8 8 0 1 0 5 12A7 7 0 0 1 15 4z',
};

/** The diary's page, beside the record kinds in the composer, the dock and the journal. */
export const DIARY_ICON = 'M6 3.5h10.5a1.5 1.5 0 0 1 1.5 1.5v14.5a1 1 0 0 1-1 1H6zM9 3.5v17M12 8h3.5M12 11h3.5';

/** The cycle log's drop with a mark, its bead in Misty's quick menu. */
export const CYCLE_ICON = 'M12 3.5c-3 3-5 5.7-5 8.5a5 5 0 0 0 10 0c0-2.8-2-5.5-5-8.5zM12 16v3.5M9.5 19.5h5';

/** The pin that marks a key event. */
export const EVENT_ICON = 'M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.700-6 10-6 10zM12 11m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0';
