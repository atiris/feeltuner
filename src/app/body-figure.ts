import type { BodyMark, BodyRegion } from '../domain/body';

/** The figure's drawing space; the map scales it to its height. */
export const VIEW_W = 200;
export const VIEW_H = 400;
const MID = VIEW_W / 2;

export type Side = 'front' | 'back';

export interface Shape {
  region: Exclude<BodyRegion, 'whole'>;
  /** Where the region glows when marked: a soft shape, blurred and kept inside the body. */
  d: string;
  /** The invisible tap target, larger than `d` where the region is small (44 px at the map's size). */
  hit: string;
}

type Pt = [number, number];
/** One cubic segment: two control points and its end. */
type Seg = [Pt, Pt, Pt];

const pt = ([x, y]: Pt): string => `${+x.toFixed(2)} ${+y.toFixed(2)}`;

/**
 * A closed outline symmetric about the middle, from the right half: `start` and the
 * segments sit at x offsets from the middle, top center down the right side to the
 * bottom center; the left side is the same path mirrored and walked back up.
 */
function mirrored(start: Pt, segs: readonly Seg[]): string {
  const right = (p: Pt): Pt => [MID + p[0], p[1]];
  const left = (p: Pt): Pt => [MID - p[0], p[1]];
  let d = `M${pt(right(start))}`;
  for (const [a, b, p] of segs) d += `C${pt(right(a))} ${pt(right(b))} ${pt(right(p))}`;
  for (let i = segs.length - 1; i >= 0; i--) {
    const [a, b] = segs[i]!;
    d += `C${pt(left(b))} ${pt(left(a))} ${pt(left(i ? segs[i - 1]![2] : start))}`;
  }
  return d + 'z';
}

const ell = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;

const rr = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/** A rounded bar of radius `r` from one point to another, like a thick round-capped line. */
function capsule(x1: number, y1: number, x2: number, y2: number, r: number): string {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const nx = (-(y2 - y1) / len) * r;
  const ny = ((x2 - x1) / len) * r;
  return (
    `M${pt([x1 + nx, y1 + ny])}L${pt([x2 + nx, y2 + ny])}` +
    `A${r} ${r} 0 0 0 ${pt([x2 - nx, y2 - ny])}L${pt([x1 - nx, y1 - ny])}A${r} ${r} 0 0 0 ${pt([x1 + nx, y1 + ny])}z`
  );
}

/** A path drawn on the right side of the figure and again mirrored on the left. */
const both = (draw: (flip: (x: number) => number) => string): string =>
  draw((x) => x) + draw((x) => VIEW_W - x);

/**
 * The adult: a calm standing figure of real proportions (about seven and a half heads),
 * arms loose beside the body, gender-neutral. Front and back share the outline.
 */
export const ADULT_OUTLINE = mirrored(
  [0, 8],
  [
    [[12, 8], [22, 19], [22, 32]], // head
    [[22, 46], [17, 55], [11, 60]], // jaw
    [[10, 63], [11, 67], [12, 71]], // neck
    [[17, 76], [30, 78], [39, 82]], // trapezius
    [[47, 85], [52, 93], [52, 106]], // shoulder
    [[52, 122], [54, 140], [55, 158]], // upper arm to the elbow
    [[56, 176], [57, 190], [56, 204]], // forearm to the wrist
    [[58, 212], [59, 226], [57, 236]], // back of the hand
    [[55, 243], [49, 244], [47, 238]], // fingertips
    [[45, 230], [46, 216], [47, 204]], // palm side
    [[46, 190], [44, 175], [43, 160]], // inner forearm
    [[41, 140], [38, 122], [36, 112]], // inner upper arm
    [[35, 109], [34, 109], [33, 111]], // armpit
    [[31, 128], [29, 144], [29, 160]], // side to the waist
    [[29, 178], [37, 192], [38, 208]], // hip
    [[39, 234], [33, 268], [27, 292]], // thigh to the knee
    [[26, 302], [29, 318], [27, 334]], // calf
    [[25, 350], [20, 362], [19, 372]], // ankle
    [[20, 380], [24, 388], [22, 393]], // heel
    [[19, 396], [7, 396], [5, 391]], // sole
    [[5, 384], [9, 376], [9, 368]], // inner ankle
    [[8, 350], [9, 330], [8, 316]], // inner calf
    [[7, 300], [8, 290], [7, 282]], // inner knee
    [[5, 250], [4, 226], [2, 216]], // inner thigh
    [[1.5, 214], [0.5, 213], [0, 213]], // crotch
  ],
);

