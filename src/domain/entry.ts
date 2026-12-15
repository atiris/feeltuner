import { model as defaultModel, type Blend, type Model } from './model';

export const INTENSITY_MIN = 1;
export const INTENSITY_MAX = 5;
export const INTENSITY_DEFAULT = 3;

export type ShareLevel = 'private';

export interface Feeling {
  conceptId: string;
  /** 1..5 */
  intensity: number;
}

/** One saved moment; concept ids only, so a language switch never breaks history. */
export interface Entry {
  id: string;
  profileId: string;
  /** Epoch milliseconds. */
  time: number;
  feelings: Feeling[];
  /** Curated blend of the two feelings, when they were blended and the pair is known. */
  blendId?: string;
  bodyStates: string[];
  tag: string;
  note: string;
  shareLevel: ShareLevel;
}

export const clampIntensity = (v: number): number =>
  Math.min(INTENSITY_MAX, Math.max(INTENSITY_MIN, Math.round(v)));

/** The curated blend of two concepts, in either order. */
export function blendOf(a: string, b: string, m: Model = defaultModel): Blend | undefined {
  return m.blends.find((x) => (x.pair[0] === a && x.pair[1] === b) || (x.pair[0] === b && x.pair[1] === a));
}
