import { describe, expect, it } from 'vitest';
import { DEFAULT_LIMITS, lowerLimits, partnerPool, validLevel, type QuestionCategory } from './questions';

const cat = (category: string, levels: QuestionCategory['levels'], extra: Partial<QuestionCategory> = {}): QuestionCategory => ({
  category,
  title: category,
  audience: 'adult',
  partner: true,
  intimate: false,
  default: true,
  questions: (levels ?? [{ spice: 0, trust: 1 }]).map((_, i) => `${category}${i}`),
  levels,
  ...extra,
});

describe('partner draw by spice and trust', () => {
  const cats = [
    cat('a', [
      { spice: 0, trust: 1 },
      { spice: 1, trust: 2 },
      { spice: 0, trust: 4 },
    ]),
    cat('b', [
      { spice: 2, trust: 1 },
      { spice: 3, trust: 3 },
    ], { intimate: true }),
    cat('c', undefined),
  ];

  it('takes only questions at or under both limits', () => {
    expect(partnerPool(cats, true, { spice: 0, trust: 1 })).toEqual(['a0']);
    expect(partnerPool(cats, true, DEFAULT_LIMITS)).toEqual(['a0', 'a1']);
    expect(partnerPool(cats, true, { spice: 2, trust: 4 })).toEqual(['a0', 'a1', 'a2', 'b0']);
    expect(partnerPool(cats, true, { spice: 3, trust: 4 })).toEqual(['a0', 'a1', 'a2', 'b0', 'b1']);
  });

  it('keeps intimate categories behind "record sex" whatever the limits', () => {
    expect(partnerPool(cats, false, { spice: 3, trust: 4 })).toEqual(['a0', 'a1', 'a2']);
  });

  it('never draws a question without a valid level', () => {
    expect(partnerPool(cats, true, { spice: 3, trust: 4 })).not.toContain('c0');
    expect(partnerPool([cat('d', [{ spice: 4, trust: 1 }])], true, { spice: 3, trust: 4 })).toEqual([]);
  });

  it('checks the ranges of a level', () => {
    expect(validLevel({ spice: 0, trust: 1 })).toBe(true);
    expect(validLevel({ spice: 3, trust: 4 })).toBe(true);
    for (const bad of [{ spice: -1, trust: 1 }, { spice: 0, trust: 0 }, { spice: 0, trust: 5 }, { spice: 1.5, trust: 2 }, { spice: 1 }, null, 'x'])
      expect(validLevel(bad), JSON.stringify(bad)).toBe(false);
  });

  it('a paired game takes the lower of both limits', () => {
    expect(lowerLimits({ spice: 2, trust: 1 }, { spice: 1, trust: 3 })).toEqual({ spice: 1, trust: 1 });
    expect(lowerLimits({ spice: 2, trust: 3 })).toEqual({ spice: 2, trust: 3 });
  });
});
