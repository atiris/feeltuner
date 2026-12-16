import { cutText, type Entry } from './entry';

/** The two circles of people a record can be about. */
export const CIRCLES = ['family', 'around'] as const;
export type Circle = (typeof CIRCLES)[number];
export const isCircle = (v: unknown): v is Circle => (CIRCLES as readonly unknown[]).includes(v);

export const FAMILY_ROLES = ['mother', 'father', 'sibling', 'child', 'grandparent', 'partnerFamily', 'other'] as const;
export const AROUND_ROLES = ['boss', 'colleague', 'friend', 'neighbour', 'teacher', 'classmate', 'group', 'other'] as const;
export type PersonRole = (typeof FAMILY_ROLES)[number] | (typeof AROUND_ROLES)[number];

export const rolesOf = (circle: Circle): readonly PersonRole[] => (circle === 'family' ? FAMILY_ROLES : AROUND_ROLES);

export const PERSON_NAME_MAX = 40;

/** A person or group the profile defined once; local to the profile, never shared, never sent to a model. */
export interface Person {
  id: string;
  profileId: string;
  name: string;
  circle: Circle;
  role: PersonRole;
}

/** The atmosphere scales of a family or around record, each 1-5 and optional. */
export const ATMOSPHERE = ['warmth', 'tension', 'heard', 'fairness'] as const;
export type AtmosphereId = (typeof ATMOSPHERE)[number];
export type Atmosphere = Partial<Record<AtmosphereId, number>>;
export const ATMOSPHERE_MAX = 5;

/** Only the valid scales, in canonical order. */
export function cleanAtmosphere(raw: unknown): Atmosphere {
  if (typeof raw !== 'object' || raw === null) return {};
  const src = raw as Record<string, unknown>;
  const out: Atmosphere = {};
  for (const id of ATMOSPHERE) {
    const v = src[id];
    if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= ATMOSPHERE_MAX) out[id] = v;
  }
  return out;
}

/** A trimmed, cut name; empty when there is nothing left. */
export const cleanPersonName = (raw: unknown): string => (typeof raw === 'string' ? cutText(raw.trim(), PERSON_NAME_MAX) : '');

/** A person with a fresh id, or null for an empty name; an unknown role falls back to `other`. */
export function newPerson(profileId: string, name: string, circle: Circle, role: string, id: string = crypto.randomUUID()): Person | null {
  const clean = cleanPersonName(name);
  if (!clean) return null;
  return { id, profileId, name: clean, circle, role: rolesOf(circle).find((r) => r === role) ?? 'other' };
}

/** A stored person in the shape the app expects, or null. */
export function cleanPerson(raw: unknown): Person | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.profileId !== 'string' || !isCircle(r.circle)) return null;
  return newPerson(r.profileId, cleanPersonName(r.name), r.circle, String(r.role), r.id);
}

/** The questions of a family or around record, one at a time. */
export const CIRCLE_STEPS = ['who', 'atmosphere', 'needs', 'feelings'] as const;
export type CircleStep = (typeof CIRCLE_STEPS)[number];

/** What a family or around record is being written with. */
export interface CircleLog {
  /** The person or group; null is the whole circle. */
  personId: string | null;
  atmosphere: Atmosphere;
  needs: string[];
}

export const emptyCircleLog = (): CircleLog => ({ personId: null, atmosphere: {}, needs: [] });

/** A circle record is worth saving once it holds a scale, a need or a feeling. */
export const circleLogged = (log: CircleLog, feelings: number): boolean =>
  feelings > 0 || log.needs.length > 0 || Object.keys(cleanAtmosphere(log.atmosphere)).length > 0;

const DAY_MS = 86_400_000;
export const AVERAGE_DAYS = 30;
export const TREND_DAYS = 14;
/** A person's average needs this many entries. */
export const MIN_ENTRIES = 3;

const WHOLE = '';

/** Live records of the circle in the last 30 days, per person (`''` for the whole circle), oldest first. */
function byPerson(records: readonly Entry[], circle: Circle, now: number): Map<string, Entry[]> {
  const since = now - AVERAGE_DAYS * DAY_MS;
  const out = new Map<string, Entry[]>();
  for (const e of [...records].sort((a, b) => a.time - b.time)) {
    if (e.kind !== circle || e.deletedAt !== undefined || e.time < since || e.time > now) continue;
    const key = e.personId ?? WHOLE;
    out.set(key, [...(out.get(key) ?? []), e]);
  }
  return out;
}

const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

export interface PersonAverage {
  /** The person; null for entries about the whole circle. */
  personId: string | null;
  circle: Circle;
  entries: number;
  warmth?: number;
  tension?: number;
}

/** Per person (and per whole circle) the average warmth and tension of the last 30 days, with 3+ entries. */
export function personAverages(records: readonly Entry[], now: number): PersonAverage[] {
  return CIRCLES.flatMap((circle) =>
    [...byPerson(records, circle, now)].flatMap(([key, list]): PersonAverage[] => {
      const warmth = list.flatMap((e) => e.atmosphere?.warmth ?? []);
      const tension = list.flatMap((e) => e.atmosphere?.tension ?? []);
      if (list.length < MIN_ENTRIES || (!warmth.length && !tension.length)) return [];
      return [
        {
          personId: key === WHOLE ? null : key,
          circle,
          entries: list.length,
          ...(warmth.length ? { warmth: mean(warmth) } : {}),
          ...(tension.length ? { tension: mean(tension) } : {}),
        },
      ];
    }),
  );
}

/**
 * The circles whose tension is rising: the last 3 entries of one person or group, all within
 * 14 days, are each above that person's 30-day mean. Only ids leave this function.
 */
export function risingTension(records: readonly Entry[], now: number): Circle[] {
  const since = now - TREND_DAYS * DAY_MS;
  return CIRCLES.filter((circle) =>
    [...byPerson(records, circle, now).values()].some((list) => {
      const rated = list.filter((e) => e.atmosphere?.tension !== undefined);
      const last = rated.slice(-3);
      if (last.length < 3 || last[0]!.time < since) return false;
      const avg = mean(rated.map((e) => e.atmosphere!.tension!));
      return last.every((e) => e.atmosphere!.tension! > avg);
    }),
  );
}
