import { marksMatch, type BodyMark } from './body';
import type { Entry, Feeling } from './entry';
import { model as defaultModel, type Goal, type Model, type Scenario, type SupportFor } from './model';
import { needsSafetyCard, usuallyHelps } from './whatnow';

import { cleanAreas, type AreaId } from './area';
import type { Circle } from './people';
import { loadHigh, type LoadSignal } from './parking';
import type { RelationshipNeed } from './share';
import type { Source } from './sources';
import type { EnvChip, ValueId, ValueScore } from './compass';

/** The life areas a circle's tension speaks for. */
const CIRCLE_AREAS: Record<Circle, readonly AreaId[]> = { family: ['family'], around: ['work', 'friends'] };

export type ReasonCode = 'helped' | 'strong' | 'feeling' | 'body' | 'area' | 'partner' | 'family' | 'district' | 'general';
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
  /** Circles whose tension has been rising lately (`risingTension`); never a name. */
  risingTension?: readonly Circle[];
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
  /** Past entries carrying "did it help?" taps. */
  history: readonly Entry[];
  audience: SupportFor;
}

/** What both engines return; the UI renders only localized texts for these ids and codes. */
export interface SupportResult {
  /** At most three, best first. */
  scenarioIds: string[];
  /** One per scenario id, in the same order: why it was picked. */
  reasonCodes: ReasonCode[];
  urgency: Urgency;
}

export const MAX_SCENARIOS = 3;
/** Fewer anchor or win days than this in 14 days nudge the scenarios that build anchors. */
const ANCHOR_DAYS_ENOUGH = 2;
const ANCHOR_SCENARIOS: readonly string[] = ['savor_it', 'gratitude_three', 'save_what_worked'];
/** The scenarios a high mental load points to. */
const LOAD_SCENARIOS: readonly string[] = ['box_breathing', 'grounding_five_senses', 'worry_time'];
const STRONG = 4;
/** The scenario a `+` source points to; a tag without one only shapes the pattern texts. */
export const SOURCE_SCENARIOS: Readonly<Record<string, string>> = {
  nature: 'walk_outside',
  movement: 'shake_it_out',
  music: 'self_care_pause',
  people_close: 'reach_out',
};
/** Districts from the hardest to the lightest; a tag that went with a lighter one than today's helped before. */
const DISTRICT_RANK = ['storm', 'lowlands', 'mirror', 'crossroads', 'bright', 'harbor'];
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

/** The reasons the person's own data backs for a scenario, each with its score weight; empty when no trigger fits. */
export function reasonHits(s: Scenario, input: SupportInput, m: Model = defaultModel): [number, ReasonCode][] {
  const concepts = input.feelings.map((f) => f.conceptId);
  const families = concepts.flatMap((id) => m.concepts.find((c) => c.id === id)?.family ?? []);
  const helpedGoals = new Set(concepts.flatMap((id) => usuallyHelps(input.history, id, m)));
  const t = s.triggers;

  const hits: [number, ReasonCode][] = [];
  if (t.concepts?.some((id) => concepts.includes(id))) hits.push([3, 'feeling']);
  if (t.families?.some((id) => families.includes(id))) hits.push([2, 'family']);
  if (t.bodyStates?.some((id) => input.bodyStates.includes(id))) hits.push([1.5, 'body']);
  if (t.body?.some((b) => marksMatch(input.body, b))) hits.push([3.5, 'body']);
  if (t.areas?.some((id) => input.areas.includes(id))) hits.push([3, 'area']);
  const tense: readonly string[] = (input.risingTension ?? []).flatMap((c) => CIRCLE_AREAS[c]);
  if (t.areas?.some((id) => tense.includes(id))) hits.push([2, 'area']);
  if (t.areas?.includes('partner') && input.partnerNeeds?.length) hits.push([2.5, 'partner']);
  if (t.areasOften && areaCountThisWeek(input, t.areasOften.areas) >= t.areasOften.min) hits.push([2.5, 'area']);
  if (input.districtId && t.districts?.includes(input.districtId)) hits.push([1.5, 'district']);

  const plus = input.sources?.plus.find((p) => SOURCE_SCENARIOS[p.tag] === s.id);
  const recentPlus = input.sources?.recent.some((r) => r.sign === '+' && SOURCE_SCENARIOS[r.tag] === s.id);
  if (plus || recentPlus) {
    const better = !!plus && !!input.districtId && DISTRICT_RANK.indexOf(plus.district) > DISTRICT_RANK.indexOf(input.districtId);
    hits.push(better ? [2, 'helped'] : [1.5, 'general']);
  }

  if (input.load && LOAD_SCENARIOS.includes(s.id) && loadHigh(input.load, input.now ?? Date.now())) hits.push([2, 'body']);

  if (s.id === 'walk_outside' && input.env && !input.env.some((c) => c === 'outside' || c === 'nature')) hits.push([1.5, 'general']);

  const hasTriggers = Object.keys(t).some((k) => k !== 'intensity');
  if (hasTriggers && !hits.length) return [];
  if (!hasTriggers && !t.intensity) hits.push([0.1, 'general']);
  if (!hasTriggers && t.intensity) hits.push([1, 'feeling']);

  if (input.anchorDays !== undefined && input.anchorDays < ANCHOR_DAYS_ENOUGH && ANCHOR_SCENARIOS.includes(s.id)) hits.push([1, 'general']);
  if (strongestOf(input) >= STRONG && s.goal === 'body') hits.push([1.5, 'strong']);
  if ((SUPPORT_HELP_GOALS as readonly string[]).includes(s.goal) && helpedGoals.has(s.goal as Goal)) hits.push([2, 'helped']);
  return hits;
}

function score(s: Scenario, input: SupportInput, m: Model): Scored | null {
  const hits = reasonHits(s, input, m);
  if (!hits.length) return null;
  const total = hits.reduce((sum, [w]) => sum + w, 0);
  const order: ReasonCode[] = ['helped', 'strong', 'feeling', 'body', 'partner', 'area', 'family', 'district', 'general'];
  const reason = order.find((r) => hits.some(([, code]) => code === r)) ?? 'general';
  return { scenario: s, score: total, reason };
}

const SUPPORT_HELP_GOALS = ['body', 'understand', 'express', 'redirect', 'anchor'];

/** The rule engine: scores the scenarios against the current state and history. */
export function suggestScenarios(input: SupportInput, m: Model = defaultModel): SupportResult {
  const picked = eligibleScenarios(input, m)
    .flatMap((s) => score(s, input, m) ?? [])
    .sort((a, b) => b.score - a.score || a.scenario.id.localeCompare(b.scenario.id))
    .slice(0, MAX_SCENARIOS);

  return {
    scenarioIds: picked.map((p) => p.scenario.id),
    reasonCodes: picked.map((p) => p.reason),
    urgency: urgencyOf(input),
  };
}
