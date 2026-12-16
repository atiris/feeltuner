import { COMPOSER_AREAS, KID_AREAS, MAIN_AREAS, MORE_AREAS, PLACES, type AreaId, type PlaceId } from './area';
import { cleanMarks, type BodyMark } from './body';
import { clampIntensity, cleanBodyLog, INTENSITY_DEFAULT, type Entry, type EntryKind, type Feeling } from './entry';
import { childrenOf, model as defaultModel, ringNeighbours, similarOf, type Model, type RingSection } from './model';

/**
 * The composer's layers (plan 44): a ring of families unfolds into feelings, a marked
 * feeling into its finer ones, and each marked drop keeps a few correction drops beside
 * it. Pure: the view only renders a `Layer` and calls these functions.
 */

/** A drop the composer shows: a ring section, a feeling, or a body or need state. */
export type DropRef =
  | { kind: 'section'; id: RingSection }
  | { kind: 'concept'; id: string }
  | { kind: 'body'; id: string }
  | { kind: 'context'; id: ContextId }
  | { kind: 'area'; id: AreaId }
  | { kind: 'place'; id: PlaceId };

/**
 * The context drops that join the start ring once a feeling is poured (plan 45):
 * `relation` and `place` open choices, `body` and `note` open an overlay, `more` shows
 * the rest of the areas.
 */
export const CONTEXT_IDS = ['relation', 'place', 'body', 'note', 'more'] as const;
export type ContextId = (typeof CONTEXT_IDS)[number];

/** The entry's optional context, chosen in the composer. */
export interface ComposerContext {
  areas: AreaId[];
  place: PlaceId | null;
  body: BodyMark[];
  note: string;
}

export const emptyContext = (): ComposerContext => ({ areas: ['self'], place: null, body: [], note: '' });

/** The areas after a tap: the untouched default `self` gives way to the first other choice, and never ends up empty. */
export function toggleArea(areas: readonly AreaId[], id: AreaId): AreaId[] {
  if (areas.length === 1 && areas[0] === 'self' && id !== 'self') return [id];
  const next = areas.includes(id) ? areas.filter((a) => a !== id) : [...areas, id];
  return next.length ? next : ['self'];
}

export interface LayerOptions {
  /** A feeling is poured: the context drops join the start ring. */
  context?: boolean;
  /** The rest of the areas are shown behind "more". */
  moreAreas?: boolean;
  /** Feelings the search found: the arc shows only these, and a marked one keeps the rest beside it. */
  found?: readonly string[];
}

const contextDrop = (id: ContextId): DropRef => ({ kind: 'context', id });

/** What a context drop opens: areas or places as choices; body and note open an overlay instead. */
function contextChoices(id: ContextId, aud: Audience, moreAreas: boolean): DropRef[] {
  if (id === 'place') return PLACES.map((p): DropRef => ({ kind: 'place', id: p }));
  if (id !== 'relation') return [];
  const area = (a: AreaId): DropRef => ({ kind: 'area', id: a });
  if (aud === 'kid') return KID_AREAS.map(area);
  const rest = [...MAIN_AREAS, ...MORE_AREAS, 'unknown' as const].filter((a) => !COMPOSER_AREAS.includes(a));
  return moreAreas ? [...COMPOSER_AREAS, ...rest].map(area) : [...COMPOSER_AREAS.map(area), contextDrop('more')];
}

export type Audience = 'adult' | 'kid';

export interface Layer {
  /** The drop beside Misty, or null on the start ring. */
  marked: DropRef | null;
  /** The drops on the wide arc: what the marked drop unfolds into, or its siblings for a leaf. */
  choices: DropRef[];
  /** Faint drops at the edges of the arc: ring neighbours of a section, similar feelings of a feeling. */
  corrections: DropRef[];
}

export interface Poured {
  ref: DropRef;
  /** 1-5; body states keep the default, the entry stores only their ids. */
  intensity: number;
}

const section = (id: RingSection): DropRef => ({ kind: 'section', id });
const concept = (id: string): DropRef => ({ kind: 'concept', id });

export const sameDrop = (a: DropRef | null, b: DropRef | null): boolean =>
  !!a && !!b && a.kind === b.kind && a.id === b.id;

/** Kid mode shows only the everyday (`core`) feelings. */
const visible = (aud: Audience, m: Model) => (id: string): boolean =>
  aud === 'adult' || m.concepts.find((c) => c.id === id)?.level === 'core';

/** The start ring: every section in ring order; a child gets its core feelings straight away. */
export function startDrops(aud: Audience, m: Model = defaultModel): DropRef[] {
  if (aud === 'kid') {
    const order = new Map(m.ring.map((s, i) => [s, i]));
    return m.concepts
      .filter((c) => c.level === 'core')
      .sort((a, b) => order.get(a.family)! - order.get(b.family)!)
      .map((c) => concept(c.id));
  }
  return m.ring.map(section);
}

/** The drops a marked drop unfolds into; empty for a leaf. */
export function childrenDrops(ref: DropRef, aud: Audience, m: Model = defaultModel): DropRef[] {
  if (ref.kind !== 'section' && ref.kind !== 'concept') return [];
  if (ref.kind === 'section') {
    if (aud === 'kid') return [];
    return ref.id === 'body'
      ? m.bodyStates.map((b): DropRef => ({ kind: 'body', id: b.id }))
      : childrenOf(m, { family: ref.id }).map((c) => concept(c.id));
  }
  return childrenOf(m, { concept: ref.id })
    .map((c) => c.id)
    .filter(visible(aud, m))
    .map(concept);
}

