import { cutText, type Entry } from './entry';

/** The built-in groups of people, in the order they are offered; a profile may add its own (`OwnGroup`). */
export const GROUPS = ['family', 'work', 'school', 'friends', 'neighbours'] as const;
export type BuiltinGroup = (typeof GROUPS)[number];
export const isBuiltinGroup = (v: unknown): v is BuiltinGroup => (GROUPS as readonly unknown[]).includes(v);

/** The built-in groups the simple vocabulary offers. */
export const KID_GROUPS: readonly BuiltinGroup[] = ['family', 'school', 'friends'];

export const PERSON_NAME_MAX = 40;

/** A group the profile added; people and records name it by id (a built-in group's id is its own name). */
export interface OwnGroup {
  id: string;
  profileId: string;
  name: string;
}

/** A person the profile defined once, under any number of groups (none: ungrouped); local to the profile, never shared, never sent to a model. */
export interface Person {
  id: string;
  profileId: string;
  name: string;
  /** Built-in group ids and `OwnGroup` ids, each once. */
  groups: string[];
}

/** The atmosphere scales of a people record, each 1-5 and optional. */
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

/** A trimmed, cut name of a person or group; empty when there is nothing left. */
export const cleanName = (raw: unknown): string => (typeof raw === 'string' ? cutText(raw.trim(), PERSON_NAME_MAX) : '');

/** A person with a fresh id, or null for an empty name; the groups are kept once each. */
export function newPerson(profileId: string, name: string, groups: readonly string[], id: string = crypto.randomUUID()): Person | null {
  const clean = cleanName(name);
  return clean ? { id, profileId, name: clean, groups: [...new Set(groups.filter(Boolean))] } : null;
}

/** A stored person in the shape the app expects, or null. */
export function cleanPerson(raw: unknown): Person | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.profileId !== 'string' || !Array.isArray(r.groups)) return null;
  return newPerson(r.profileId, cleanName(r.name), r.groups.filter((g): g is string => typeof g === 'string'), r.id);
}

/** An own group with a fresh id, or null for an empty name. */
export function newGroup(profileId: string, name: string, id: string = crypto.randomUUID()): OwnGroup | null {
  const clean = cleanName(name);
  return clean ? { id, profileId, name: clean } : null;
}

/** A stored own group in the shape the app expects, or null. */
export function cleanGroup(raw: unknown): OwnGroup | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.profileId !== 'string') return null;
  return newGroup(r.profileId, cleanName(r.name), r.id);
}

/** The questions of a people record, one at a time. */
export const PEOPLE_STEPS = ['who', 'atmosphere', 'needs', 'feelings'] as const;
export type PeopleStep = (typeof PEOPLE_STEPS)[number];

/** What a people record is being written with. */
export interface PeopleLog {
  /** The group; null until chosen. */
  groupId: string | null;
  /** One person of the group; null is the whole group. */
  personId: string | null;
  atmosphere: Atmosphere;
  needs: string[];
}

export const emptyPeopleLog = (): PeopleLog => ({ groupId: null, personId: null, atmosphere: {}, needs: [] });

/** A people record is worth saving once it names a group and holds a scale, a need or a feeling. */
export const peopleLogged = (log: PeopleLog, feelings: number): boolean =>
  log.groupId !== null && (feelings > 0 || log.needs.length > 0 || Object.keys(cleanAtmosphere(log.atmosphere)).length > 0);

const DAY_MS = 86_400_000;
export const AVERAGE_DAYS = 30;
export const TREND_DAYS = 14;
/** A person's average needs this many entries. */
export const MIN_ENTRIES = 3;

interface Bucket {
  groupId: string;
  /** The person; null for entries about the whole group. */
  personId: string | null;
  /** Oldest first. */
  list: Entry[];
}

/** Live people records of the last 30 days, per group and person (or whole group). */
function buckets(records: readonly Entry[], now: number): Bucket[] {
  const since = now - AVERAGE_DAYS * DAY_MS;
  const out = new Map<string, Bucket>();
  for (const e of [...records].sort((a, b) => a.time - b.time)) {
    if (e.kind !== 'people' || !e.groupId || e.deletedAt !== undefined || e.time < since || e.time > now) continue;
    const key = `${e.groupId}\n${e.personId ?? ''}`;
    const bucket = out.get(key) ?? { groupId: e.groupId, personId: e.personId ?? null, list: [] };
    bucket.list.push(e);
    out.set(key, bucket);
  }
  return [...out.values()];
}

const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

export interface PersonAverage {
  groupId: string;
  /** The person; null for entries about the whole group. */
  personId: string | null;
  entries: number;
  warmth?: number;
  tension?: number;
}

/** Per person (and per whole group) the average warmth and tension of the last 30 days, with 3+ entries. */
export function personAverages(records: readonly Entry[], now: number): PersonAverage[] {
  return buckets(records, now).flatMap(({ groupId, personId, list }): PersonAverage[] => {
    const warmth = list.flatMap((e) => e.atmosphere?.warmth ?? []);
    const tension = list.flatMap((e) => e.atmosphere?.tension ?? []);
    if (list.length < MIN_ENTRIES || (!warmth.length && !tension.length)) return [];
    return [
      {
        groupId,
        personId,
        entries: list.length,
        ...(warmth.length ? { warmth: mean(warmth) } : {}),
        ...(tension.length ? { tension: mean(tension) } : {}),
      },
    ];
  });
}

/**
 * The built-in groups whose tension is rising: the last 3 entries of one person or group,
 * all within 14 days, are each above that person's 30-day mean. Only built-in ids leave
 * this function, never a name or an own group.
 */
export function risingTension(records: readonly Entry[], now: number): BuiltinGroup[] {
  const since = now - TREND_DAYS * DAY_MS;
  const rising = (list: readonly Entry[]): boolean => {
    const rated = list.filter((e) => e.atmosphere?.tension !== undefined);
    const last = rated.slice(-3);
    if (last.length < 3 || last[0]!.time < since) return false;
    const avg = mean(rated.map((e) => e.atmosphere!.tension!));
    return last.every((e) => e.atmosphere!.tension! > avg);
  };
  const all = buckets(records, now);
  return GROUPS.filter((g) => all.some((b) => b.groupId === g && rising(b.list)));
}
