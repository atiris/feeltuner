import { blendOf } from './entry';
import { model as defaultModel, type Audience, type Blend, type Concept, type FamilyId, type Model } from './model';

/** Most feelings one blend holds. */
export const MAX_BLEND = 3;

/** The tray: concepts of one family (or all), core ones only for kids. */
export function trayConcepts(family: FamilyId | null, audience: Audience, m: Model = defaultModel): Concept[] {
  return m.concepts.filter((c) => (family === null || c.family === family) && (audience === 'adult' || c.level === 'core'));
}

/** What a blend of two or three feelings means: its curated pairs, else just the feelings held together. */
export interface BlendCard {
  concepts: string[];
  curated: Blend[];
}

export function blendCard(concepts: readonly string[], m: Model = defaultModel): BlendCard {
  const ids = [...new Set(concepts)];
  const curated: Blend[] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const b = blendOf(ids[i]!, ids[j]!, m);
      if (b) curated.push(b);
    }
  }
  return { concepts: ids, curated };
}

/** The curated blend a saved entry records: only a pair has one. */
export const blendIdOf = (concepts: readonly string[], m: Model = defaultModel): string | undefined =>
  concepts.length === 2 ? blendOf(concepts[0]!, concepts[1]!, m)?.id : undefined;

/** Acceleration (m/s^2, gravity removed or not) readings that count as a shake. */
const SHAKE_PEAK = 18;
const SHAKE_PEAKS = 4;
const SHAKE_WINDOW_MS = 900;

/** Collects motion samples and says when the phone was shaken: several hard jolts in a short time. */
export class ShakeDetector {
  private peaks: number[] = [];

  /** Feeds one reading; true when this one completes a shake. */
  push(now: number, x: number, y: number, z: number): boolean {
    if (Math.hypot(x, y, z) < SHAKE_PEAK) return false;
    this.peaks = this.peaks.filter((t) => now - t <= SHAKE_WINDOW_MS);
    this.peaks.push(now);
    if (this.peaks.length < SHAKE_PEAKS) return false;
    this.peaks = [];
    return true;
  }
}
