import { describe, expect, it } from 'vitest';
import { askedTitle } from './asked-title';

describe('askedTitle', () => {
  const scenario = (id: string): string => `scenario:${id}`;
  it('names the article of an article offer', () => {
    const ask = { scenarioId: 'article:kids-frustration', variant: 'short' as const };
    expect(askedTitle(ask, (c) => (c === 'kids-frustration' ? 'Frustration' : undefined), scenario)).toBe('Frustration');
  });
  it('falls back to the code while the articles load', () => {
    const ask = { scenarioId: 'article:kids-frustration', variant: 'short' as const };
    expect(askedTitle(ask, () => undefined, scenario)).toBe('kids-frustration');
  });
  it('uses the scenario words for a scenario', () => {
    expect(askedTitle({ scenarioId: 'breathe', variant: 'short' as const }, () => undefined, scenario)).toBe('scenario:breathe');
  });
});
