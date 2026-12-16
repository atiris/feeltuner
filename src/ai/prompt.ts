import en from '../content/locales/en.json';
import { cleanAreas, type AreaId } from '../domain/area';
import { currentDistrict, districtHistory } from '../domain/districts';
import { model as defaultModel, scenarioTitleKey, type Model, type Scenario } from '../domain/model';
import { PHRASE_MAX, phraseKey, type PhraseRef } from '../domain/phrase-match';
import type { ReasonCode, SupportInput } from '../domain/support';
import { usuallyHelps } from '../domain/whatnow';

/**
 * The model reasons in English, from ids only: no note, tag or other free text is ever
 * read here. The one exception is the search phrase the person is typing (plan 56); it
 * is passed in, never read from storage, and never kept.
 */
export interface ModelPrompt {
  system: string;
  user: string;
}

export const REASON_CODES: readonly ReasonCode[] = ['helped', 'strong', 'feeling', 'body', 'partner', 'area', 'trend', 'family', 'district', 'general'];

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 14;
const FREQUENT = 3;

const label = (key: string): string => (en as Record<string, string>)[key] ?? key;
const lower = (key: string): string => label(key).toLowerCase();

/** JSON schema of the answer; the browser model is constrained to it, every answer is checked against it. */
export const RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['scenarioIds', 'reasonCodes', 'urgency'],
  properties: {
    scenarioIds: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'string' } },
    reasonCodes: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'string', enum: REASON_CODES } },
    urgency: { type: 'string', enum: ['none', 'gentle', 'safety'] },
  },
} as const;

const SYSTEM = [
  'You pick self-help exercises for a private emotion journal.',
  'Choose up to 3 exercise ids from the given list that fit the person best, best first.',
  'Give one reason code per chosen id, in the same order:',
  'helped = something like it helped before; strong = the feeling is strong, so calm the body first;',
  'feeling = it fits the current feeling; body = it fits the body state or where the feeling sits in the body;',
  'area = it fits the life area the feeling comes from;',
  'trend = it fits a long stay in one mood area or a drift toward a harder one;',
  'family = it fits this kind of feeling;',
  'district = it fits the mood of the last two weeks; general = a gentle option for any moment.',
  'Urgency: none, gentle when a feeling is strong, safety only for danger.',
  'Answer with JSON only, no other text:',
  '{"scenarioIds": ["id"], "reasonCodes": ["feeling"], "urgency": "none"}',
].join('\n');

const AUDIENCE: Record<SupportInput['audience'], string> = {
  self: 'the person themself',
  close: 'someone close to the person',
  child: 'a child the person cares for',
};

/** One line per eligible scenario: its English title, goal and variant ids (plan 67 lets the model pick one). */
const summary = (s: Scenario): string =>
  `- ${s.id}: ${label(scenarioTitleKey(s.id, s.variants[0]!))} (${lower(`whatnow.goal.${s.goal}`)}; variants: ${s.variants.join(', ')})`;

/** The last two weeks from ids and times alone: where the person has lived, moves, frequent feelings. */
function recent(input: SupportInput, now: number, m: Model): string[] {
  const since = now - WINDOW_DAYS * DAY_MS;
  const window = input.history.filter((e) => e.deletedAt === undefined && e.time >= since && e.time <= now);
  if (!window.length) return ['Last 14 days: no entries.'];
  const lines: string[] = [];
  const district = currentDistrict(window, now, m);
  const moves = districtHistory(window, now, m).moves;
  if (district) {
    const trend = moves.length
      ? moves.map((mv) => `moved from ${label(`district.${mv.from}.name`)} to ${label(`district.${mv.to}.name`)}`).join(', then ')
      : 'stayed there';
    lines.push(`Mood area of the last 14 days: ${label(`district.${district}.name`)}; ${trend}.`);
  }
  const counts = new Map<string, number>();
  for (const e of window) for (const f of e.feelings) counts.set(f.conceptId, (counts.get(f.conceptId) ?? 0) + 1);
  const frequent = [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, FREQUENT)
    .map(([id]) => lower(`concept.${id}.label`));
  lines.push(`Frequent feelings in the last 14 days: ${frequent.join(', ')}.`);
  const areaCounts = new Map<AreaId, number>();
  for (const e of window) for (const a of cleanAreas(e.areas) ?? []) areaCounts.set(a, (areaCounts.get(a) ?? 0) + 1);
  const areas = [...areaCounts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, FREQUENT)
    .map(([id]) => lower(`area.${id}`));
  if (areas.length) lines.push(`Frequent life areas in the last 14 days: ${areas.join(', ')}.`);
  if (input.risingTension?.length) lines.push(`Tension rising in: ${input.risingTension.join(', ')}.`);
  if (input.dwell) lines.push(`Dwell ${input.dwell.days} days in ${label(`district.${input.dwell.district}.name`)}.`);
  if (input.driftToward) lines.push(`Drifting toward ${label(`district.${input.driftToward}.name`)}.`);
  return lines;
}

