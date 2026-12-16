import { dayKeyOf, shiftDay, type DayArea } from './day';
import { dominant, districtWeights } from './districts';
import type { Entry } from './entry';
import { model as defaultModel, type Model } from './model';
import type { RecoEvent } from './reco-log';
import { isEnvChip } from './compass';
import { isBuiltinTag } from './sources';

/**
 * The state a person may want to move toward (`.specify/wellbeing.md`, rule 2): support
 * then looks at what preceded their own past moves into it.
 */
export const DESIRED_STATES = ['calm', 'focus', 'energy', 'closeness'] as const;
export type DesiredState = (typeof DESIRED_STATES)[number];
export const isDesiredState = (v: unknown): v is DesiredState => (DESIRED_STATES as readonly unknown[]).includes(v);

/** Day digits (0-9) from this up meet calm or focus. */
const DAY_DIGIT_MET = 6;
/** Body energy and partner atmosphere (1-5) from this up meet energy or closeness. */
const SCALE_MET = 4;
/** A warm people record: warmth from this up. */
const WARMTH_MET = 4;

/** How far back own moves are looked for. */
export const OWN_PATH_DAYS = 180;
/** A move counts after this many recorded days in a row that did not meet the state. */
const NOT_BEFORE = 2;
/** Those recorded days lie at most this many days before the move. */
const NOT_WITHIN_DAYS = 7;
/** What happened this many days before a move is what preceded it. */
const LEAD_DAYS = 2;
/** Fewer own moves than this give no own paths. */
export const OWN_PATH_MIN_MOVES = 3;
const TOP = 3;

/** What can precede a move: a `+` source, an environment chip, a scenario that helped, an anchor written, a warm contact. */
export type PathKind = 'source' | 'env' | 'scenario' | 'anchor' | 'people';
/** One thing that preceded `n` of the person's `m` own moves into the desired state. */
export interface OwnPath {
  kind: PathKind;
  /** A source tag (`own:` tags included), an env chip, a scenario id; the kind again for `anchor` and `people`. */
  id: string;
  n: number;
  m: number;
}

/**
 * General scenarios (for the person themself) whose goal fits the state: what-now offers
 * them while the person's own history is too short.
 */
export const DESIRED_FALLBACK: Record<DesiredState, readonly string[]> = {
  calm: ['box_breathing', 'grounding_five_senses', 'physiological_sigh'],
  focus: ['focus_timer', 'brain_dump', 'implementation_intention'],
  energy: ['walk_outside', 'behavioural_activation', 'small_step'],
  closeness: ['reach_out', 'social_support', 'repair_talk'],
};

/** A partner record as far as the measure needs it: when, and the atmosphere 1-5 when given. */
export interface PartnerMoment {
  time: number;
  atmosphere?: number;
}

export interface DesiredHistory {
  /** Live records of every kind. */
  records: readonly Entry[];
  /** The recommendation log: scenarios taken that helped yes or partly. */
  reco?: readonly RecoEvent[];
  /** Partner records, when the profile is open. */
  partner?: readonly PartnerMoment[];
}

/** The local date a record belongs to: its rated date for a day record, its time otherwise. */
const dateOf = (e: Entry): string => (e.kind === 'day' && e.day ? e.day : dayKeyOf(e.time));

function byDate(h: DesiredHistory): Map<string, { records: Entry[]; partner: PartnerMoment[] }> {
  const out = new Map<string, { records: Entry[]; partner: PartnerMoment[] }>();
  const at = (day: string) => out.get(day) ?? out.set(day, { records: [], partner: [] }).get(day)!;
  for (const e of h.records) if (e.deletedAt === undefined) at(dateOf(e)).records.push(e);
  for (const p of h.partner ?? []) at(dayKeyOf(p.time)).partner.push(p);
  return out;
}

const rating = (records: readonly Entry[], area: DayArea): number =>
  Math.max(-1, ...records.flatMap((e) => (e.ratings ?? []).filter((r) => r.area === area).map((r) => r.value)));

/** The family with the strictly largest summed intensity of the day's feelings; none on a tie. */
function leadingFamily(records: readonly Entry[], m: Model): string | null {
  const sums = new Map<string, number>();
  for (const e of records)
    for (const f of e.feelings) {
      const family = m.concepts.find((c) => c.id === f.conceptId)?.family;
      if (family) sums.set(family, (sums.get(family) ?? 0) + f.intensity);
    }
  const [first, second] = [...sums.values()].sort((a, b) => b - a);
  return first !== undefined && first !== second ? [...sums].find(([, s]) => s === first)![0] : null;
}

