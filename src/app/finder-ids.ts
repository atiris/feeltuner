import { visibleTo, type Audience } from '../domain/model';

/** The twelve everyday feelings home shows while the filter is open, top to bottom: three finer shades, then the general ones nearest the thumb. */
const EVERYDAY = [
  'loneliness',
  'pride',
  'gratitude',
  'joy',
  'sadness',
  'fear',
  'anger',
  'disgust',
  'worry',
  'calm',
  'longing',
  'surprise',
] as const;

/** The drops the filter acts on; children get the basic and middle feelings only. */
export const finderIds = (audience: Audience): string[] =>
  EVERYDAY.filter((id) => visibleTo(id, audience));
