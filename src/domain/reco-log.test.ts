import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import { model, type Scenario } from './model';
import {
  RECO_WEIGHTS,
  askAgain,
  fillOutcomes,
  helpedCounts,
  parseRecoEvent,
  pickVariant,
  scenarioWeight,
  whatHelped,
  type RecoEvent,
} from './reco-log';
import { suggestScenarios, type SupportInput } from './support';

const DAY = 86_400_000;
const NOW = 100 * DAY;

let n = 0;
const ev = (over: Partial<RecoEvent> = {}): RecoEvent => ({
  id: `e${n++}`,
  profileId: 'p',
  time: NOW - DAY,
  scenarioId: 's',
  variant: 'short',
  engine: 'rules',
  reasons: ['feeling'],
  taken: true,
  districtBefore: 'storm',
  ...over,
});

describe('scenarioWeight', () => {
  it('scores the answers, the better district after and every third ignored offer in a row', () => {
    expect(scenarioWeight([ev({ helped: 'yes' })], 's', NOW)).toBeCloseTo(2 * (1 - 1 / 60));
    expect(scenarioWeight([ev({ helped: 'partly', time: NOW })], 's', NOW)).toBe(1);
    expect(scenarioWeight([ev({ helped: 'no', time: NOW })], 's', NOW)).toBe(-2);
    expect(scenarioWeight([ev({ time: NOW, districtAfter: 'harbor' })], 's', NOW)).toBe(RECO_WEIGHTS.betterAfter);
    // A lighter district after an offer that was never opened is no credit.
    expect(scenarioWeight([ev({ time: NOW, taken: false, districtAfter: 'harbor' })], 's', NOW)).toBe(0);
    const ignored = [1, 2, 3, 4, 5].map((i) => ev({ time: NOW - i, taken: false }));
    expect(scenarioWeight(ignored, 's', NOW)).toBeCloseTo(-1, 5);
    expect(scenarioWeight([...ignored, ev({ time: NOW - 10, taken: false })], 's', NOW)).toBeCloseTo(-2, 5);
    expect(scenarioWeight([ev({ helped: 'yes' })], 'other', NOW)).toBe(0);
  });

  it('decays over 60 days and is capped', () => {
    expect(scenarioWeight([ev({ helped: 'yes', time: NOW - 30 * DAY })], 's', NOW)).toBeCloseTo(1);
    expect(scenarioWeight([ev({ helped: 'yes', time: NOW - 61 * DAY })], 's', NOW)).toBe(0);
    const many = [1, 2, 3, 4].map((i) => ev({ helped: 'yes', time: NOW - i }));
    expect(scenarioWeight(many, 's', NOW)).toBe(RECO_WEIGHTS.cap);
    expect(scenarioWeight(many.map((e) => ({ ...e, helped: 'no' as const })), 's', NOW)).toBe(-RECO_WEIGHTS.cap);
  });
});

describe('pickVariant', () => {
  const s = { id: 's', variants: ['short', 'gentle', 'practical'] } as Scenario;
  it('lists the variant that helped first, the first listed without a log', () => {
    expect(pickVariant(s, [], NOW)).toBe('short');
    expect(pickVariant(s, [ev({ variant: 'gentle', helped: 'yes' }), ev({ variant: 'short', helped: 'no' })], NOW)).toBe('gentle');
    expect(pickVariant(s, [ev({ variant: 'short', helped: 'no' })], NOW)).toBe('gentle');
  });
});

describe('outcome and the questions', () => {
  it('fills the district 3 days later once it is due', () => {
    const entry: Entry = {
      id: 'x',
      profileId: 'p',
      kind: 'mind',
      time: NOW - 4 * DAY,
      feelings: [{ conceptId: 'joy', intensity: 4 }],
      bodyStates: [],
      body: [],
      tag: '',
      note: '',
      shareLevel: 'private',
    };
    const due = ev({ time: NOW - 5 * DAY });
    const filled = fillOutcomes([due, ev({ time: NOW - DAY }), ev({ time: NOW - 9 * DAY, districtAfter: null })], [entry], NOW, model);
    expect(filled).toHaveLength(1);
    expect(filled[0]!.id).toBe(due.id);
    expect(typeof filled[0]!.districtAfter).toBe('string');
  });

  it('asks again once, within 48 hours, about the newest unanswered taken offer', () => {
    const late = ev({ time: NOW - 3 * DAY });
    const fresh = ev({ time: NOW - 3_600_000 });
    expect(askAgain([late, fresh, ev({ time: NOW - 60_000, taken: false })], NOW)?.id).toBe(fresh.id);
    expect(askAgain([{ ...fresh, askedAgain: true }, late], NOW)).toBeUndefined();
    expect(askAgain([{ ...fresh, helped: 'partly' }], NOW)).toBeUndefined();
  });

  it('counts offers and help for the model and the patterns page', () => {
    const log = [ev({ helped: 'yes' }), ev({ helped: 'partly' }), ev({ helped: 'no' }), ev({ scenarioId: 't', taken: false })];
    expect(helpedCounts(log).get('s')).toEqual({ offered: 3, helped: 2 });
    expect(whatHelped(log)).toEqual([{ scenarioId: 's', helped: 2, offered: 3 }]);
  });

  it('parses a stored event and drops a broken one', () => {
    const e = ev({ helped: 'partly', districtAfter: null, askedAgain: true });
    expect(parseRecoEvent(JSON.parse(JSON.stringify(e)))).toEqual(e);
    expect(parseRecoEvent({ ...e, variant: 'loud' })).toBeNull();
    expect(parseRecoEvent({ ...e, districtBefore: 'mars' })).toBeNull();
    expect(parseRecoEvent({ ...e, helped: 'maybe', reasons: ['feeling', 'x'] })).toEqual({ ...e, helped: undefined, reasons: ['feeling'] } as never);
  });
});

describe('the rules weighted by the log', () => {
  const input: SupportInput = { feelings: [{ conceptId: 'worry', intensity: 3 }], bodyStates: [], body: [], areas: [], districtId: null, history: [], audience: 'self', now: NOW };
  it('raises a scenario that helped and names it, lowers one that did not', () => {
    const plain = suggestScenarios(input);
    const last = plain.scenarioIds.at(-1)!;
    const up = suggestScenarios({ ...input, reco: [1, 2].map((i) => ev({ scenarioId: last, helped: 'yes', time: NOW - i })) });
    expect(up.scenarioIds[0]).toBe(last);
    expect(up.reasonCodes[0]).toBe('helped');
    const first = plain.scenarioIds[0]!;
    const down = suggestScenarios({ ...input, reco: [1, 2].map((i) => ev({ scenarioId: first, helped: 'no', time: NOW - i })) });
    expect(down.scenarioIds.indexOf(first)).not.toBe(0);
  });
});
