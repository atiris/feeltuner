import { mixLab, oklabToSrgb, oklchToOklab, type Lab, type Rgb } from './color';

/** The paint drops of the colour mixer: seven rainbow hues, white to lighten, black to darken. */
export const PAINTS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'violet', 'white', 'black'] as const;
export type Paint = (typeof PAINTS)[number];

const RAINBOW_HUE = { red: 29, orange: 55, yellow: 88, green: 145, cyan: 195, blue: 262, violet: 305 } as const;
const RAINBOW_L = 0.7;
const RAINBOW_C = 0.17;

/** A paint drop's colour in OKLab. */
export const paintLab = (paint: Paint): Lab =>
  paint === 'white' ? [1, 0, 0] : paint === 'black' ? [0, 0, 0] : oklchToOklab(RAINBOW_L, RAINBOW_C, RAINBOW_HUE[paint]);

/**
 * The colour of the drops mixed so far; with no drop yet the `start` colour shows.
 * An OKLab average that keeps the weighted colourfulness, so red and blue read purple, not grey.
 */
export function mixPaint(start: Lab, drops: readonly Paint[]): Lab {
  if (drops.length === 0) return start;
  return mixLab(drops.map(paintLab), drops.map(() => 1));
}

/** The OKLCH hue of a colour in degrees 0..360. */
export function labHue([, a, b]: Lab): number {
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
}

/** A colour as `#rrggbb`. */
export function toHex(lab: Lab): string {
  const rgb: Rgb = oklabToSrgb(lab);
  return `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
}

export const profileFill = (paint?: Lab) => paint ? toHex(paint) : undefined;

/** Choose the higher contrast ink from the displayed sRGB colour. */
export function profileInk(paint: Lab): string {
  const linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const [r, g, b] = oklabToSrgb(paint);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) > 0.179 ? '#000' : '#fff';
}
