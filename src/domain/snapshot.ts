import { cleanAreas, type AreaId } from './area';
import { currentDistrict } from './districts';
import { clampIntensity, cutText, hasFeelings, type Entry, type Feeling } from './entry';
import { model as defaultModel, type Model } from './model';
import { cleanLimits, type QuestionLimits } from './questions';
import { cleanNeeds, type Need, type NeedsStatus } from './share';

const DAY_MS = 86_400_000;
/** Shared entries older than this stay out of a snapshot. */
export const SNAPSHOT_DAYS = 7;
/** The district looks a little further back, as the city does with its decay. */
const DISTRICT_DAYS = 14;
export const SNAPSHOT_ENTRIES = 12;
/** A snapshot from further in the future than this is refused. */
const CLOCK_SKEW_MS = 10 * 60_000;

/** One entry as a partner sees it: feelings, and at level full the note and a talk request. */
export interface SharedEntry {
  time: number;
  feelings: Feeling[];
  note?: string;
  talk?: true;
  needs?: Need[];
  /** Life areas the feeling comes from (ids only, never the free `other` text). */
  areas?: AreaId[];
}

/** What a person sends the people close to them: only what their share levels allow. */
export interface Snapshot {
  /** Epoch milliseconds when it was made. */
  time: number;
  /** The current district from every entry shared at any level. */
  district: string | null;
  /** Entries shared at level feeling or full, newest first. */
  entries: SharedEntry[];
  /** The "what helps me now" status. */
  needs: Need[];
  /** When the status was set; only with `needs`. */
  needsTime?: number;
  /** Talk requests and answers riding along in a state file (wire bodies, read by the talk store). */
  talks?: unknown[];
  /** The sender's partner question limits; sent only to the paired person they marked as their partner. */
  questionLimits?: QuestionLimits;
}

/** A status older than this is no longer "now" and stays out of a snapshot. */
export const STATUS_HOURS = 24;

const isCurrent = (time: number, now: number): boolean => time >= now - STATUS_HOURS * 3_600_000 && time <= now;

function statusFields(status: NeedsStatus | null, now: number): { needs: Need[]; needsTime?: number } {
  const needs = status && isCurrent(status.time, now) ? cleanNeeds(status.needs) : [];
  return needs.length && status ? { needs, needsTime: status.time } : { needs: [] };
}

/** The partner's needs that still count as "now" on this device's clock; a stored snapshot ages. */
export const currentNeeds = (s: Snapshot, now: number): Need[] => (isCurrent(s.needsTime ?? s.time, now) ? s.needs : []);

export function buildSnapshot(
  entries: readonly Entry[],
  status: NeedsStatus | null,
  now: number,
  m: Model = defaultModel,
): Snapshot {
  // Only feelings travel: body and day records never leave the device.
  const shared = entries.filter((e) => e.deletedAt === undefined && e.time <= now && e.shareLevel !== 'private' && hasFeelings(e));
  const recent = shared.filter((e) => e.time >= now - DISTRICT_DAYS * DAY_MS);
  return {
    time: now,
    district: currentDistrict(recent, now, m),
    entries: shared
      .filter((e) => (e.shareLevel === 'feeling' || e.shareLevel === 'full') && e.time >= now - SNAPSHOT_DAYS * DAY_MS)
      .sort((a, b) => b.time - a.time)
      .slice(0, SNAPSHOT_ENTRIES)
      .map((e): SharedEntry => {
        const needs = cleanNeeds(e.needs ?? []);
        const note = e.shareLevel === 'full' ? cutText(e.note.trim()) : '';
        const areas = cleanAreas(e.areas);
        return {
          time: e.time,
          feelings: e.feelings.map((f) => ({ conceptId: f.conceptId, intensity: f.intensity })),
          ...(note ? { note } : {}),
          ...(e.shareLevel === 'full' && e.talk ? { talk: true as const } : {}),
          ...(needs.length ? { needs } : {}),
          ...(areas ? { areas } : {}),
        };
      }),
    ...statusFields(status, now),
  };
}

const isTime = (v: unknown, now: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= now + CLOCK_SKEW_MS;

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** A received snapshot, keeping only known feelings, districts and needs; null when it is not one. */
export function readSnapshot(raw: unknown, now: number, m: Model = defaultModel): Snapshot | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!isTime(r.time, now) || !Array.isArray(r.entries)) return null;
  const concepts = new Set(m.concepts.map((c) => c.id));
  const limits = cleanLimits(r.questionLimits);
  const entries = r.entries.slice(0, SNAPSHOT_ENTRIES).flatMap((x): SharedEntry[] => {
    if (typeof x !== 'object' || x === null) return [];
    const e = x as Record<string, unknown>;
    if (!isTime(e.time, now) || !Array.isArray(e.feelings)) return [];
    const feelings = e.feelings.flatMap((f): Feeling[] => {
      const { conceptId, intensity } = (f ?? {}) as Record<string, unknown>;
      return typeof conceptId === 'string' && concepts.has(conceptId) && typeof intensity === 'number' && Number.isFinite(intensity)
        ? [{ conceptId, intensity: clampIntensity(intensity) }]
        : [];
    });
    if (!feelings.length) return [];
    const note = typeof e.note === 'string' ? cutText(e.note.trim()) : '';
    const needs = cleanNeeds(strings(e.needs));
    const areas = cleanAreas(e.areas);
    return [
      {
        time: e.time,
        feelings,
        ...(note ? { note } : {}),
        ...(e.talk === true ? { talk: true as const } : {}),
        ...(needs.length ? { needs } : {}),
        ...(areas ? { areas } : {}),
      },
    ];
  });
  return {
    time: r.time,
    district: typeof r.district === 'string' && m.districts.some((d) => d.id === r.district) ? r.district : null,
    entries: entries.sort((a, b) => b.time - a.time),
    needs: cleanNeeds(strings(r.needs)),
    ...(Array.isArray(r.talks) && r.talks.length ? { talks: r.talks.slice(0, SNAPSHOT_ENTRIES) } : {}),
    ...(isTime(r.needsTime, now) && cleanNeeds(strings(r.needs)).length ? { needsTime: r.needsTime } : {}),
    ...(limits ? { questionLimits: limits } : {}),
  };
}

/** True when the latest shared entry names areas that surely do not include the partner reading it. */
export const notAboutYou = (s: Snapshot): boolean => {
  const areas = s.entries[0]?.areas;
  return !!areas && !areas.some((a) => a === 'partner' || a === 'unknown' || a === 'other');
};

/** Needs the generic feeling advice can contradict ("be there", "do not say it will be fine"). */
const CLASHING_NEEDS: readonly string[] = ['space', 'reassure'];

/**
 * The advice a partner reads under "what can we do from our position": first what the other
 * person asked for right now (`needs`), then the strongest feeling of the latest shared entry,
 * else the district (`lead`), which is left out when it could contradict a need.
 */
export function closeAdvice(
  s: Snapshot,
  now: number,
): { needs: string[]; lead: { kind: 'concept' | 'district'; id: string } | null } | null {
  const needs = currentNeeds(s, now);
  const top = s.entries[0]?.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a));
  const found = top ? { kind: 'concept' as const, id: top.conceptId } : s.district ? { kind: 'district' as const, id: s.district } : null;
  const lead = needs.some((n) => CLASHING_NEEDS.includes(n)) ? null : found;
  return needs.length || lead ? { needs, lead } : null;
}
