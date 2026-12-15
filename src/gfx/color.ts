export type Rgb = [number, number, number];

/** OKLCH (hue in degrees) to gamma-encoded sRGB in 0..1, clamped to the gamut. */
export function oklchToSrgb(l: number, c: number, hueDeg: number): Rgb {
  const h = (hueDeg * Math.PI) / 180;
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin: Rgb = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  return lin.map((x) => {
    const v = Math.min(1, Math.max(0, x));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  }) as Rgb;
}

/** Emotion family hues, read from the theme tokens so CSS stays the one source. */
export const FAMILIES = [
  'threat',
  'obstacle',
  'rejection',
  'loss',
  'social',
  'approach',
  'calm',
  'connection',
  'mixed',
] as const;
export type Family = (typeof FAMILIES)[number];

export function familyHue(family: Family): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--hue-${family}`);
  return Number.parseFloat(raw) || 0;
}

export const toCss = ([r, g, b]: Rgb, alpha = 1): string =>
  `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${alpha})`;
