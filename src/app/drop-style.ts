import { INTENSITY_MAX, INTENSITY_MIN } from '../domain/entry';
import { conceptColor, model, type Oklch } from '../domain/model';
import { unit } from '../gfx/variation';

const concepts = new Map(model.concepts.map((c) => [c.id, c]));

/** Pick a new bearing during the pause between shifts, keeping faces upright. */
export function fidget(node: HTMLElement) {
  let angle = Math.random() * Math.PI * 2;
  function choose() {
    angle += Math.PI * (0.45 + Math.random() * 1.1);
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    node.style.setProperty('--shift', `${6 * x}% ${6 * y}%`);
    node.style.setProperty('--press', `${1 - .06 * x * x + .04 * y * y} ${1 - .06 * y * y + .04 * x * x}`);
    node.style.setProperty('--tilt', `${5 * x}deg`);
  }
  function next(event: AnimationEvent) {
    if (event.animationName === 'mo-fidget') choose();
  }
  choose();
  node.addEventListener('animationiteration', next);
  return () => node.removeEventListener('animationiteration', next);
}

const css = (o: Oklch): string => `oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${o.h.toFixed(1)})`;

/** The CSS color of a concept's drop; a neutral grey for an id the model no longer knows. */
export function conceptCss(id: string): string {
  const c = concepts.get(id);
  return c ? css(conceptColor(model, c)) : 'oklch(0.7 0.02 265)';
}

/** The basic feelings whose drops move in their own way; every feeling below one in the tree inherits it. */
const MOTIONS = ['joy', 'calm', 'in_between', 'out_of_sorts', 'sadness', 'fear', 'anger', 'disgust'];

/** The motion a concept's drop takes: its tree root's own when it has one, else the plain breathing (empty). */
export function motionOf(id: string): string {
  let at = concepts.get(id);
  for (let hops = 0; at?.parent !== undefined && hops < concepts.size; hops++) at = concepts.get(at.parent);
  return at && MOTIONS.includes(at.id) ? at.id : '';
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
