/** The only place a language is added: a new `<code>.json` next to this file plus one line here. */
export const LOCALES = [
  { code: 'en', name: 'English' },
  { code: 'sk', name: 'Slovenčina' },
] as const;

export type Lang = (typeof LOCALES)[number]['code'];

/** Each catalog is its own emitted file, fetched only when the language is used (never precached). */
const urls = import.meta.glob('./*.json', { query: '?url', import: 'default' }) as Record<string, () => Promise<string>>;

export async function fetchCatalog(code: Lang): Promise<Record<string, string>> {
  const url = await urls[`./${code}.json`]!();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`locale ${code}: ${res.status}`);
  return (await res.json()) as Record<string, string>;
}

/** The registered language for a browser tag: the full tag (`pt-br`) first, then its base (`pt`). */
export function matchTag(tag: string): Lang | undefined {
  const full = tag.toLowerCase();
  const find = (c: string): Lang | undefined => LOCALES.find((l) => l.code.toLowerCase() === c)?.code;
  return find(full) ?? find(full.split('-')[0]!);
}
