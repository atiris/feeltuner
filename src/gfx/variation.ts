/**
 * Stable per-drop variation: no two drops are cut from the same mold, yet each keeps its
 * own look from one frame and one visit to the next. Pure, from a number or a string.
 */

/** A well-mixed 32-bit hash of an integer (lowbias32). */
export function hash32(n: number): number {
  let x = n >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

/** A 32-bit seed from a string (FNV-1a, then mixed). */
export function seedOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return hash32(h);
}

/** A stable number in [0, 1) for a seed and a channel, so one seed gives several. */
export const unit = (seed: number, channel = 0): number => hash32(seed + Math.imul(channel, 0x9e3779b9)) / 2 ** 32;

/** A size factor around 1, at most `spread` either way. */
export const sizeJitter = (seed: number, spread = 0.08): number => 1 + (unit(seed, 7) * 2 - 1) * spread;
