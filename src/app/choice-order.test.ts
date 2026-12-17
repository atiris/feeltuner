import { describe, expect, it } from 'vitest';
import { matchesChoice, orderChoices, type ChoiceOption } from './choice-order';

const options: ChoiceOption[] = [
  { id: 'auto', label: 'Automatic', pinned: true },
  { id: 'sk', label: 'Slovenčina', preferred: true },
  { id: 'cs', label: 'Čeština', hint: 'Czech' },
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
];

describe('orderChoices', () => {
  it('lists pinned and preferred first, then all but pinned by collation', () => {
    const rows = orderChoices(options, 'sk');
    expect(rows.preferred.map((o) => o.id)).toEqual(['auto', 'sk']);
    expect(rows.all.map((o) => o.id)).toEqual(['cs', 'de', 'en', 'sk']);
  });

  it('keeps groups in their first-seen order, each by collation', () => {
    const grouped: ChoiceOption[] = [
      { id: 'b', label: 'Zeta', group: 'Body' },
      { id: 'a', label: 'Beta', group: 'Body' },
      { id: 'c', label: 'Alpha', group: 'Feeling' },
    ];
    expect(orderChoices(grouped, 'en').all.map((o) => o.id)).toEqual(['a', 'b', 'c']);
  });

  it('searches without accents or case, by label and hint, in one flat list', () => {
    expect(orderChoices(options, 'sk', 'cest').all.map((o) => o.id)).toEqual(['cs']);
    expect(orderChoices(options, 'sk', 'CZECH')).toEqual({ preferred: [], all: [options[2]] });
    expect(matchesChoice(options[1]!, '  ')).toBe(true);
  });
});
