import { INTENSITY_MAX, INTENSITY_MIN } from '../domain/entry';
import { conceptColor, model, type Oklch } from '../domain/model';
import { unit } from '../gfx/variation';

const concepts = new Map(model.concepts.map((c) => [c.id, c]));

/** Draw each pose independently so a drop can linger or adjust on the same side. */
export function varyMotion(node: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const between = node.classList.contains('mo-in_between');
  const range = (low: number, high: number) => low + Math.random() * (high - low);
  let timer: number | undefined;
  function move() {
    const duration = between ? range(1600, 3200) : range(1100, 2400);
    const tilt = between ? range(-24, 24) : range(-10, 10);
    const side = Math.random() < 0.5 ? -1 : 1;
    const angle = between ? tilt * Math.PI / 180 + (side < 0 ? Math.PI : 0) : range(0, 2 * Math.PI);
    const distance = between ? range(2, 5) : range(1, 8);
    const stretch = between ? range(1, 1.07) : range(0.91, 1.09);
    const corner = 50 + side * range(12, 19);
    const opposite = 100 - corner;
    const pose = between
      ? [corner, opposite, opposite, corner].join('% ') + '% / 48% 50% 50% 52%'
      : dropShape(Math.floor(Math.random() * 0xffffffff));
    node.style.setProperty('--move', duration + 'ms');
    node.style.setProperty('--pose', pose);
    node.style.setProperty('--shift', distance * Math.cos(angle) + '% ' + distance * Math.sin(angle) + '%');
    node.style.setProperty('--press', stretch + ' ' + 1 / stretch);
    node.style.setProperty('--tilt', tilt + 'deg');
    timer = window.setTimeout(move, duration + range(800, 4200));
  }
  function start() {
    clearTimeout(timer);
    if (!reduced.matches && (between || node.classList.contains('mo-out_of_sorts'))) {
      timer = window.setTimeout(move, range(150, 1500));
    }
  }
  function varyTempo(event: AnimationEvent) {
    if (event.target !== node) return;
    for (const animation of node.getAnimations()) {
      if (animation instanceof CSSAnimation) animation.updatePlaybackRate(range(0.68, 1.08));
    }
  }
  start();
  reduced.addEventListener('change', start);
  node.addEventListener('animationiteration', varyTempo);
  return () => {
    clearTimeout(timer);
    reduced.removeEventListener('change', start);
    node.removeEventListener('animationiteration', varyTempo);
  };
}

/**
 * The default life of a round button that is not a feeling: at irregular moments it flows into a
 * random new outline and a slight squash (`--pose`, `--press`, `--move`), never in step with another.
 */
export function driftShape(node: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const range = (low: number, high: number) => low + Math.random() * (high - low);
  let timer: number | undefined;
  function move() {
    const duration = range(1400, 3200);
    const stretch = range(0.96, 1.04);
    node.style.setProperty('--move', duration + 'ms');
    node.style.setProperty('--pose', dropShape(Math.floor(Math.random() * 0xffffffff)));
    node.style.setProperty('--press', stretch + ' ' + 1 / stretch);
    timer = window.setTimeout(move, duration + range(300, 2800));
  }
  function start() {
    clearTimeout(timer);
    if (!reduced.matches) timer = window.setTimeout(move, range(100, 1600));
  }
  start();
  reduced.addEventListener('change', start);
  return () => {
    clearTimeout(timer);
    reduced.removeEventListener('change', start);
  };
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
