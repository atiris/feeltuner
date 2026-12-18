export type Rgb = [number, number, number];
/** OKLab: lightness 0..1 and the a/b opponent axes. */
export type Lab = [number, number, number];

export function oklchToOklab(l: number, c: number, hueDeg: number): Lab {
  const h = (hueDeg * Math.PI) / 180;
  return [l, c * Math.cos(h), c * Math.sin(h)];
}

/** OKLCH (hue in degrees) to gamma-encoded sRGB in 0..1, clamped to the gamut. */
export function oklchToSrgb(l: number, c: number, hueDeg: number): Rgb {
  return oklabToSrgb(oklchToOklab(l, c, hueDeg));
}

export const MAX_CHROMA_BOOST = 3;

/**
 * Weighted OKLab mix that keeps the weighted chroma: a plain average of two distant hues
 * falls toward gray (the muddy brown of paint), so the mixed hue is rescaled to the
 * average colorfulness. Only exact complements still meet in gray.
 */
export function mixLab(colors: readonly Lab[], weights: readonly number[]): Lab {
  let sum = 0;
  let l = 0;
  let a = 0;
  let b = 0;
  let chroma = 0;
  colors.forEach(([cl, ca, cb], i) => {
    const w = weights[i] ?? 0;
    sum += w;
    l += cl * w;
    a += ca * w;
    b += cb * w;
    chroma += Math.hypot(ca, cb) * w;
  });
  if (sum <= 0) return [0, 0, 0];
  l /= sum;
  a /= sum;
  b /= sum;
  chroma /= sum;
  const c = Math.hypot(a, b);
  // Capped so near-complements fade smoothly to gray instead of jumping hue.
  const k = c > 1e-6 ? Math.min(chroma / c, MAX_CHROMA_BOOST) : 1;
  return [l, a * k, b * k];
}

/**
 * The color of one pool made from two (`a` the larger by weight). Unlike the spatial
 * `mixLab`, a merge is a single event, so it may turn the hue along the arc between the
 * two: the further apart the hues, the more the larger pool keeps its own, so opposite
 * feelings never cancel into gray. Lightness and chroma are the weighted averages.
 */
export function mergeLab(a: Lab, b: Lab, wa: number, wb: number): Lab {
  const sum = wa + wb;
  if (sum <= 0) return a;
  const share = wb / sum;
  const ca = Math.hypot(a[1], a[2]);
  const cb = Math.hypot(b[1], b[2]);
  const l = a[0] + (b[0] - a[0]) * share;
  const c = ca + (cb - ca) * share;
  // A gray pool has no hue to keep or give.
  if (ca < 1e-6 || cb < 1e-6) {
    const ha = ca < 1e-6 ? Math.atan2(b[2], b[1]) : Math.atan2(a[2], a[1]);
    return [l, c * Math.cos(ha), c * Math.sin(ha)];
  }
  const ha = Math.atan2(a[2], a[1]);
  let dh = Math.atan2(b[2], b[1]) - ha;
  dh = Math.atan2(Math.sin(dh), Math.cos(dh)); // shortest arc, -PI..PI
  const h = ha + dh * share * (1 - Math.abs(dh) / Math.PI);
  return [l, c * Math.cos(h), c * Math.sin(h)];
}

/** OKLab to gamma-encoded sRGB in 0..1, clamped to the gamut. */
export function oklabToSrgb([l, a, b]: Lab): Rgb {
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

/** A family colour's lightness and chroma. */
export interface Tone {
  l: number;
  c: number;
}

/** The theme's family lightness and chroma (`--family-l`, `--family-c`). */
export function themeTone(): Tone {
  const style = getComputedStyle(document.documentElement);
  return {
    l: Number.parseFloat(style.getPropertyValue('--family-l')) || 0.74,
    c: Number.parseFloat(style.getPropertyValue('--family-c')) || 0.14,
  };
}

/** A family's pool color in OKLab, from the theme's family lightness, chroma and hue. */
export function familyLab(family: Family): Lab {
  const { l, c } = themeTone();
  return oklchToOklab(l, c, familyHue(family));
}

/** Below this chroma a pool is clear water, which looks the same in every theme. */
const WATER_CHROMA = 0.06;

/**
 * A colour made for one family tone moved to another: lightness shifts and chroma scales
 * by the same amount as the family colour's, the hue stays (a feeling keeps its hue).
 */
export function retone([l, a, b]: Lab, from: Tone, to: Tone): Lab {
  if (Math.hypot(a, b) < WATER_CHROMA) return [l, a, b];
  const k = to.c / from.c;
  return [Math.min(Math.max(l + to.l - from.l, 0), 1), a * k, b * k];
}

export const toCss =([r, g, b]: Rgb, alpha = 1): string =>
  `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${alpha})`;
