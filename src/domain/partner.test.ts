import { describe, expect, it } from 'vitest';
import { intimateEntry, parseIntimate } from './intimate';
import { partnerEntry, partnerGaps, parsePartner } from './partner';
import { hasFeature } from './profile';
import { model } from './model';
import { suggestScenarios, type SupportInput } from './support';

const DAY = 86_400_000;
const NOW = 100 * DAY;
const rec = (daysAgo: number, miss: string[]) => ({ time: NOW - daysAgo * DAY, miss: miss as never });

describe('partner records', () => {
  it('keeps known needs once, at most three, and only what was given', () => {
    const e = partnerEntry('a', 1, { miss: ['touch', 'touch', 'bogus', 'words', 'fun', 'heard'], give: [], atmosphere: 9, feelings: [] });
    expect(e).toEqual({ id: 'a', time: 1, miss: ['words', 'touch', 'heard'], give: [], atmosphere: 5, feelings: [] });
    expect(partnerEntry('a', 1, { miss: [], give: [], atmosphere: null, feelings: [] })).not.toHaveProperty('atmosphere');
  });

  it('rebuilds from JSON and ignores the rest', () => {
    expect(parsePartner({ id: 'a', time: 5, miss: ['romance'], give: 'nope', feelings: [{ conceptId: 'calm', intensity: 9 }, 3], x: 1 })).toEqual({
      id: 'a',
      time: 5,
      miss: ['romance'],
      give: [],
      feelings: [{ conceptId: 'calm', intensity: 5 }],
    });
    expect(parsePartner({ time: 5 })).toBeNull();
  });

  it('finds a need missed in 3 or more records of the last 14 days, most often first', () => {
    const records = [
      rec(1, ['romance', 'touch']),
      rec(3, ['romance']),
      rec(5, ['touch', 'romance']),
      rec(6, ['touch']),
      rec(20, ['words', 'words']),
      rec(25, ['words']),
      rec(30, ['words']),
    ];
    expect(partnerGaps(records, NOW)).toEqual(['touch', 'romance']);
    expect(partnerGaps(records.slice(0, 2), NOW)).toEqual([]);
    // A record counts once per need, and a future time never counts.
    expect(partnerGaps([rec(1, ['words', 'words']), rec(2, ['words']), rec(-1, ['words'])], NOW)).toEqual([]);
  });
});

describe('intimate records', () => {
  it('keeps only what was given and valid', () => {
    expect(intimateEntry('a', 1, {})).toEqual({ id: 'a', time: 1 });
    expect(intimateEntry('a', 1, { desire: 9, satisfaction: 0, activity: 'touch' })).toEqual({ id: 'a', time: 1, desire: 5, activity: 'touch' });
    expect(parseIntimate({ id: 'a', time: 1, activity: 'nope', desire: 'x' })).toEqual({ id: 'a', time: 1 });
  });
});

describe('record sex feature', () => {
  it('is opt-in while the others are opt-out', () => {
    expect(hasFeature({}, 'sex')).toBe(false);
    expect(hasFeature({ on: ['sex'] }, 'sex')).toBe(true);
    expect(hasFeature({ off: ['sex'] }, 'sex')).toBe(false);
    expect(hasFeature({}, 'partner')).toBe(true);
    expect(hasFeature({ off: ['partner'] }, 'partner')).toBe(false);
    expect(hasFeature({ kind: 'child', level: 'core' }, 'partner')).toBe(false);
    expect(hasFeature({}, 'sharing')).toBe(true);
    expect(hasFeature({ off: ['sharing'] }, 'sharing')).toBe(false);
  });
});

describe('partner advice', () => {
  const base: SupportInput = { feelings: [{ conceptId: 'sadness', intensity: 3 }], bodyStates: [], body: [], areas: ['partner'], districtId: null, history: [], audience: 'self' };

  it('names a repeated gap as the reason of the partner scenarios', () => {
    const plain = suggestScenarios(base, model);
    const gap = suggestScenarios({ ...base, partnerNeeds: ['romance'] }, model);
    const partnerIds = gap.scenarioIds.filter((id) => id === 'partner_needs' || id === 'partner_talk_request');
    expect(partnerIds.length).toBeGreaterThan(0);
    for (const id of partnerIds) expect(gap.reasonCodes[gap.scenarioIds.indexOf(id)]).toBe('partner');
    expect(plain.reasonCodes).not.toContain('partner');
  });
});
