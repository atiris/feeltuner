import { currentDistrict } from './districts';
import type { Entry } from './entry';
import { VARIANTS, model as defaultModel, type Model, type Scenario, type Variant } from './model';
import { REASON_CODES, type ReasonCode } from './support';

/** The answer to "did it help?" of one offered scenario. */
export type Helped = 'yes' | 'partly' | 'no';
export const HELPED: readonly Helped[] = ['yes', 'partly', 'no'];

/**
 * One scenario offered on the what-now sheet. Local only, per profile, in the backup,
 * never shared and never sent to a model as it is: the model gets per scenario counts.
 */
export interface RecoEvent {
  id: string;
  profileId: string;
  time: number;
  scenarioId: string;
  variant: Variant;
  engine: 'rules' | 'model';
  reasons: ReasonCode[];
  /** The card was opened. */
  taken: boolean;
  helped?: Helped;
  /** An article offer (`scenarioId` is `article:<code>`) was waved away. */
  dismissed?: true;
  /** The soft question on a later what-now was shown; it is asked once. */
  askedAgain?: true;
  /** The person's district when it was offered. */
  districtBefore: string | null;
  /** The district `OUTCOME_DAYS` later, filled automatically from the district series. */
  districtAfter?: string | null;
}

const DAY_MS = 86_400_000;
/** The district this many days after an offer is its automatic outcome. */
export const OUTCOME_DAYS = 3;
/** An unanswered taken scenario is asked about once more on a what-now within this window. */
export const ASK_AGAIN_MS = 48 * 3_600_000;
/** The most events kept per profile; the oldest go first. */
export const RECO_KEEP = 500;

/** Districts from the hardest to the lightest. */
export const DISTRICT_RANK: readonly string[] = ['storm', 'lowlands', 'mirror', 'crossroads', 'bright', 'harbor'];

/** Whether district `a` is lighter than `b`; false when either is unknown. */
export const lighterThan = (a: string | null | undefined, b: string | null | undefined): boolean =>
  !!a && !!b && DISTRICT_RANK.includes(a) && DISTRICT_RANK.includes(b) && DISTRICT_RANK.indexOf(a) > DISTRICT_RANK.indexOf(b);

/**
 * The one table of the rule engine's weighting by the log. Each event adds its points,
 * fading linearly to nothing over `decayDays`; the sum per scenario (or per variant) is
 * capped to plus or minus `cap`.
 */
export const RECO_WEIGHTS = {
  yes: 2,
  partly: 1,
  no: -2,
  /** Every third offer in a row that was not opened. */
  ignored3: -1,
  /** A taken scenario followed by a lighter district `OUTCOME_DAYS` later. */
  betterAfter: 1,
  cap: 4,
  decayDays: 60,
} as const;

const fade = (time: number, now: number): number => Math.max(0, 1 - Math.max(0, now - time) / (RECO_WEIGHTS.decayDays * DAY_MS));

/** The capped, decayed weight of a set of events (one scenario, or one of its variants). */
function weightOf(events: readonly RecoEvent[], now: number): number {
  let sum = 0;
  let ignored = 0;
  for (const e of [...events].sort((a, b) => a.time - b.time)) {
    if (e.time > now) continue;
    let points = e.helped ? RECO_WEIGHTS[e.helped] : 0;
    if (e.taken && lighterThan(e.districtAfter, e.districtBefore)) points += RECO_WEIGHTS.betterAfter;
    ignored = e.taken ? 0 : ignored + 1;
    if (ignored === 3) {
      points += RECO_WEIGHTS.ignored3;
      ignored = 0;
    }
    sum += points * fade(e.time, now);
  }
  return Math.max(-RECO_WEIGHTS.cap, Math.min(RECO_WEIGHTS.cap, sum));
}

/** What the log adds to a scenario's rule score; 0 without events. */
export const scenarioWeight = (events: readonly RecoEvent[], scenarioId: string, now: number): number =>
  weightOf(events.filter((e) => e.scenarioId === scenarioId), now);

