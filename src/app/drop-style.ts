import { INTENSITY_MAX, INTENSITY_MIN } from '../domain/entry';
import { conceptColor, model, type Oklch } from '../domain/model';
import { unit } from '../gfx/variation';

const concepts = new Map(model.concepts.map((c) => [c.id, c]));

const css = (o: Oklch): string => `oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${o.h.toFixed(1)})`;

/** The CSS color of a concept's drop; a neutral grey for an id the model no longer knows. */
export function conceptCss(id: string): string {
  const c = concepts.get(id);
  return c ? css(conceptColor(model, c)) : 'oklch(0.7 0.02 265)';
}

/** A drop's own resting outline: four corner pairs from the seed, each 40-60 %. */
export function dropShape(seed: number): string {
  const [a, b, c, d] = [0, 1, 2, 3].map((k) => Math.round(40 + unit(seed, k) * 20)) as [number, number, number, number];
  return `${a}% ${100 - a}% ${b}% ${100 - b}% / ${c}% ${d}% ${100 - d}% ${100 - c}%`;
}

/** Drop diameter in px for an intensity, growing linearly between the two sizes. */
export function dotSize(intensity: number, min = 28, max = 56): number {
  const f = (intensity - INTENSITY_MIN) / (INTENSITY_MAX - INTENSITY_MIN);
  return Math.round(min + (max - min) * Math.min(1, Math.max(0, f)));
}
