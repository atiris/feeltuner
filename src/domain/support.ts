import { cleanMarks, marksMatch, type BodyMark } from './body';
import type { Entry, Feeling } from './entry';
import {
  model as defaultModel,
  type Model,
  type Scenario,
  type ScenarioFixture,
  type ScenarioIntent,
  type SupportFor,
  type Variant,
} from './model';
import { needsSafetyCard } from './whatnow';
import { lighterThan, pickVariant, scenarioWeight, type RecoEvent } from './reco-log';

import { cleanAreas, type AreaId } from './area';
import { dayKeyOf, shiftDay } from './day';
import type { BuiltinGroup } from './people';
import { loadHigh, type LoadSignal } from './parking';
import type { RelationshipNeed } from './share';
import type { Source } from './sources';
import type { EnvChip, ValueId, ValueScore } from './compass';
import { LONG_STAY_DAYS } from './trajectory';
import type { DesiredState, OwnPath } from './desired';

export const REASON_CODES = ['helped', 'strong', 'feeling', 'body', 'partner', 'area', 'trend', 'family', 'district', 'general'] as const;
/** Why a scenario was picked; the order is the precedence when several reasons hold. */
export type ReasonCode = (typeof REASON_CODES)[number];
export type Urgency = 'none' | 'gentle' | 'safety';

export interface SupportInput {
  feelings: readonly Feeling[];
  bodyStates: readonly string[];
  /** Body map marks of the moment. */
  body: readonly BodyMark[];
  /** Life areas of the moment; the free `other` text never gets here. */
  areas: readonly string[];
  /** Clock of the "this week" frequency; defaults to now. */
  now?: number;
  /** The district the person has been living in lately, when known. */
  districtId: string | null;
  /** Groups whose tension has been rising lately (`risingTension`); never a name. */
  risingTension?: readonly BuiltinGroup[];
  /**
   * Relationship needs missed again and again lately (`partnerGaps`), most often first. Rules
   * only: it never reaches the model prompt.
   */
  partnerNeeds?: readonly RelationshipNeed[];
  /** Days with an anchor or a win in the last 14 days (`anchorDaysCount`); a rule signal only, never a text. */
  anchorDays?: number;
  /** Mental load: calm and focus digits of the last 7 days and the count of open parked thoughts, never a text. */
  load?: LoadSignal;
  /**
   * Energy sources: the tags of the last 3 days with their sign, and the profile's top `+`
   * tags with the district they went with (`topPlusSources`). Built-in tag ids only.
   */
  sources?: { recent: readonly Source[]; plus: readonly { tag: string; district: string }[] };
  /** The environment chips of the day records of the last 3 days (`recentEnv`); absent when none was recorded. */
  env?: readonly EnvChip[];
  /** The lowest value of the latest compass record (`compassSignals`): ids and a digit, never the note. */
  lowestValue?: ValueScore;
  /** The value id when that lowest value is 3 or below; plan 65's `values_based_action` triggers on it. */
  valueLow?: ValueId;
  /** The district of the latest days and how many days in a row the person has stayed there (`trajectory`). */
  dwell?: { district: string; days: number };
  /** The worse neighbour this week drifts toward (`trajectory`), when it does. */
  driftToward?: string;
  /** Past entries: the life areas of the week. */
  history: readonly Entry[];
  /** The profile's recommendation log (`reco-log.ts`): weights scenarios and their variants in the rules. */
  reco?: readonly RecoEvent[];
  /**
   * The state the person wants to move toward and what preceded their own past moves into
   * it (`ownPaths`); a scenario among the paths is offered as `helped`. Ids and counts only.
   */
  desired?: { state: DesiredState; paths: readonly OwnPath[] };
  audience: SupportFor;
}

/** What both engines return; the UI renders only localized texts for these ids and codes. */
export interface SupportResult {
  /** At most three, best first. */
  scenarioIds: string[];
  /** One per scenario id, in the same order: why it was picked. */
  reasonCodes: ReasonCode[];
  /**
   * One per scenario id, in the same order: the shade of its advice. The rules pick the
   * best weighted by the log (`pickVariant`), the first listed without one; a model picks
   * one of the listed.
   */
  variants: Variant[];
  urgency: Urgency;
}

export const MAX_SCENARIOS = 3;
/** Fewer anchor or win days than this in 14 days count as low days without anchors. */
const ANCHOR_DAYS_ENOUGH = 2;
const STRONG = 4;

/**
 * What a matched `intent` adds to a scenario's score, and the reason it names. Every
 * intent may offer a scenario on its own except `lowDays`, which only raises one the
 * triggers or another intent already offer.
 */
const INTENT_WEIGHTS = {
  tension: [2, 'area'],
  relNeedMissed: [2.5, 'partner'],
  sources: [1.5, 'general'],
  /** A `+` tag that went with a lighter district than today's. */
  sourcesHelped: [2, 'helped'],
  env: [1.5, 'general'],
  calmLow: [2, 'body'],
  openThoughts: [2, 'body'],
  valueLow: [2, 'general'],
  lowDays: [1, 'general'],
  driftToward: [3, 'trend'],
  longStay: [3, 'trend'],
} as const satisfies Record<keyof ScenarioIntent | 'sourcesHelped', readonly [number, ReasonCode]>;
/** Safety states offer only these goals: the body first, then people. */
const SAFETY_GOALS: readonly string[] = ['body', 'reconnect'];

