import { clampIntensity, cleanNote, type Feeling } from './entry';
import { RELATIONSHIP_NEEDS, cleanRelationshipNeeds, type RelationshipNeed } from './share';

/** The 1..5 scale of the partner record's atmosphere. */
export const ATMOSPHERE_MIN = 1;
export const ATMOSPHERE_MAX = 5;

/** One private partner moment: what I miss and what I would like to give, in need ids. */
export interface PartnerEntry {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  /** What would please me most, at most three. */
  miss: RelationshipNeed[];
  /** What I would like to give, at most three. */
  give: RelationshipNeed[];
  /** The atmosphere between us, 1-5, when given. */
  atmosphere?: number;
  feelings: Feeling[];
  /** The free note; sealed with the rest of the record, never shared. */
  note?: string;
}

export const clampAtmosphere = (v: number): number => Math.min(ATMOSPHERE_MAX, Math.max(ATMOSPHERE_MIN, Math.round(v)));

/** A partner record is worth saving once it names a need either way. */
export const partnerLogged = (e: Pick<PartnerEntry, 'miss' | 'give'>): boolean => e.miss.length > 0 || e.give.length > 0;

/** A clean entry from what the composer holds; `atmosphere` 0 or null means not given. */
export function partnerEntry(
  id: string,
  time: number,
  log: { miss: readonly unknown[]; give: readonly unknown[]; atmosphere: number | null; feelings: readonly Feeling[]; note?: unknown },
): PartnerEntry {
  const note = cleanNote(log.note);
  return {
    id,
    time,
    miss: cleanRelationshipNeeds(log.miss),
    give: cleanRelationshipNeeds(log.give),
    ...(log.atmosphere ? { atmosphere: clampAtmosphere(log.atmosphere) } : {}),
    feelings: log.feelings.map((f) => ({ conceptId: f.conceptId, intensity: clampIntensity(f.intensity) })),
    ...(note ? { note } : {}),
  };
}

/** Rebuilds an entry from decrypted JSON, ignoring anything unknown. */
export function parsePartner(raw: unknown): PartnerEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.time !== 'number' || !Number.isFinite(r.time)) return null;
  const feelings = (Array.isArray(r.feelings) ? r.feelings : []).flatMap((f): Feeling[] => {
    const x = f as Record<string, unknown> | null;
    return x && typeof x.conceptId === 'string' && typeof x.intensity === 'number' ? [{ conceptId: x.conceptId, intensity: x.intensity }] : [];
  });
  return partnerEntry(r.id, r.time, {
    miss: Array.isArray(r.miss) ? r.miss : [],
    give: Array.isArray(r.give) ? r.give : [],
    atmosphere: typeof r.atmosphere === 'number' && Number.isFinite(r.atmosphere) ? r.atmosphere : null,
    feelings,
    note: r.note,
  });
}

/** The partner record's steps, one question each: what I miss, what I give, the air, feelings. */
export const PARTNER_STEPS = ['miss', 'give', 'atmosphere', 'feelings'] as const;
export type PartnerStep = (typeof PARTNER_STEPS)[number];

/** What the composer holds of a partner record; `atmosphere` 0 is not given. */
export interface PartnerLog {
  miss: RelationshipNeed[];
  give: RelationshipNeed[];
  atmosphere: number;
}

export const emptyPartnerLog = (): PartnerLog => ({ miss: [], give: [], atmosphere: 0 });

const GAP_DAYS = 14;
/** The same need missed in this many records within the window is a gap. */
export const GAP_MIN = 3;

/** The needs missed in 3 or more partner records of the last 14 days, most often first. */
export function partnerGaps(records: readonly Pick<PartnerEntry, 'time' | 'miss'>[], now: number): RelationshipNeed[] {
  const counts = new Map<RelationshipNeed, number>();
  for (const r of records) {
    if (r.time > now || r.time < now - GAP_DAYS * 86_400_000) continue;
    for (const need of new Set(r.miss)) counts.set(need, (counts.get(need) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, n]) => n >= GAP_MIN)
    .sort((a, b) => b[1] - a[1] || RELATIONSHIP_NEEDS.indexOf(a[0]) - RELATIONSHIP_NEEDS.indexOf(b[0]))
    .map(([need]) => need);
}