export function buildPrompt(input: SupportInput, eligible: readonly Scenario[], now: number, m: Model = defaultModel): ModelPrompt {
  const feelings = input.feelings.map((f) => `${lower(`concept.${f.conceptId}.label`)} (${f.intensity}/5)`);
  const helped = [...new Set(input.feelings.flatMap((f) => usuallyHelps(input.history, f.conceptId, m)))];
  const lines = [
    `For: ${AUDIENCE[input.audience]}.`,
    feelings.length ? `Feelings now: ${feelings.join(', ')}.` : 'Feelings now: not given.',
    ...(input.bodyStates.length ? [`Body: ${input.bodyStates.map((id) => lower(`body.${id}.label`)).join(', ')}.`] : []),
    ...(input.body.length
      ? [`Felt in the body: ${input.body.map((b) => `${lower(`bodymap.sensation.${b.sensation}`)} in the ${lower(`bodymap.region.${b.region}`)}`).join(', ')}.`]
      : []),
    ...(input.areas.length ? [`Comes from: ${input.areas.map((id) => lower(`area.${id}`)).join(', ')}.`] : []),
    ...(input.districtId ? [`Asking about the mood area: ${label(`district.${input.districtId}.name`)}.`] : []),
    ...recent(input, now, m),
    ...(helped.length ? [`Helped before: ${helped.map((g) => lower(`whatnow.goal.${g}`)).join(', ')}.`] : []),
    'Exercises:',
    ...eligible.map(summary),
  ];
  return { system: SYSTEM, user: lines.join('\n') };
}

const PHRASE_SYSTEM = [
  'You help a person name what they feel or need, in a private emotion journal.',
  'The person describes it in their own words, in English or Slovak.',
  'Choose up to 3 ids from the given list that fit the words best, best first.',
  'A need with the partner fits only when the words are about a partner.',
  'Answer with JSON only, no other text:',
  '{"ids": ["id"]}',
].join('\n');

const KIND_NOTE: Record<PhraseRef['kind'], string> = { concept: 'feeling', need: 'need', relneed: 'need with the partner' };

const refLabel = (r: PhraseRef): string =>
  r.kind === 'concept' ? lower(`concept.${r.id}.label`) : lower(r.kind === 'need' ? `need.${r.id}` : `relneed.${r.id}`);

/** The phrase on one quoted line, so it can neither end the list nor speak as the prompt. */
const quoted = (phrase: string): string => JSON.stringify(phrase.replace(/\s+/g, ' ').trim().slice(0, PHRASE_MAX));

/** Phrase search: the person's words and the candidate ids with their English labels. */
export function buildPhrasePrompt(phrase: string, candidates: readonly PhraseRef[]): ModelPrompt {
  const lines = [
    `Words: ${quoted(phrase)}`,
    'List:',
    ...candidates.map((r) => `- ${phraseKey(r)}: ${refLabel(r)} (${KIND_NOTE[r.kind]})`),
  ];
  return { system: PHRASE_SYSTEM, user: lines.join('\n') };
}
