import { describe, expect, it } from 'vitest';
import { scenarioPaths } from '../content/scenarios';
import { isRegion, isSensation } from './body';
import { ENV_CHIPS, VALUES } from './compass';
import { model, type Scenario, type ScenarioFixture } from './model';
import { GROUPS } from './people';
import { RELATIONSHIP_NEEDS } from './share';
import { isSign, SOURCE_TAGS } from './sources';
import { fixtureInput, suggestScenarios } from './support';
import { isArea } from './area';

const NOW = new Date(2026, 11, 16, 12).getTime();
const KEYS = ['id', 'goal', 'for', 'intent', 'triggers', 'avoid_when', 'steps', 'pacer', 'article', 'variants', 'sources', 'fixtures'];
const INTENT_KEYS = ['tension', 'relNeedMissed', 'sources', 'env', 'calmLow', 'openThoughts', 'valueLow', 'lowDays', 'driftToward', 'longStay'];
const FIXTURE_KEYS = [
  'name',
  'feelings',
  'bodyStates',
  'body',
  'areas',
  'district',
  'audience',
  'areasWeek',
  'tension',
  'partnerNeeds',
  'anchorDays',
  'calm',
  'parked',
  'sources',
  'plus',
  'env',
  'valueLow',
  'dwellDays',
  'driftToward',
];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const digit = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const within = (list: readonly unknown[] | undefined, allowed: readonly unknown[]) => (list ?? []).every((v) => allowed.includes(v));
const isSource = (s: { tag: string; sign: string }) => (SOURCE_TAGS as readonly string[]).includes(s.tag) && isSign(s.sign);

/** Problems of one file's fields the model check does not cover; empty when the file is valid. */
function fileErrors(s: Scenario): string[] {
  const errors: string[] = [];
  const err = (msg: string) => errors.push(msg);
  for (const k of Object.keys(s)) if (!KEYS.includes(k)) err(`unknown key "${k}"`);
  const i = s.intent;
  if (typeof i !== 'object' || i === null) err('intent missing');
  else {
    for (const k of Object.keys(i)) if (!INTENT_KEYS.includes(k)) err(`unknown intent "${k}"`);
    if (!within(i.tension, GROUPS)) err('intent: bad tension group');
    if (!within(i.env, ENV_CHIPS)) err('intent: bad env chip');
    if (!(i.sources ?? []).every(isSource)) err('intent: bad source');
    for (const k of ['relNeedMissed', 'calmLow', 'openThoughts', 'valueLow', 'lowDays'] as const)
      if (i[k] !== undefined && i[k] !== true) err(`intent: ${k} must be true when set`);
    for (const k of ['driftToward', 'longStay'] as const) if (i[k] !== undefined && !i[k].length) err(`intent: ${k} is empty`);
  }
  if (!Array.isArray(s.sources)) err('sources missing');
  for (const src of s.sources ?? []) {
    if (!src.title?.trim() || !/^https:\/\//.test(src.url) || !DAY.test(src.checked)) err(`bad source "${src.title}"`);
  }
  if (!s.fixtures?.must?.length || !s.fixtures.mustNot?.length) err('needs at least one must and one mustNot fixture');
  for (const fx of [...(s.fixtures?.must ?? []), ...(s.fixtures?.mustNot ?? [])]) errors.push(...fixtureErrors(fx).map((e) => `fixture "${fx.name}": ${e}`));
  return errors;
}

function fixtureErrors(fx: ScenarioFixture): string[] {
  const errors: string[] = [];
  const err = (msg: string) => errors.push(msg);
  const concepts = new Set(model.concepts.map((c) => c.id));
  for (const k of Object.keys(fx)) if (!FIXTURE_KEYS.includes(k)) err(`unknown key "${k}"`);
  if (!fx.name?.trim()) err('needs a name');
  for (const [id, n] of Object.entries(fx.feelings ?? {})) if (!concepts.has(id) || !digit(n, 1, 5)) err(`bad feeling "${id}"`);
  if (!within(fx.bodyStates, model.bodyStates.map((b) => b.id))) err('bad body state');
  if (!(fx.body ?? []).every((b) => isRegion(b.region) && b.sensations.length > 0 && b.sensations.every(isSensation))) err('bad body mark');
  if (!(fx.areas ?? []).every(isArea) || !Object.keys(fx.areasWeek ?? {}).every(isArea)) err('bad area');
  if (!Object.values(fx.areasWeek ?? {}).every((n) => digit(n, 1, 7))) err('bad areasWeek count');
  if (fx.district !== undefined && !model.districts.some((d) => d.id === fx.district)) err('bad district');
  if (fx.audience !== undefined && !['self', 'close', 'child'].includes(fx.audience)) err('bad audience');
  if (!within(fx.tension, GROUPS)) err('bad tension group');
  if (!within(fx.partnerNeeds, RELATIONSHIP_NEEDS)) err('bad partner need');
  if (fx.anchorDays !== undefined && !digit(fx.anchorDays, 0, 14)) err('bad anchorDays');
  if (!(fx.calm ?? []).every((n) => digit(n, 0, 9)) || (fx.calm?.length ?? 0) > 7) err('bad calm digits');
  if (fx.parked !== undefined && !digit(fx.parked, 0, 99)) err('bad parked count');
  if (!(fx.sources ?? []).every(isSource)) err('bad source');
  if (!(fx.plus ?? []).every((p) => isSource({ tag: p.tag, sign: '+' }) && model.districts.some((d) => d.id === p.district))) err('bad plus');
  if (!within(fx.env, ENV_CHIPS)) err('bad env chip');
  if (fx.valueLow !== undefined && !(VALUES as readonly string[]).includes(fx.valueLow)) err('bad value');
  if (fx.dwellDays !== undefined && (!digit(fx.dwellDays, 1, 365) || fx.district === undefined)) err('bad dwellDays');
  if (fx.driftToward !== undefined && !model.districts.some((d) => d.id === fx.driftToward)) err('bad driftToward');
  return errors;
}

describe('scenario files', () => {
  it('name each file after the scenario it holds', () => {
    expect(scenarioPaths).toEqual(model.scenarios.map((s) => `./${s.id}.json`));
  });

  it.each(model.scenarios.map((s) => [s.id, s] as const))('%s follows the schema', (_, s) => {
    expect(fileErrors(s)).toEqual([]);
  });
});

describe('scenario fixtures', () => {
  const cases = model.scenarios.flatMap((s) => [
    ...s.fixtures.must.map((fx) => [s.id, 'must', fx.name, s, fx, true] as const),
    ...s.fixtures.mustNot.map((fx) => [s.id, 'mustNot', fx.name, s, fx, false] as const),
  ]);
  it.each(cases)('%s %s "%s"', (id, kind, name, s, fx, expected) => {
    const top = suggestScenarios(fixtureInput(fx, s.for, NOW)).scenarioIds;
    expect(top.includes(id), `${id} ${kind} "${name}": top 3 is [${top.join(', ')}]`).toBe(expected);
  });
});
