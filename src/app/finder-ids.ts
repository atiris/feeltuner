import { model, type Audience } from '../domain/model';

/** The twelve everyday feelings home shows while the filter is open: the nine core ones and three finer ones. */
const EVERYDAY = [
  'joy',
  'sadness',
  'fear',
  'anger',
  'disgust',
  'worry',
  'calm',
  'longing',
  'surprise',
  'loneliness',
  'pride',
  'gratitude',
] as const;

/** The drops the filter acts on; children get the core feelings only. */
export const finderIds = (audience: Audience): string[] =>
  EVERYDAY.filter((id) => audience === 'adult' || model.concepts.find((c) => c.id === id)?.level === 'core');
