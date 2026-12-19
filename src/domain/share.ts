/** What a partner or family member may see of an entry, from nothing to everything. */
export const SHARE_LEVELS = ['private', 'district', 'feeling', 'full'] as const;
export type ShareLevel = (typeof SHARE_LEVELS)[number];

/** Relationship needs of the partner record (what I miss, what I give); ids are language neutral. */
export const RELATIONSHIP_NEEDS = [
  'words',
  'time_together',
  'touch',
  'help',
  'gifts_attention',
  'closeness',
  'romance',
  'space',
  'heard',
  'fun',
] as const;
export type RelationshipNeed = (typeof RELATIONSHIP_NEEDS)[number];
/** The most a partner record names in one row. */
export const RELATIONSHIP_NEEDS_MAX = 3;

export const isRelationshipNeed = (v: unknown): v is RelationshipNeed => (RELATIONSHIP_NEEDS as readonly unknown[]).includes(v);

/** Known relationship needs only, once each, in the canonical order, at most three. */
export const cleanRelationshipNeeds = (ids: readonly unknown[]): RelationshipNeed[] =>
  RELATIONSHIP_NEEDS.filter((n) => ids.includes(n)).slice(0, RELATIONSHIP_NEEDS_MAX);

/** "What helps me now" needs; ids are language neutral. */
export const NEEDS = ['presence', 'touch', 'words', 'help', 'time', 'space', 'heard', 'reassure', 'appreciation', 'fairness', 'fun'] as const;
/** The simple vocabulary keeps the original set. */
export const KID_NEEDS: readonly Need[] = NEEDS.slice(0, 8);
export type Need =(typeof NEEDS)[number];

export const isShareLevel = (v: unknown): v is ShareLevel => (SHARE_LEVELS as readonly unknown[]).includes(v);

/** Known needs only, once each, in the canonical order. */
export const cleanNeeds = (ids: readonly string[]): Need[] => NEEDS.filter((n) => ids.includes(n));

/** The share fields an entry stores: a talk request exists only at `full`, needs only when shared at all. */
export function shareFields(
  level: ShareLevel,
  talk: boolean,
  needs: readonly string[],
): { shareLevel: ShareLevel; talk?: true; needs?: Need[] } {
  const clean = cleanNeeds(needs);
  return {
    shareLevel: level,
    ...(level === 'full' && talk ? { talk: true as const } : {}),
    ...(clean.length ? { needs: clean } : {}),
  };
}

/** The "what helps me now" status a person shows to their people until they change it. */
export interface NeedsStatus {
  needs: Need[];
  /** Epoch milliseconds. */
  time: number;
}
