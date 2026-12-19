import { ICON } from './icons';
import type { RecordKind } from '../domain/composer';

/** Each record type's icon: its composer bead and its well in the journal list. */
export const KIND_ICON: Record<RecordKind, string> = {
  mind: ICON.mind,
  body: ICON.body,
  day: ICON.day,
  people: ICON.people,
  partner: ICON.partner,
  intimate: ICON.intimate,
};

/** The diary's page, beside the record kinds in the composer, the dock and the journal. */
export const DIARY_ICON = ICON.journal;

/** The cycle log's drop with a mark, its bead in Misty's quick menu. */
export const CYCLE_ICON = ICON.cycle;

/** The pin that marks a key event. */
export const EVENT_ICON = ICON.event;
