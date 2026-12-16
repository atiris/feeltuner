import type { BodyMark, BodyRegion } from '../domain/body';

/** The figure's drawing space; the map scales it to its width. */
export const VIEW_W = 200;
export const VIEW_H = 400;

export type Side = 'front' | 'back';

export interface Shape {
  region: Exclude<BodyRegion, 'whole'>;
  d: string;
}

const ell = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;

const rr = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/** Shapes in drawing order: a later shape lies on top and takes the tap. */
const ADULT_LIMBS: Shape[] = [
  { region: 'legs', d: rr(72, 232, 25, 150, 12) + rr(103, 232, 25, 150, 12) },
  { region: 'arms', d: rr(40, 104, 19, 94, 9.5) + rr(141, 104, 19, 94, 9.5) },
  { region: 'hands', d: ell(49.5, 212, 11, 14) + ell(150.5, 212, 11, 14) },
  { region: 'shoulders', d: ell(62, 100, 15, 12) + ell(138, 100, 15, 12) },
  { region: 'head', d: ell(100, 44, 30, 32) },
];

const ADULT: Record<Side, Shape[]> = {
  front: [
    { region: 'belly', d: rr(70, 190, 60, 42, 18) },
    { region: 'stomach', d: rr(72, 150, 56, 38, 14) },
    { region: 'chest', d: rr(68, 92, 64, 56, 18) },
    ...ADULT_LIMBS,
    { region: 'throat', d: rr(90, 72, 20, 20, 6) },
    { region: 'heart', d: ell(113, 116, 10, 10) },
    { region: 'face', d: ell(100, 61, 18, 14) },
  ],
  back: [{ region: 'back', d: rr(67, 92, 66, 140, 22) }, ...ADULT_LIMBS],
};

/** The kids' figure: a friendly drop with small arms and legs. */
const KID_LIMBS: Shape[] = [
  { region: 'legs', d: rr(72, 318, 22, 58, 11) + rr(106, 318, 22, 58, 11) },
  { region: 'arms', d: ell(30, 232, 13, 26) + ell(170, 232, 13, 26) },
  { region: 'hands', d: ell(24, 266, 11, 11) + ell(176, 266, 11, 11) },
];

const KID: Record<Side, Shape[]> = {
  front: [
    ...KID_LIMBS,
    { region: 'head', d: ell(100, 150, 46, 40) },
    { region: 'chest', d: ell(100, 220, 40, 22) },
    { region: 'heart', d: ell(116, 218, 9, 9) },
    { region: 'stomach', d: ell(100, 270, 46, 26) },
  ],
  back: [...KID_LIMBS, { region: 'head', d: ell(100, 150, 46, 40) }, { region: 'back', d: ell(100, 250, 56, 48) }],
};

/** The drop body behind the kids' regions, and where its eyes sit. */
export const KID_OUTLINE = 'M100 34C76 92 22 160 22 236a78 78 0 0 0 156 0C178 160 124 92 100 34z';
export const KID_EYES: [number, number][] = [
  [86, 146],
  [114, 146],
];

export const shapesOf = (kid: boolean, side: Side): Shape[] => (kid ? KID : ADULT)[side];

/** The regions a figure can mark, front and back, in a stable order. */
export function regionsOf(kid: boolean): BodyRegion[] {
  const all = [...shapesOf(kid, 'front'), ...shapesOf(kid, 'back')].map((s) => s.region);
  return [...new Set<BodyRegion>([...all, 'whole'])];
}

/** The side a region is drawn on; regions on both sides prefer the front. */
export const sideOf = (kid: boolean, region: BodyRegion): Side =>
  region === 'whole' || shapesOf(kid, 'front').some((s) => s.region === region) ? 'front' : 'back';

/** How full each marked region looks; a stronger mark fills more. */
export const markFills = (marks: readonly BodyMark[]): Partial<Record<BodyRegion, number>> =>
  Object.fromEntries(marks.map((m) => [m.region, m.intensity ? 0.4 + 0.12 * m.intensity : 0.85]));

/** The side that shows most of these regions; the front on a tie. */
export function sideFor(kid: boolean, regions: readonly BodyRegion[]): Side {
  const back = regions.filter((r) => sideOf(kid, r) === 'back').length;
  return back > regions.length - back ? 'back' : 'front';
}

/** Liquid fill for a region in the feeling's hue; `amount` 0..1 sets how full it looks. */
export const regionFill = (hue: number, amount = 1): string =>
  `oklch(0.74 ${(0.06 + 0.08 * amount).toFixed(3)} ${Math.round(hue)} / ${(0.25 + 0.6 * amount).toFixed(2)})`;
