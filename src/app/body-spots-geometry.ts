import type { BodyView } from '../domain/body-spots';

/**
 * The double figure of the owner's prototype (`ideas/body-marker/index.html`): the person
 * seen from behind (left, right hand raised) and from the front (right), in this space.
 */
export const VIEW_W = 684;
export const VIEW_H = 730;
/** The top of both heads (the contour starts there) and the knee line; the body page puts its labels and the multi-mark bead from them. */
export const HEAD_TOP = 10;
export const KNEE_Y = 500;
/** Where each figure's vertical axis sits. */
export const FIGURE_X: Readonly<Record<BodyView, number>> = { back: 189, front: 495 };

/** One continuous contour of the positive-x half, from the top centre down to the crotch; mirrored for the other half. */
const HALF = `M0 10 C29 10 42 30 39 61
Q47 56 42 74 Q40 82 36 81
Q33 95 23 104 L24 118
C30 128 53 131 71 137
C94 143 96 165 99 185
Q108 208 115 236
C131 257 134 292 147 314
L161 326 Q165 330 173 334
Q178 341 169 339 L159 334
L176 363 Q178 370 172 367 L158 347
L172 374 Q173 381 167 377 L153 350
L163 378 Q163 384 158 381 L147 353
L153 375 Q152 381 148 377
L138 354 Q132 343 132 323
C116 296 100 282 94 251
Q73 212 68 191
C63 222 53 246 58 271
C63 300 82 323 77 381
C76 426 59 477 58 501
C58 521 68 536 60 581
L45 662 Q44 677 53 690
L61 704 Q65 713 55 714
L23 714 Q15 713 17 701
L20 670 C18 631 7 592 13 551
Q17 527 12 507
C8 480 12 469 7 432
Q2 397 0 364`;

/** The same half with the arm raised and the hand open: the person's right side seen from behind. */
const RAISED = HALF.replace(
  /C94[^]*?68 191/,
  `C94 143 100 175 116 194
C113 167 119 133 118 115
C117 108 112 104 109 98 L102 85
C100 80 105 78 108 82 L114 90
Q117 93 116 84 L113 56
C112.5 50 120 49 120.5 55 L123 80
Q124 84 124.5 80 L124 46
C124 40 132 40 132 46 L132 79
Q132.7 83 133.5 79 L135 52
C135.5 46 143 47 142.5 53 L141.5 83
Q142 86 143 83 L145 66
C145.5 61 152 62 151.5 68 L149 92
C148 104 141 110 140 117
C139 149 157 203 145 225
Q135 240 115 230 Q92 210 68 191`,
);

/** A figure's two halves, open (for the outline stroke); the clip path closes them. `k` is the x scale. */
export const OUTLINE: Readonly<Record<BodyView, readonly { k: 1 | -1; d: string }[]>> = {
  back: [
    { k: 1, d: RAISED },
    { k: -1, d: HALF },
  ],
  front: [
    { k: 1, d: HALF },
    { k: -1, d: HALF },
  ],
};

export interface FigureArt {
  shirt: string;
  hair: string;
  hairLines: string;
  /** Collar, hem, sleeves and shoes. */
  seams: string;
  /** Soft lines (chest and leg folds). */
  folds: string;
  face: string;
  /** Knees (front) or the knee backs and the spine (back). */
  extra: string;
}

const FOLDS = 'M-33 124 Q-62 153 -68 191 M33 124 Q62 153 68 191 M-63 315 Q-80 377 -54 481 T-41 643 M63 315 Q80 377 54 481 T41 643';

export const ART: Readonly<Record<BodyView, FigureArt>> = {
  front: {
    shirt: 'M-120 190 L-68 204 L-72 307 Q0 321 72 307 L68 204 L120 190 V115 H36 Q0 168 -36 115 H-120Z',
    hair: 'M-44 66 L-32 73 Q-34 51 -26 39 Q-9 44 14 29 Q30 40 33 65 L44 56 V0 H-44Z',
    hairLines: 'M-26 31 Q-7 33 10 21',
    seams: 'M-36 115 Q0 168 36 115 M-72 301 Q0 315 72 301 M-108 181 L-65 194 M108 181 L65 194 M-65 645 H-10 M10 645 H65 M-70 708 H70',
    folds: FOLDS,
    face: 'M-28 62 Q-20 58 -10 62 M10 62 Q20 58 28 62 M-25 68 Q-19 72 -13 68 M13 68 Q19 72 25 68 M0 69 L-3 80 H4 M-8 90 Q0 94 8 90 M-23 103 Q0 120 23 103',
    extra: 'M-51 494 Q-35 513 -19 494 M51 494 Q35 513 19 494',
  },
  back: {
    // The raised arm's sleeve runs up along it.
    shirt: 'M-120 190 L-68 204 L-72 307 Q0 321 72 307 L68 216 L89 216 L112 168 V115 H36 Q0 136 -36 115 H-120Z',
    hair: 'M-44 58 L-37 62 Q-36 90 -24 105 L-21 101 Q-16 108 -6 109 L-9 105 Q1 110 15 106 L12 109 Q33 105 37 63 L44 58 V0 H-44Z',
    hairLines: 'M-30 47 Q-29 28 -12 23 M-22 43 Q-18 33 -10 30 M24 71 Q19 81 10 84',
    seams: 'M-36 115 Q0 136 36 115 M-72 301 Q0 315 72 301 M-108 181 L-65 194 M112 151 L82 207 M-65 645 H-10 M10 645 H65 M-70 708 H70',
    folds: FOLDS,
    face: '',
    extra: 'M-16 502 Q-32 492 -53 503 M16 502 Q32 492 53 503 M0 148 V168',
  },
};

