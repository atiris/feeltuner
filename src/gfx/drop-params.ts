import { oklchToSrgb, type Rgb } from './color';

/** Tunable look of the drop; the `#/lab` sliders edit these, the chosen values live here. */
export interface DropParams {
  /** Radius in CSS px. */
  radius: number;
  /** Mood tint hue in OKLCH degrees. */
  tintHue: number;
  /** 0 = clear water, 1 = strongly colored. */
  tintAmount: number;
  /** Lens strength; above 1 the view through the drop flips like real water. */
  refraction: number;
  /** 0 = stiff, 1 = very jelly. */
  wobble: number;
  /** Mood arousal, drives the breathing rhythm. */
  arousal: number;
  /** 0 = perfectly round, higher rests flatter on its base. */
  flatten: number;
}

export const DROP_DEFAULTS: DropParams = {
  radius: 40,
  tintHue: 195,
  tintAmount: 0.2,
  refraction: 2.8,
  wobble: 0.6,
  arousal: 0.3,
  flatten: 0.12,
};

/** Where the drop sits, in CSS px of the viewport (y down). */
export interface DropPlacement {
  visible: boolean;
  /** Up to four colours suspended in the dock button. */
  pigments?: Rgb[];
  /** Progress of the welcome glass growing over the incoming streams. */
  forming?: number;
  x: number;
  y: number;
}

/** The mood tint: bright and clean so a thin film of it keeps the water clear. */
export const dropTint = (hue: number): Rgb => oklchToSrgb(0.8, 0.13, hue);

/** Hit test with a little slack so a finger at the rim still catches the drop. */
export function hitsDrop(place: DropPlacement, radius: number, x: number, y: number): boolean {
  return place.visible && Math.hypot(x - place.x, y - place.y) <= Math.max(radius * 1.1, 22);
}
