/**
 * The one motion system: easing curves and durations shared by CSS (as custom
 * properties set on the root at start) and by Web Animations in scripts.
 */

export const EASE = {
  /** A drop popping into place: overshoots, then settles. */
  spring: 'cubic-bezier(0.34, 1.6, 0.5, 1)',
  /** Liquid spreading out: a softer overshoot. */
  springSoft: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)',
  /** Things arriving and settling without a bounce. */
  out: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  /** Liquid pouring across the screen. */
  inOut: 'cubic-bezier(0.5, 0, 0.2, 1)',
} as const;

/** Durations in ms. */
export const DUR = {
  /** Blinks, presses. */
  instant: 80,
  /** Hover and colour feedback, labels fading. */
  fast: 160,
  /** Chips and toggles settling. */
  base: 300,
  /** Pours, floods and spreads. */
  pour: 420,
  /** Entrances and the drop gliding to a new place. */
  slow: 700,
} as const;

/** Writes the presets as `--ease-*` and `--dur-*` custom properties on the root. */
export function applyMotion(root: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(EASE)) root.style.setProperty(`--ease-${kebab(k)}`, v);
  for (const [k, v] of Object.entries(DUR)) root.style.setProperty(`--dur-${kebab(k)}`, `${v}ms`);
}

const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