/** The trousers and the shoes, the same on both sides. */
export const TROUSERS = 'M-89 278H89V647H-89Z';
export const SHOES = 'M-70 665H70V720H-70Z';

export interface SpotShape {
  /** The spot id, `<view>.<part>` or `<view>.<left|right>-<part>`. */
  id: string;
  view: BodyView;
  /** Path in the figure's space (region boundaries reach past the silhouette, which clips them); mirrored by `flip`. */
  d: string;
  flip: 1 | -1;
}

const HEAD_FRONT: Record<string, string> = {
  forehead: 'M-55 0 H55 V56 Q0 48 -55 56',
  face: 'M-55 56 Q0 48 55 56 V99 L24 103 Q0 119 -24 103 L-55 99',
};
const HEAD_BACK: Record<string, string> = {
  crown: 'M-55 0 H55 V56 Q0 48 -55 56',
  occiput: 'M-55 56 Q0 48 55 56 V99 L24 103 Q0 119 -24 103 L-55 99',
};
const NECK = 'M-24 103 Q0 119 24 103 L40 129 Q0 151 -40 129';
const CHEST = 'M-40 129 Q0 151 40 129 Q48 166 68 191 L68 229 Q0 243 -68 229 L-68 191 Q-48 166 -40 129';
const BELLY_CENTER = 'M-22 235 Q0 237 22 235 V310 Q0 311 -22 310';
const BELLY_SIDE = 'M22 235 Q45 234 68 229 V303 Q45 309 22 310';
const LOWER_BACK = 'M-68 229 Q0 243 68 229 L68 303 Q0 317 -68 303';

const ARM: Record<string, string> = {
  shoulder: 'M40 129 L48 110 H110 V170 L62 185 Q48 166 40 129',
  'upper-arm': 'M62 185 L110 170 L124 222 L79 235 L68 191',
  elbow: 'M79 235 L124 222 L136 254 L91 267',
  forearm: 'M91 267 L136 254 L164 321 L131 334',
  hand: 'M131 334 L164 321 L190 334 V390 H130',
};
/** The raised right arm seen from behind: the elbow out to the side, the hand up by the head. */
const RAISED_ARM: Record<string, string> = {
  shoulder: 'M40 129 L48 110 H115 L83 202 L68 191 Q48 166 40 129',
  'upper-arm': 'M115 110 L83 202 L97 225 L116 194 L108 175',
  elbow: 'M116 194 L108 175 L160 180 V244 H97 V225',
  forearm: 'M108 175 L160 180 L160 119 L108 114',
  hand: 'M108 114 L160 119 V0 H95 V114',
};
const LEG = (front: boolean): Record<string, string> => ({
  [front ? 'hip' : 'buttock']: 'M0 310 Q34 310 68 303 L85 303 V367 Q44 383 0 364',
  thigh: 'M0 364 Q44 383 85 367 V473 Q34 485 0 473',
  [front ? 'knee' : 'knee-back']: 'M0 473 Q34 485 85 473 V521 Q34 533 0 521',
  [front ? 'shin' : 'calf']: 'M0 521 Q34 533 85 521 V640 H0',
  ankle: 'M0 640 H65 V678 H0',
  foot: 'M0 678 H70 V725 H0',
});

function shapesOf(view: BodyView): SpotShape[] {
  const front = view === 'front';
  const out: SpotShape[] = [];
  const centre = (part: string, d: string): void => {
    out.push({ id: `${view}.${part}`, view, d, flip: 1 });
  };
  const paired = (part: string, d: string, raised?: string): void => {
    for (const flip of [1, -1] as const) {
      // Facing the front figure, the positive-x side is the person's left; seen from behind it is their right.
      const side = (flip === 1) === front ? 'left' : 'right';
      out.push({ id: `${view}.${side}-${part}`, view, d: side === 'right' && raised ? raised : d, flip });
    }
  };
  for (const [part, d] of Object.entries(front ? HEAD_FRONT : HEAD_BACK)) centre(part, d);
  centre('neck', NECK);
  if (front) {
    centre('chest', CHEST);
    centre('belly-center', BELLY_CENTER);
    paired('belly', BELLY_SIDE);
  } else {
    centre('upper-back', CHEST);
    centre('lower-back', LOWER_BACK);
  }
  for (const [part, d] of Object.entries(ARM)) paired(part, d, front ? undefined : RAISED_ARM[part]);
  for (const [part, d] of Object.entries(LEG(front))) paired(part, d);
  return out;
}

/** Each view's places in drawing order: a later one lies on top and takes the pointer. */
export const SPOT_SHAPES: Readonly<Record<BodyView, readonly SpotShape[]>> = {
  front: shapesOf('front'),
  back: shapesOf('back'),
};

/** Every shape by spot id. */
export const SHAPE_BY_ID: ReadonlyMap<string, SpotShape> = new Map(
  [...SPOT_SHAPES.front, ...SPOT_SHAPES.back].map((s) => [s.id, s]),
);