interface Scored {
  scenario: Scenario;
  score: number;
  reason: ReasonCode;
}

const strongestOf = (input: SupportInput): number => Math.max(0, ...input.feelings.map((f) => f.intensity));

/** Scenarios the person may be offered at all: right audience, body and people only in a safety state, no contraindication. */
export function eligibleScenarios(input: SupportInput, m: Model = defaultModel): Scenario[] {
  const concepts = input.feelings.map((f) => f.conceptId);
  const families = concepts.flatMap((id) => m.concepts.find((c) => c.id === id)?.family ?? []);
  const strongest = strongestOf(input);
  const safety = needsSafetyCard(concepts);
  return m.scenarios.filter((s) => {
    const { triggers: t, avoid_when: avoid } = s;
    if (s.for !== input.audience || (safety && !SAFETY_GOALS.includes(s.goal))) return false;
    if (avoid?.concepts?.some((id) => concepts.includes(id)) || avoid?.families?.some((id) => families.includes(id))) return false;
    return !t.intensity || (strongest >= t.intensity[0] && strongest <= t.intensity[1]);
  });
}

/** Deterministic in both engines: a model never raises or lowers it. */
export function urgencyOf(input: SupportInput): Urgency {
  if (needsSafetyCard(input.feelings.map((f) => f.conceptId))) return 'safety';
  return strongestOf(input) >= STRONG ? 'gentle' : 'none';
}

const WEEK_MS = 7 * 86_400_000;

/** Entries of the last 7 days (the current one included) that name any of the areas. */
function areaCountThisWeek(input: SupportInput, areas: readonly string[]): number {
  const now = input.now ?? Date.now();
  return input.history.filter(
    (e) => e.deletedAt === undefined && e.time > now - WEEK_MS && e.time <= now && cleanAreas(e.areas)?.some((a) => areas.includes(a)),
  ).length;
}

/** The intents (all but `lowDays`) the signals of the moment match, weighted by `INTENT_WEIGHTS`. */
function intentHits(intent: ScenarioIntent, input: SupportInput): [number, ReasonCode][] {
  const hits: [number, ReasonCode][] = [];
  const hit = (key: Exclude<keyof typeof INTENT_WEIGHTS, 'lowDays'>) => hits.push([...INTENT_WEIGHTS[key]]);
  const now = input.now ?? Date.now();
  if (intent.tension?.some((c) => input.risingTension?.includes(c))) hit('tension');
  if (intent.relNeedMissed && input.partnerNeeds?.length) hit('relNeedMissed');
  if (intent.sources?.length && input.sources) {
    const plus = input.sources.plus.find((p) => intent.sources!.some((s) => s.sign === '+' && s.tag === p.tag));
    const recent = input.sources.recent.some((r) => intent.sources!.some((s) => s.sign === r.sign && s.tag === r.tag));
    const lighter = !!plus && lighterThan(plus.district, input.districtId);
    if (lighter) hit('sourcesHelped');
    else if (plus || recent) hit('sources');
  }
  if (intent.env?.length && input.env && !input.env.some((c) => intent.env!.includes(c))) hit('env');
  if (intent.calmLow && input.load && loadHigh({ ...input.load, parked: 0 }, now)) hit('calmLow');
  if (intent.openThoughts && input.load && loadHigh({ calm: [], focus: [], parked: input.load.parked }, now)) hit('openThoughts');
  if (intent.valueLow && input.valueLow) hit('valueLow');
  if (input.driftToward && intent.driftToward?.includes(input.driftToward)) hit('driftToward');
  if (input.dwell && input.dwell.days >= LONG_STAY_DAYS && intent.longStay?.includes(input.dwell.district)) hit('longStay');
  return hits;
}

