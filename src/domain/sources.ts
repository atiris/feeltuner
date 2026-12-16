import { cutText } from './entry';

/** The built-in energy sources: what gave (`+`) or took (`-`) energy; labels live in the locales. */
export const SOURCE_TAGS = [
  'nature',
  'noise',
  'air',
  'screens',
  'movement',
  'conflict',
  'music',
  'crowd',
  'sleep',
  'people_close',
  'alone_time',
  'work_load',
  'sun',
  'food',
] as const;
export type SourceTag = (typeof SOURCE_TAGS)[number];

/** The short set a kid is offered, with kid texts. */
export const KID_SOURCE_TAGS: readonly SourceTag[] = ['nature', 'screens', 'people_close', 'sleep', 'music', 'movement'];

export type SourceSign = '+' | '-';

/** One tag of a record with its sign. */
export interface Source {
  /** A built-in id, or `own:<name>` for a tag the profile made. */
  tag: string;
  sign: SourceSign;
}

/** Tags per record, own tags per profile and the longest own tag name. */
export const SOURCES_MAX = 8;
export const OWN_TAGS_MAX = 20;
export const OWN_TAG_NAME_MAX = 24;
const OWN_PREFIX = 'own:';

export const isSign = (v: unknown): v is SourceSign => v === '+' || v === '-';
export const isBuiltinTag = (v: unknown): v is SourceTag => (SOURCE_TAGS as readonly unknown[]).includes(v);
export const isOwnTag = (tag: string): boolean => tag.startsWith(OWN_PREFIX) && tag.length > OWN_PREFIX.length;
export const ownTagOf = (name: string): string => `${OWN_PREFIX}${name}`;
export const ownTagName = (tag: string): string => tag.slice(OWN_PREFIX.length);

/** A clean own-tag name: trimmed, one line, at most `OWN_TAG_NAME_MAX`; empty when nothing is left. */
export const cleanOwnName = (raw: unknown): string =>
  typeof raw === 'string' ? cutText(raw.replace(/\s+/g, ' ').trim(), OWN_TAG_NAME_MAX).trim() : '';

/** Valid stored own-tag names: no duplicates (case-insensitive), at most `OWN_TAGS_MAX`. */
export function cleanOwnTags(raw: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of Array.isArray(raw) ? raw : []) {
    const name = cleanOwnName(x);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push(name);
  }
  return out.slice(0, OWN_TAGS_MAX);
}

/** A record's sources: only valid tags and signs, one sign per tag, at most `SOURCES_MAX`. */
export function cleanSources(raw: unknown): Source[] {
  const out: Source[] = [];
  for (const x of Array.isArray(raw) ? raw : []) {
    if (typeof x !== 'object' || x === null) continue;
    const { tag, sign } = x as Record<string, unknown>;
    if (typeof tag !== 'string' || !isSign(sign) || out.some((s) => s.tag === tag)) continue;
    if (isBuiltinTag(tag)) out.push({ tag, sign });
    else if (isOwnTag(tag)) {
      const name = cleanOwnName(ownTagName(tag));
      if (name) out.push({ tag: ownTagOf(name), sign });
    }
  }
  return out.slice(0, SOURCES_MAX);
}

/** One chip tap: off -> `+` -> `-` -> off. A new tag is refused (list unchanged) at the maximum. */
export function cycleSource(sources: readonly Source[], tag: string): Source[] {
  const at = sources.findIndex((s) => s.tag === tag);
  if (at < 0) return sources.length >= SOURCES_MAX ? [...sources] : [...sources, { tag, sign: '+' }];
  if (sources[at]!.sign === '+') return sources.map((s, i) => (i === at ? { tag, sign: '-' } : s));
  return sources.filter((_, i) => i !== at);
}

/** The sign a tag has in the list, if any. */
export const signOf = (sources: readonly Source[], tag: string): SourceSign | undefined => sources.find((s) => s.tag === tag)?.sign;

/** The tags a model may see: built-in ids only, never the name of an own tag. */
export const modelSources = (sources: readonly Source[]): Source[] => sources.filter((s) => isBuiltinTag(s.tag));