/** Shapes in drawing order: a later shape lies on top and takes the tap. */
const ADULT_LIMBS: Shape[] = [
  {
    region: 'legs',
    d: both((x) => capsule(x(117), 224, x(115), 290, 12) + capsule(x(115), 290, x(113), 372, 7)),
    hit: both((x) => capsule(x(117), 226, x(115), 290, 18) + capsule(x(115), 290, x(113), 380, 14)),
  },
  {
    region: 'arms',
    d: both((x) => capsule(x(146), 114, x(149), 158, 7) + capsule(x(149), 158, x(151), 200, 5)),
    hit: both((x) => capsule(x(146), 114, x(149), 158, 14) + capsule(x(149), 158, x(151), 200, 14)),
  },
  {
    region: 'hands',
    d: both((x) => ell(x(153), 223, 6, 11)),
    hit: both((x) => ell(x(153), 224, 25, 25)),
  },
  {
    region: 'shoulders',
    d: both((x) => ell(x(140), 92, 12, 10)),
    hit: both((x) => ell(x(140), 94, 17, 15)),
  },
];

const ADULT: Record<Side, Shape[]> = {
  front: [
    { region: 'belly', d: ell(MID, 192, 26, 16), hit: rr(66, 172, 68, 42, 14) },
    { region: 'stomach', d: ell(MID, 154, 24, 14), hit: rr(68, 138, 64, 34, 12) },
    { region: 'chest', d: ell(MID, 112, 32, 22), hit: rr(64, 80, 72, 58, 18) },
    ...ADULT_LIMBS,
    { region: 'head', d: ell(MID, 33, 20, 24), hit: ell(MID, 28, 32, 32) },
    // Throat and face sit close: their hit areas reach sideways rather than overlap.
    { region: 'throat', d: ell(MID, 68, 9, 8), hit: rr(75, 56, 50, 24, 10) },
    { region: 'heart', d: ell(114, 110, 8, 8), hit: ell(115, 110, 13, 13) },
    { region: 'face', d: ell(MID, 38, 14, 16), hit: ell(MID, 38, 20, 19) },
  ],
  back: [
    { region: 'back', d: ell(MID, 148, 30, 56), hit: rr(64, 80, 72, 134, 22) },
    ...ADULT_LIMBS,
    { region: 'head', d: ell(MID, 33, 20, 24), hit: ell(MID, 30, 32, 32) },
  ],
};

/** The kids' figure is Misty: a round drop with a soft tip, stubby arms and legs, and his face. */
export const KID_OUTLINE = mirrored(
  [0, 96],
  [
    [[6, 96], [12, 102], [20, 112]], // soft tip
    [[40, 136], [70, 174], [72, 224]], // round side
    [[82, 226], [92, 238], [94, 252]], // arm out
    [[96, 264], [90, 274], [82, 272]], // round hand
    [[77, 271], [74, 267], [73, 264]], // under the arm
    [[72, 294], [60, 316], [42, 322]], // round bottom
    [[36, 326], [32, 332], [32, 344]], // leg
    [[32, 356], [32, 366], [30, 372]],
    [[28, 380], [14, 380], [12, 372]], // foot
    [[11, 362], [11, 346], [12, 336]], // inner leg
    [[10, 332], [5, 332], [0, 332]],
  ],
);

const KID_LIMBS: Shape[] = [
  {
    region: 'legs',
    d: both((x) => capsule(x(121), 336, x(120), 366, 7)),
    hit: both((x) => capsule(x(121), 332, x(120), 368, 16)),
  },
  {
    region: 'arms',
    d: both((x) => ell(x(178), 246, 8, 8)),
    hit: both((x) => capsule(x(168), 238, x(180), 248, 14)),
  },
  {
    region: 'hands',
    d: both((x) => ell(x(187), 261, 7, 8)),
    hit: both((x) => ell(x(188), 262, 22, 22)),
  },
];

const KID_HEAD: Shape = { region: 'head', d: ell(MID, 172, 44, 40), hit: ell(MID, 160, 62, 64) };

const KID: Record<Side, Shape[]> = {
  front: [
    KID_HEAD,
    { region: 'chest', d: ell(MID, 242, 42, 18), hit: rr(48, 222, 104, 40, 18) },
    { region: 'stomach', d: ell(MID, 290, 42, 22), hit: rr(44, 262, 112, 60, 24) },
    ...KID_LIMBS,
    { region: 'heart', d: ell(118, 238, 8, 8), hit: ell(119, 238, 13, 13) },
  ],
  back: [{ region: 'back', d: ell(MID, 266, 40, 36), hit: rr(42, 222, 116, 100, 30) }, ...KID_LIMBS, KID_HEAD],
};

/** Misty's face, on his front only: eye centers and the mouth. */
export const KID_EYES: Pt[] = [
  [86, 186],
  [114, 186],
];
export const KID_MOUTH = 'M91 206q9 8 18 0';

/** Faint lines that tell the back from the front: the spine and the shoulder blades. */
export const BACK_LINES =
  'M100 84C99 120 101 168 100 204' + both((x) => `M${x(116)} 102C${x(126)} 108 ${x(128)} 122 ${x(122)} 134`);

export const outlineOf = (kid: boolean): string => (kid ? KID_OUTLINE : ADULT_OUTLINE);

export const shapesOf = (kid: boolean, side: Side): Shape[] => (kid ? KID : ADULT)[side];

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
