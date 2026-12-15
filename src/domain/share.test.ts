import { describe, expect, it } from 'vitest';
import { cleanNeeds, shareFields } from './share';

describe('share fields', () => {
  it('keeps a talk request only at level full', () => {
    expect(shareFields('full', true, [])).toEqual({ shareLevel: 'full', talk: true });
    expect(shareFields('feeling', true, [])).toEqual({ shareLevel: 'feeling' });
  });

  it('keeps known needs once, in canonical order', () => {
    expect(cleanNeeds(['words', 'bogus', 'presence', 'words'])).toEqual(['presence', 'words']);
    expect(shareFields('private', false, ['space'])).toEqual({ shareLevel: 'private', needs: ['space'] });
  });
});
