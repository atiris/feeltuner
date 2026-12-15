import type { Entry, Feeling } from './entry';
import { model as defaultModel, type Goal, type Model, type Scenario, type SupportFor } from './model';
import { needsSafetyCard, usuallyHelps } from './whatnow';

export type ReasonCode = 'helped' | 'strong' | 'feeling' | 'body' | 'family' | 'district' | 'general';
export type Urgency = 'none' | 'gentle' | 'safety';

export interface SupportInput {
  feelings: readonly Feeling[];
  bodyStates: readonly string[];
  /** The district the person has been living in lately, when known. */
  districtId: string | null;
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
const STRONG = 4;
/** Safety states offer only these goals: the body first, then people. */
const SAFETY_GOALS: readonly string[] = ['body', 'reconnect'];

interface Scored {
  scenario: Scenario;
  score: number;
  reason: ReasonCode;
}

function score(s: Scenario, input: SupportInput, m: Model, strongest: number, helpedGoals: ReadonlySet<Goal>): Scored | null {
  const concepts = input.feelings.map((f) => f.conceptId);
  const families = concepts.flatMap((id) => m.concepts.find((c) => c.id === id)?.family ?? []);
  const { triggers: t, avoid_when: avoid } = s;
  if (avoid?.concepts?.some((id) => concepts.includes(id)) || avoid?.families?.some((id) => families.includes(id))) return null;
  if (t.intensity && (strongest < t.intensity[0] || strongest > t.intensity[1])) return null;

  const hits: [number, ReasonCode][] = [];
  if (t.concepts?.some((id) => concepts.includes(id))) hits.push([3, 'feeling']);
  if (t.families?.some((id) => families.includes(id))) hits.push([2, 'family']);
  if (t.bodyStates?.some((id) => input.bodyStates.includes(id))) hits.push([1.5, 'body']);
  if (input.districtId && t.districts?.includes(input.districtId)) hits.push([1.5, 'district']);

  const hasTriggers = Object.keys(t).some((k) => k !== 'intensity');
  if (hasTriggers && !hits.length) return null;
  if (!hasTriggers && !t.intensity) hits.push([0.1, 'general']);
  if (!hasTriggers && t.intensity) hits.push([1, 'feeling']);

  if (strongest >= STRONG && s.goal === 'body') hits.push([1.5, 'strong']);
  if ((SUPPORT_HELP_GOALS as readonly string[]).includes(s.goal) && helpedGoals.has(s.goal as Goal)) hits.push([2, 'helped']);

  const total = hits.reduce((sum, [w]) => sum + w, 0);
  const order: ReasonCode[] = ['helped', 'strong', 'feeling', 'body', 'family', 'district', 'general'];
  const reason = order.find((r) => hits.some(([, code]) => code === r)) ?? 'general';
  return { scenario: s, score: total, reason };
}

const SUPPORT_HELP_GOALS = ['body', 'understand', 'express', 'redirect', 'anchor'];

/** The rule engine: scores the scenarios against the current state and history. */
export function suggestScenarios(input: SupportInput, m: Model = defaultModel): SupportResult {
  const concepts = input.feelings.map((f) => f.conceptId);
  const strongest = Math.max(0, ...input.feelings.map((f) => f.intensity));
  const safety = needsSafetyCard(concepts);
  const helpedGoals = new Set(concepts.flatMap((id) => usuallyHelps(input.history, id, m)));

  const picked = m.scenarios
    .filter((s) => s.for === input.audience && (!safety || SAFETY_GOALS.includes(s.goal)))
    .flatMap((s) => score(s, input, m, strongest, helpedGoals) ?? [])
    .sort((a, b) => b.score - a.score || a.scenario.id.localeCompare(b.scenario.id))
    .slice(0, MAX_SCENARIOS);

  return {
    scenarioIds: picked.map((p) => p.scenario.id),
    reasonCodes: picked.map((p) => p.reason),
    urgency: safety ? 'safety' : strongest >= STRONG ? 'gentle' : 'none',
  };
}