/** The variant the rules list first: the best weighted one, ties kept in the listed order. */
export function pickVariant(s: Scenario, events: readonly RecoEvent[], now: number): Variant {
  const mine = events.filter((e) => e.scenarioId === s.id);
  if (!mine.length) return s.variants[0]!;
  const scored = s.variants.map((v, i) => ({ v, i, w: weightOf(mine.filter((e) => e.variant === v), now) }));
  return scored.sort((a, b) => b.w - a.w || a.i - b.i)[0]!.v;
}

/** Per scenario how often it was offered and how often it helped (yes or partly); all a model ever learns of the log. */
export function helpedCounts(events: readonly RecoEvent[]): Map<string, { offered: number; helped: number }> {
  const counts = new Map<string, { offered: number; helped: number }>();
  for (const e of events) {
    if (isArticleOffer(e)) continue;
    const c = counts.get(e.scenarioId) ?? { offered: 0, helped: 0 };
    c.offered++;
    if (e.helped === 'yes' || e.helped === 'partly') c.helped++;
    counts.set(e.scenarioId, c);
  }
  return counts;
}

/** The prefix of an article offer in the log: offered, opened (`taken`) or `dismissed`. */
export const ARTICLE_PREFIX = 'article:';
export const isArticleOffer = (e: RecoEvent): boolean => e.scenarioId.startsWith(ARTICLE_PREFIX);

/** A scenario needs this many offers behind it on the "What helped you" list. */
export const WHAT_HELPED_MIN = 3;

/** "What helped you": scenarios offered at least 3 times that helped at least once, best share first. */
export function whatHelped(events: readonly RecoEvent[]): { scenarioId: string; helped: number; offered: number }[] {
  return [...helpedCounts(events)]
    .map(([scenarioId, c]) => ({ scenarioId, ...c }))
    .filter((x) => x.offered >= WHAT_HELPED_MIN && x.helped > 0)
    .sort((a, b) => b.helped / b.offered - a.helped / a.offered || b.helped - a.helped || a.scenarioId.localeCompare(b.scenarioId));
}

/** Events whose outcome is due: the district `OUTCOME_DAYS` after the offer, read from the entries. Only the changed ones. */
export function fillOutcomes(events: readonly RecoEvent[], entries: readonly Entry[], now: number, m: Model = defaultModel): RecoEvent[] {
  return events
    .filter((e) => e.districtAfter === undefined && e.time + OUTCOME_DAYS * DAY_MS <= now)
    .map((e) => ({ ...e, districtAfter: currentDistrict(entries, e.time + OUTCOME_DAYS * DAY_MS, m) }));
}

/** The newest taken, unanswered event of the last 48 hours not yet asked about again. */
export const askAgain = (events: readonly RecoEvent[], now: number): RecoEvent | undefined =>
  events
    .filter((e) => e.taken && !e.helped && !e.askedAgain && e.time <= now && now - e.time <= ASK_AGAIN_MS)
    .sort((a, b) => b.time - a.time)[0];

const isText = (v: unknown): v is string => typeof v === 'string';
const district = (v: unknown): v is string | null => v === null || (isText(v) && DISTRICT_RANK.includes(v));

/** A stored or imported event in the expected shape; null otherwise. */
export function parseRecoEvent(raw: unknown): RecoEvent | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!isText(r.id) || !isText(r.profileId) || !isText(r.scenarioId) || typeof r.time !== 'number' || !Number.isFinite(r.time)) return null;
  if (!VARIANTS.includes(r.variant as Variant) || (r.engine !== 'rules' && r.engine !== 'model')) return null;
  if (typeof r.taken !== 'boolean' || !district(r.districtBefore)) return null;
  const reasons = Array.isArray(r.reasons) ? r.reasons.filter((c): c is ReasonCode => REASON_CODES.includes(c as ReasonCode)) : [];
  return {
    id: r.id,
    profileId: r.profileId,
    time: r.time,
    scenarioId: r.scenarioId,
    variant: r.variant as Variant,
    engine: r.engine,
    reasons,
    taken: r.taken,
    ...(HELPED.includes(r.helped as Helped) ? { helped: r.helped as Helped } : {}),
    ...(r.dismissed === true ? { dismissed: true as const } : {}),
    ...(r.askedAgain === true ? { askedAgain: true as const } : {}),
    districtBefore: r.districtBefore,
    ...(district(r.districtAfter) ? { districtAfter: r.districtAfter } : {}),
  };
}