/** One layer up: a feeling's parent feeling or its family section, a body state's section; null at the top. */
export function parentDrop(ref: DropRef, aud: Audience, m: Model = defaultModel): DropRef | null {
  if (ref.kind === 'section' || ref.kind === 'context') return null;
  if (ref.kind === 'area') return contextDrop('relation');
  if (ref.kind === 'place') return contextDrop('place');
  if (ref.kind === 'body') return section('body');
  const c = m.concepts.find((x) => x.id === ref.id);
  if (!c) return null;
  if (c.parent !== undefined) return concept(c.parent);
  // A child's top feelings sit on the start ring itself.
  return aud === 'kid' ? null : section(c.family);
}

function correctionsOf(ref: DropRef, aud: Audience, m: Model): DropRef[] {
  if (ref.kind === 'section') return aud === 'kid' ? [] : ringNeighbours(m, ref.id).map(section);
  if (ref.kind !== 'concept') return [];
  return similarOf(m, ref.id)
    .map((c) => c.id)
    .filter(visible(aud, m))
    .map(concept);
}

/** What the composer shows with `marked` beside Misty. A leaf keeps its siblings on the arc. */
export function layerOf(marked: DropRef | null, aud: Audience, m: Model = defaultModel, opts: LayerOptions = {}): Layer {
  const found = (opts.found ?? []).filter(visible(aud, m)).map(concept);
  if (found.length && (!marked || (marked.kind === 'concept' && found.some((d) => sameDrop(d, marked))))) {
    const context = !marked && opts.context ? CONTEXT_IDS.filter((id) => id !== 'more').map(contextDrop) : [];
    return { marked, choices: [...found.filter((d) => !sameDrop(d, marked)), ...context], corrections: [] };
  }
  if (!marked) {
    const context = opts.context ? CONTEXT_IDS.filter((id) => id !== 'more').map(contextDrop) : [];
    return { marked: null, choices: [...startDrops(aud, m), ...context], corrections: [] };
  }
  if (marked.kind === 'context') return { marked, choices: contextChoices(marked.id, aud, !!opts.moreAreas), corrections: [] };
  const below = childrenDrops(marked, aud, m);
  const parent = parentDrop(marked, aud, m);
  const choices = below.length
    ? below
    : (parent ? childrenDrops(parent, aud, m) : startDrops(aud, m)).filter((d) => !sameDrop(d, marked));
  const corrections = correctionsOf(marked, aud, m).filter(
    (d) => !sameDrop(d, marked) && !choices.some((x) => sameDrop(x, d)),
  );
  return { marked, choices, corrections };
}

/** A body state or a feeling can be poured into Misty; a section cannot. */
export const pourable = (ref: DropRef | null): boolean => ref?.kind === 'concept' || ref?.kind === 'body';

/** Adds a drop to the poured list; pouring one again moves it to the end with its new strength. */
export function pour(list: readonly Poured[], ref: DropRef, intensity = INTENSITY_DEFAULT): Poured[] {
  if (!pourable(ref)) return [...list];
  return [...list.filter((p) => !sameDrop(p.ref, ref)), { ref, intensity: clampIntensity(intensity) }];
}

/** The entry's feelings (pour order) and body states; confirm needs at least one feeling. */
export function entryParts(list: readonly Poured[]): { feelings: Feeling[]; bodyStates: string[] } {
  return {
    feelings: list.filter((p) => p.ref.kind === 'concept').map((p) => ({ conceptId: p.ref.id, intensity: p.intensity })),
    bodyStates: list.filter((p) => p.ref.kind === 'body').map((p) => p.ref.id),
  };
}

export const canConfirm = (list: readonly Poured[]): boolean => list.some((p) => p.ref.kind === 'concept');

/** Takes a drop out of the poured list. */
export const unpour = (list: readonly Poured[], ref: DropRef): Poured[] => list.filter((p) => !sameDrop(p.ref, ref));

/** The record types the composer offers, in row order; plans 54 and 55 add family, around and partner. */
export const RECORD_KINDS = ['mind', 'body', 'day'] as const satisfies readonly EntryKind[];
export type RecordKind = (typeof RECORD_KINDS)[number];

/** Kid views and the sandbox write feelings only. */
export const offeredKinds = (kid: boolean, sandbox: boolean): readonly RecordKind[] =>
  kid || sandbox ? RECORD_KINDS.slice(0, 1) : RECORD_KINDS;

/** The body record's questions, one at a time. */
export const BODY_STEPS = ['energy', 'sleep', 'map', 'states'] as const;
export type BodyStep = (typeof BODY_STEPS)[number];

/** A body record being written; 0 and null mean "not given". */
export interface BodyLog {
  energy: number;
  sleepHours: number | null;
  sleepQuality: number;
  marks: BodyMark[];
  states: string[];
}

export const emptyBodyLog = (): BodyLog => ({ energy: 0, sleepHours: null, sleepQuality: 0, marks: [], states: [] });

/** The body record's fields of an entry: only what was given and valid. */
export function bodyEntryData(log: BodyLog): Pick<Entry, 'bodyStates' | 'body' | 'sleepHours' | 'sleepQuality' | 'energy'> {
  return {
    bodyStates: [...new Set(log.states)],
    body: cleanMarks(log.marks),
    ...cleanBodyLog({ energy: log.energy, sleepHours: log.sleepHours, sleepQuality: log.sleepQuality }),
  };
}

/** A body record is worth saving once it holds anything. */
export function bodyLogged(log: BodyLog): boolean {
  const d = bodyEntryData(log);
  return d.bodyStates.length > 0 || d.body.length > 0 || d.sleepHours !== undefined || d.sleepQuality !== undefined || d.energy !== undefined;
}
