import { describe, expect, it } from 'vitest';
import { FALLBACK_PLANS, readPlans } from './plans';

describe('readPlans', () => {
  it('keeps the valid plans of the answer', () => {
    const answer = {
      plans: [
        { code: 'monthly', months: 1, priceCents: 150, currency: 'EUR', recurring: true, trialMonths: 0 },
        { code: 'broken', months: 0, priceCents: 100, currency: 'EUR' },
        { code: 'yearly', months: 12, priceCents: 1200, currency: 'eur' },
      ],
    };
    expect(readPlans(answer)).toEqual([{ code: 'monthly', months: 1, priceCents: 150, currency: 'EUR' }]);
  });

  it('falls back to the monthly 1.50 EUR without a usable answer', () => {
    expect(FALLBACK_PLANS).toEqual([{ code: 'monthly', months: 1, priceCents: 150, currency: 'EUR' }]);
    for (const answer of [null, {}, { plans: 'x' }, { plans: [] }, { plans: [{ code: 1 }] }]) expect(readPlans(answer)).toEqual(FALLBACK_PLANS);
  });
});
