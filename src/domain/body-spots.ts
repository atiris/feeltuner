import type { BodyRegion } from './body';

export const BODY_VIEWS = ['front', 'back'] as const;
export type BodyView = (typeof BODY_VIEWS)[number];

/** One fine place of the body figure: its id part and the coarse region stats and scenarios use. */
export interface SpotPart {
  part: string;
  region: Exclude<BodyRegion, 'whole' | 'heart'>;
  /** Drawn on both sides of the figure as `left-<part>` and `right-<part>`. */
  paired?: boolean;
}

/** The fine places per view; a spot id is `<view>.<part>` or `<view>.<left|right>-<part>`. */
export const SPOT_PARTS: Readonly<Record<BodyView, readonly SpotPart[]>> = {
  front: [
    { part: 'forehead', region: 'head' },
    { part: 'face', region: 'face' },
    { part: 'neck', region: 'throat' },
    { part: 'chest', region: 'chest' },
    { part: 'belly-center', region: 'stomach' },
    { part: 'belly', region: 'belly', paired: true },
    { part: 'shoulder', region: 'shoulders', paired: true },
    { part: 'upper-arm', region: 'arms', paired: true },
    { part: 'elbow', region: 'arms', paired: true },
    { part: 'forearm', region: 'arms', paired: true },
    { part: 'hand', region: 'hands', paired: true },
    { part: 'hip', region: 'legs', paired: true },
    { part: 'thigh', region: 'legs', paired: true },
    { part: 'knee', region: 'legs', paired: true },
    { part: 'shin', region: 'legs', paired: true },
    { part: 'ankle', region: 'legs', paired: true },
    { part: 'foot', region: 'legs', paired: true },
  ],
  back: [
    { part: 'crown', region: 'head' },
    { part: 'occiput', region: 'head' },
    { part: 'neck', region: 'shoulders' },
    { part: 'upper-back', region: 'back' },
    { part: 'lower-back', region: 'back' },
    { part: 'shoulder', region: 'shoulders', paired: true },
    { part: 'upper-arm', region: 'arms', paired: true },
    { part: 'elbow', region: 'arms', paired: true },
    { part: 'forearm', region: 'arms', paired: true },
    { part: 'hand', region: 'hands', paired: true },
    { part: 'buttock', region: 'legs', paired: true },
    { part: 'thigh', region: 'legs', paired: true },
    { part: 'knee-back', region: 'legs', paired: true },
    { part: 'calf', region: 'legs', paired: true },
    { part: 'ankle', region: 'legs', paired: true },
    { part: 'foot', region: 'legs', paired: true },
  ],
};

/** Every spot id with its region, front first. */
export const SPOTS: ReadonlyMap<string, BodyRegion> = new Map(
  BODY_VIEWS.flatMap((view) =>
    SPOT_PARTS[view].flatMap(({ part, region, paired }) =>
      paired ? (['left', 'right'] as const).map((s) => [`${view}.${s}-${part}`, region] as const) : [[`${view}.${part}`, region] as const],
    ),
  ),
);

/** A mark's spots joined: a tap on the border of two places takes both. */
export const SPOT_JOIN = '+';

/** The spot ids of a mark's `spot` value, only the known ones, at most two. */
export const spotsOf = (spot: string | undefined): string[] =>
  (spot ?? '')
    .split(SPOT_JOIN)
    .filter((s) => SPOTS.has(s))
    .slice(0, 2);

export const isSpot = (v: unknown): v is string => typeof v === 'string' && spotsOf(v).length > 0 && spotsOf(v).join(SPOT_JOIN) === v;

/** The coarse region of a `spot` value: that of its first spot. */
export const spotRegion = (spot: string): BodyRegion | undefined => SPOTS.get(spotsOf(spot)[0] ?? '');

/** The spots a mark without a spot lights: all of its region's, the heart's lying on the chest; none for the whole body. */
export const regionSpots = (region: BodyRegion): string[] =>
  [...SPOTS].filter(([, r]) => r === (region === 'heart' ? 'chest' : region)).map(([id]) => id);

/** The view a spot lies on. */
export const spotView = (id: string): BodyView => (id.startsWith('back.') ? 'back' : 'front');
