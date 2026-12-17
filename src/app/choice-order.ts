/** One option of the choice panel (`.specify/design-rules.md`, Choice panel). */
export interface ChoiceOption {
  id: string;
  label: string;
  hint?: string;
  /** The language of the label when it differs from the interface (an endonym). */
  lang?: string;
  /** Listed first under the small label, and again among all options. */
  preferred?: boolean;
  /** Listed first only (a setting such as "automatic", not one of the alphabetical set). */
  pinned?: boolean;
  /** A group with its own small header; groups keep the order they first appear in. */
  group?: string;
}

export interface ChoiceRows {
  /** Empty while searching. */
  preferred: ChoiceOption[];
  all: ChoiceOption[];
}

/** Accent- and case-insensitive text for matching. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function matchesChoice(option: ChoiceOption, query: string): boolean {
  const needle = fold(query.trim());
  return !needle || fold(option.label).includes(needle) || fold(option.hint ?? '').includes(needle);
}

/**
 * Without a query: pinned and preferred options first, then every non-pinned option by the
 * locale's collation. With a query: one flat list of the matches, in the same collation.
 */
export function orderChoices(options: readonly ChoiceOption[], locale: string, query = ''): ChoiceRows {
  const collator = new Intl.Collator(locale);
  const groups = [...new Set(options.map((o) => o.group))];
  const all = options
    .filter((o) => !o.pinned && matchesChoice(o, query))
    .sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || collator.compare(a.label, b.label));
  if (query.trim() !== '') return { preferred: [], all };
  const pinned = options.filter((o) => o.pinned);
  const preferred = options.filter((o) => o.preferred && !o.pinned);
  return { preferred: [...pinned, ...preferred], all };
}