/** The reasons the person's own data backs for a scenario, each with its score weight; empty when no trigger fits. */
export function reasonHits(s: Scenario, input: SupportInput, m: Model = defaultModel): [number, ReasonCode][] {
  const concepts = input.feelings.map((f) => f.conceptId);
  const families = concepts.flatMap((id) => m.concepts.find((c) => c.id === id)?.family ?? []);
  const t = s.triggers;

  const hits: [number, ReasonCode][] = [];
  if (t.concepts?.some((id) => concepts.includes(id))) hits.push([3, 'feeling']);
  if (t.families?.some((id) => families.includes(id))) hits.push([2, 'family']);
  if (t.bodyStates?.some((id) => input.bodyStates.includes(id))) hits.push([1.5, 'body']);
  if (t.body?.some((b) => marksMatch(input.body, b))) hits.push([3.5, 'body']);
  if (t.areas?.some((id) => input.areas.includes(id))) hits.push([3, 'area']);
  if (t.areasOften && areaCountThisWeek(input, t.areasOften.areas) >= t.areasOften.min) hits.push([2.5, 'area']);
  if (input.districtId && t.districts?.includes(input.districtId)) hits.push([1.5, 'district']);
  hits.push(...intentHits(s.intent, input));
  // A scenario that preceded the person's own moves toward the desired state offers itself.
  if (input.desired?.paths.some((p) => p.kind === 'scenario' && p.id === s.id)) hits.push([OWN_PATH_WEIGHT, 'helped']);

  // An intent that may offer a scenario on its own counts as a trigger: unmatched, it offers nothing.
  const hasTriggers = Object.keys(t).some((k) => k !== 'intensity') || Object.keys(s.intent).some((k) => k !== 'lowDays');
  if (hasTriggers && !hits.length) return [];
  if (!hasTriggers && !t.intensity) hits.push([0.1, 'general']);
  if (!hasTriggers && t.intensity) hits.push([1, 'feeling']);

  if (s.intent.lowDays && input.anchorDays !== undefined && input.anchorDays < ANCHOR_DAYS_ENOUGH) hits.push([...INTENT_WEIGHTS.lowDays]);
  if (strongestOf(input) >= STRONG && s.goal === 'body') hits.push([1.5, 'strong']);
  // The log only weights a scenario the moment already offers; a clear plus is a reason of its own.
  const logged = logWeight(s, input);
  if (logged >= HELPED_REASON_MIN) hits.push([logged, 'helped']);
  return hits;
}

/** What a scenario among the own paths toward the desired state adds; above a single trigger, so it reaches the top three. */
const OWN_PATH_WEIGHT = 4;

/** A log weight from this much up names `helped` as a reason. */
const HELPED_REASON_MIN = 1;

const logWeight = (s: Scenario, input: SupportInput): number =>
  input.reco?.length ? scenarioWeight(input.reco, s.id, input.now ?? Date.now()) : 0;

function score(s: Scenario, input: SupportInput, m: Model): Scored | null {
  const hits = reasonHits(s, input, m);
  if (!hits.length) return null;
  // A clear plus of the log is already among the hits; a smaller or negative weight counts without a reason.
  const logged = logWeight(s, input);
  const total = hits.reduce((sum, [w]) => sum + w, 0) + (logged < HELPED_REASON_MIN ? logged : 0);
  const reason = REASON_CODES.find((r) => hits.some(([, code]) => code === r)) ?? 'general';
  return { scenario: s, score: total, reason };
}

/** The rule engine: scores the scenarios against the current state and history. */
export function suggestScenarios(input: SupportInput, m: Model = defaultModel): SupportResult {
  const picked = eligibleScenarios(input, m)
    .flatMap((s) => score(s, input, m) ?? [])
    .sort((a, b) => b.score - a.score || a.scenario.id.localeCompare(b.scenario.id))
    .slice(0, MAX_SCENARIOS);

  return {
    scenarioIds: picked.map((p) => p.scenario.id),
    reasonCodes: picked.map((p) => p.reason),
    variants: picked.map((p) => pickVariant(p.scenario, input.reco ?? [], input.now ?? Date.now())),
    urgency: urgencyOf(input),
  };
}

/** A fixture's compact history as the input of the moment `now`, for the given audience unless it names one. */
export function fixtureInput(fx: ScenarioFixture, audience: SupportFor, now: number): SupportInput {
  const today = dayKeyOf(now);
  const history = Object.entries(fx.areasWeek ?? {}).flatMap(([area, count]) =>
    Array.from(
      { length: count },
      (_, i): Entry => ({
        id: `${area}${i}`,
        profileId: 'fixture',
        kind: 'mind',
        time: now - i * 86_400_000,
        feelings: [],
        bodyStates: [],
        body: [],
        areas: [area as AreaId],
        tag: '',
        note: '',
        shareLevel: 'private',
      }),
    ),
  );
  const load = fx.calm || fx.parked !== undefined;
  return {
    feelings: Object.entries(fx.feelings ?? {}).map(([conceptId, intensity]) => ({ conceptId, intensity })),
    bodyStates: fx.bodyStates ?? [],
    body: cleanMarks(fx.body ?? []),
    areas: fx.areas ?? [],
    districtId: fx.district ?? null,
    now,
    history,
    audience: fx.audience ?? audience,
    ...(fx.tension ? { risingTension: fx.tension } : {}),
    ...(fx.partnerNeeds ? { partnerNeeds: fx.partnerNeeds } : {}),
    ...(fx.anchorDays !== undefined ? { anchorDays: fx.anchorDays } : {}),
    ...(load ? { load: { calm: (fx.calm ?? []).map((value, i) => ({ day: shiftDay(today, -i), value })), focus: [], parked: fx.parked ?? 0 } } : {}),
    ...(fx.sources || fx.plus ? { sources: { recent: fx.sources ?? [], plus: fx.plus ?? [] } } : {}),
    ...(fx.env ? { env: fx.env } : {}),
    ...(fx.valueLow ? { valueLow: fx.valueLow, lowestValue: { value: fx.valueLow, score: 2 } } : {}),
    ...(fx.district && fx.dwellDays ? { dwell: { district: fx.district, days: fx.dwellDays } } : {}),
    ...(fx.driftToward ? { driftToward: fx.driftToward } : {}),
  };
}