/** Whether a day's records (and partner moments) meet the desired state's measure. */
export function meetsDesired(
  day: { records: readonly Entry[]; partner?: readonly PartnerMoment[] },
  desired: DesiredState,
  m: Model = defaultModel,
): boolean {
  const { records } = day;
  const feelings = records.filter((e) => e.feelings.length);
  switch (desired) {
    case 'calm': {
      if (rating(records, 'calm') >= DAY_DIGIT_MET) return true;
      const last = Math.max(0, ...feelings.map((e) => e.time));
      return feelings.length > 0 && dominant(districtWeights(feelings, last, m), m) === 'harbor';
    }
    case 'focus':
      return rating(records, 'focus') >= DAY_DIGIT_MET || records.some((e) => e.feelings.some((f) => f.conceptId === 'focus'));
    case 'energy':
      return records.some((e) => (e.energy ?? 0) >= SCALE_MET) || leadingFamily(records, m) === 'approach';
    case 'closeness':
      return (
        records.some((e) =>
          e.feelings.some((f) => {
            const c = m.concepts.find((x) => x.id === f.conceptId);
            return c?.family === 'connection' && c.valence > 0;
          }),
        ) || (day.partner ?? []).some((p) => (p.atmosphere ?? 0) >= SCALE_MET)
      );
  }
}

/** Whether today's records already meet the state. */
export function desiredMetToday(h: DesiredHistory, desired: DesiredState, now: number, m: Model = defaultModel): boolean {
  const today = byDate(h).get(dayKeyOf(now));
  return !!today && meetsDesired(today, desired, m);
}

/** The items present on one date, each once. */
function itemsOn(day: string, records: readonly Entry[], reco: readonly RecoEvent[], m: Model): Set<string> {
  const items = new Set<string>();
  for (const e of records) {
    for (const s of e.sources ?? []) if (s.sign === '+') items.add(`source:${s.tag}`);
    for (const c of e.env ?? []) items.add(`env:${c}`);
    if (e.kind === 'day' && (e.anchor || e.wins?.length || e.gratitude?.length)) items.add('anchor:anchor');
    if ((e.kind === 'family' || e.kind === 'around') && (e.atmosphere?.warmth ?? 0) >= WARMTH_MET) items.add('people:people');
  }
  for (const r of reco)
    // Only the app's own scenarios: an imported log may carry any id.
    if (r.taken && (r.helped === 'yes' || r.helped === 'partly') && dayKeyOf(r.time) === day && m.scenarios.some((s) => s.id === r.scenarioId))
      items.add(`scenario:${r.scenarioId}`);
  return items;
}

/**
 * The person's own paths into the desired state: over the last `OWN_PATH_DAYS`, each day
 * meeting it after `NOT_BEFORE` recorded days that did not is a move; what the
 * `LEAD_DAYS` before each move held is counted. The top three items present before at
 * least half of the moves, only with `OWN_PATH_MIN_MOVES` moves or more; empty otherwise.
 */
export function ownPaths(h: DesiredHistory, desired: DesiredState, now: number, m: Model = defaultModel): OwnPath[] {
  const dates = byDate(h);
  const today = dayKeyOf(now);
  const from = shiftDay(today, -OWN_PATH_DAYS);
  const days = [...dates.keys()].filter((d) => d >= from && d <= today).sort();
  const met = new Map(days.map((d) => [d, meetsDesired(dates.get(d)!, desired, m)]));
  const moves = days.filter((d, i) => {
    if (!met.get(d) || i < NOT_BEFORE) return false;
    const before = days.slice(i - NOT_BEFORE, i);
    return before[0]! >= shiftDay(d, -NOT_WITHIN_DAYS) && before.every((b) => !met.get(b));
  });
  if (moves.length < OWN_PATH_MIN_MOVES) return [];

  const counts = new Map<string, number>();
  const reco = h.reco ?? [];
  for (const move of moves) {
    const seen = new Set<string>();
    for (let k = 1; k <= LEAD_DAYS; k++) {
      const day = shiftDay(move, -k);
      for (const item of itemsOn(day, dates.get(day)?.records ?? [], reco, m)) seen.add(item);
    }
    for (const item of seen) counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, n]) => n * 2 >= moves.length)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP)
    .map(([item, n]) => {
      const at = item.indexOf(':');
      return { kind: item.slice(0, at) as PathKind, id: item.slice(at + 1), n, m: moves.length };
    });
}

/**
 * What a model may read of the paths: only ids from the app's own lists, with counts. An own
 * tag (its name is the person's text) and any id an imported record could carry are dropped.
 */
export const modelPaths = (paths: readonly OwnPath[], m: Model = defaultModel): OwnPath[] =>
  paths.filter((p) => {
    switch (p.kind) {
      case 'source':
        return isBuiltinTag(p.id);
      case 'env':
        return isEnvChip(p.id);
      case 'scenario':
        return m.scenarios.some((s) => s.id === p.id);
      default:
        return p.id === p.kind;
    }
  });
