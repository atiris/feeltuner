import { ICON } from './icons';
import type { FilterId } from '../domain/filter';

/** The finder's filter toggles as 24-unit stroke icons in the bead style, one per toggle. */
export const FILTER_ICONS: Record<FilterId, string> = {
  pleasant: ICON.pleasant,
  unpleasant: ICON.unpleasant,
  calm: ICON.calm,
  tense: ICON.tense,
  me: ICON.me,
  someone: ICON.someone,
  situation: ICON.situation,
  past: ICON.past,
  now: ICON.now,
  future: ICON.future,
  alone: ICON.profiles,
  others: ICON.people,
};
