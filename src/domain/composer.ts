import { KID_AREAS, PLACES, type AreaId, type PlaceId } from './area';
import { cleanMarks, type BodyMark } from './body';
import { clampIntensity, cleanBodyLog, INTENSITY_DEFAULT, NOTE_MAX, type Entry, type Feeling } from './entry';
import { ancestorsOf, basicIds, drillChildren, model as defaultModel, similarOf, tierOf, visibleTo, type Model } from './model';

/**
 * The composer's layers (plan 44): the eight basic feelings unfold into finer ones, the
 * body section into body and need states, and each marked feeling keeps a few correction
 * drops beside it. Pure: the view only renders a `Layer` and calls these functions.
 */

/** A drop the composer shows: the body and needs section, a feeling, or a body or need state. */
export type DropRef =
  | { kind: 'section'; id: 'body' }
  | { kind: 'concept'; id: string }
  | { kind: 'body'; id: string }
  | { kind: 'context'; id: ContextId }
  | { kind: 'source'; id: SourceId }
  | { kind: 'area'; id: AreaId }
  | { kind: 'place'; id: PlaceId };

/**
 * The context drops that join the start ring once a feeling is poured (plans 45, 53):
 * `source` and `place` open choices, `body` and `note` open an overlay.
 */
export const CONTEXT_IDS = ['source', 'place', 'body', 'note'] as const;
export type ContextId = (typeof CONTEXT_IDS)[number];

/** Misty's answers to "where does it come from?"; `around` asks a second time, which part of it. */
export const SOURCES = ['body', 'partner', 'family', 'around', 'day', 'unknown'] as const;
export type SourceId = (typeof SOURCES)[number];

/** The life areas a source sets on the entry. */
const SOURCE_AREAS: Record<Exclude<SourceId, 'around'>, AreaId[]> = {
  body: ['health'],
  partner: ['partner'],
  family: ['family'],
  day: ['health'],
  unknown: ['unknown'],
};

/** The second bubble behind `around`: any of these, together. */
export const AROUND_AREAS = ['work', 'friends', 'community'] as const satisfies readonly AreaId[];
const isAround = (id: AreaId): boolean => (AROUND_AREAS as readonly AreaId[]).includes(id);

/** The entry's optional context, chosen in the composer; `source` is the answer the areas came from. */
export interface ComposerContext {
  source: SourceId | null;
  areas: AreaId[];
  place: PlaceId | null;
  body: BodyMark[];
  note: string;
}

export const emptyContext = (): ComposerContext => ({ source: null, areas: ['self'], place: null, body: [], note: '' });

/** One answer to "where does it come from?": it sets the areas; the same answer again clears it. */
export function chooseSource(ctx: ComposerContext, id: Exclude<SourceId, 'around'>): ComposerContext {
  return ctx.source === id ? { ...ctx, source: null, areas: ['self'] } : { ...ctx, source: id, areas: [...SOURCE_AREAS[id]] };
}

/** The areas after a tap: the untouched default `self` gives way to the first other choice, and never ends up empty. */
export function toggleArea(areas: readonly AreaId[], id: AreaId): AreaId[] {
  if (areas.length === 1 && areas[0] === 'self' && id !== 'self') return [id];
  const next = areas.includes(id) ? areas.filter((a) => a !== id) : [...areas, id];
  return next.length ? next : ['self'];
}

/**
 * Toggles an area. A child's areas toggle freely; an adult picks one behind `around`,
 * which makes `around` the source and keeps only around areas, back to no answer when
 * the last one goes.
 */
export function chooseArea(ctx: ComposerContext, id: AreaId, aud: Audience): ComposerContext {
  if (aud === 'kid' || !isAround(id)) return { ...ctx, areas: toggleArea(ctx.areas, id) };
  const from = ctx.source === 'around' ? ctx.areas : [];
  const next = from.includes(id) ? from.filter((a) => a !== id) : [...from, id];
  return next.length ? { ...ctx, source: 'around', areas: next } : { ...ctx, source: null, areas: ['self'] };
}

export interface LayerOptions {
  /** A feeling is poured: the context drops join the start ring. */
  context?: boolean;
  /** Feelings the search found: the arc shows only these, and a marked one keeps the rest beside it. */
  found?: readonly string[];
  /** The way-out feeling of the latest negative entry: it leads the first layer (`wayOutOf`). */
  wayOut?: string | null;
}

const contextDrop = (id: ContextId): DropRef => ({ kind: 'context', id });
const area = (a: AreaId): DropRef => ({ kind: 'area', id: a });

/** What a context or source drop opens: answers or places as choices; body and note open an overlay instead. */
function contextChoices(ref: DropRef, aud: Audience): DropRef[] {
  if (ref.kind === 'source') return ref.id === 'around' ? AROUND_AREAS.map(area) : [];
  if (ref.kind !== 'context') return [];
  if (ref.id === 'place') return PLACES.map((p): DropRef => ({ kind: 'place', id: p }));
  if (ref.id !== 'source') return [];
  // A child answers with its own words for the areas.
  if (aud === 'kid') return KID_AREAS.map(area);
  return SOURCES.map((s): DropRef => ({ kind: 'source', id: s }));
}

export type Audience = 'adult' | 'kid';

export interface Layer {
  /** The drop beside Misty, or null on the start ring. */
  marked: DropRef | null;
  /** The drops on the wide arc: what the marked drop unfolds into, or its siblings for a leaf. */
  choices: DropRef[];
  /** Faint drops at the edges of the arc: similar feelings of a feeling. */
  corrections: DropRef[];
}

export interface Poured {
  ref: DropRef;
  /** 1-5; body states keep the default, the entry stores only their ids. */
  intensity: number;
}

const BODY: DropRef = { kind: 'section', id: 'body' };
const concept = (id: string): DropRef => ({ kind: 'concept', id });

export const sameDrop = (a: DropRef | null, b: DropRef | null): boolean =>
  !!a && !!b && a.kind === b.kind && a.id === b.id;

/** A child sees the basic and middle feelings only. */
const visible = (aud: Audience, m: Model) => (id: string): boolean => visibleTo(id, aud, m);

/** The first layer: the eight basic feelings, and for an adult the body and needs beside them. */
export function startDrops(aud: Audience, m: Model = defaultModel): DropRef[] {
  const basic = basicIds(aud, m).map(concept);
  return aud === 'kid' ? basic : [...basic, BODY];
}

/** The drops a marked drop unfolds into; empty for a leaf. */
export function childrenDrops(ref: DropRef, aud: Audience, m: Model = defaultModel): DropRef[] {
  if (ref.kind === 'section') return aud === 'kid' ? [] : m.bodyStates.map((b): DropRef => ({ kind: 'body', id: b.id }));
  return ref.kind === 'concept' ? drillChildren(ref.id, aud, m).map(concept) : [];
}

/** One layer up: a feeling's parent feeling, a body state's section; null at the top. */
export function parentDrop(ref: DropRef, aud: Audience, m: Model = defaultModel): DropRef | null {
  if (ref.kind === 'section' || ref.kind === 'context') return null;
  if (ref.kind === 'source') return contextDrop('source');
  if (ref.kind === 'area') return aud === 'kid' ? contextDrop('source') : { kind: 'source', id: 'around' };
  if (ref.kind === 'place') return contextDrop('place');
  if (ref.kind === 'body') return BODY;
  const up = ancestorsOf(ref.id, m)[0];
  // The basic feelings, a child's surprise among them, sit on the first layer itself.
  return up === undefined || tierOf(ref.id, aud, m) === 'basic' ? null : concept(up);
}

function correctionsOf(ref: DropRef, aud: Audience, m: Model): DropRef[] {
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
    const context = !marked && opts.context ? CONTEXT_IDS.map(contextDrop) : [];
    return { marked, choices: [...found.filter((d) => !sameDrop(d, marked)), ...context], corrections: [] };
  }
  if (!marked) {
    const context = opts.context ? CONTEXT_IDS.map(contextDrop) : [];
    const way = opts.wayOut ? concept(opts.wayOut) : null;
    const start = startDrops(aud, m).filter((d) => !sameDrop(d, way));
    return { marked: null, choices: [...(way ? [way] : []), ...start, ...context], corrections: [] };
  }
  if (marked.kind === 'context' || marked.kind === 'source') return { marked, choices: contextChoices(marked, aud), corrections: [] };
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

/**
 * The record types the composer offers, in row order. `partner` and `intimate` are private
 * records, not entries: they live sealed in the private store.
 */
export const RECORD_KINDS = ['mind', 'body', 'partner', 'people', 'day', 'intimate'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/** What a profile may record: kid views and the sandbox write feelings only, `partner` needs the partner switch, `intimate` needs "record sex". */
export const offeredKinds = (kid: boolean, sandbox: boolean, guest: boolean, sex: boolean, partner: boolean): readonly RecordKind[] =>
  kid || sandbox
    ? RECORD_KINDS.slice(0, 1)
    : RECORD_KINDS.filter((k) => (k === 'partner' ? !guest && partner : k === 'intimate' ? !guest && sex : true));

/** A line of Misty's quick menu: a record kind, or the personal diary. */
export type MenuKind = RecordKind | 'diary' | 'cycle';

/** The order of the quick menu (`.specify/home-and-records.md`). */
const MENU_ORDER: readonly MenuKind[] = ['mind', 'body', 'people', 'day', 'diary', 'partner', 'intimate', 'cycle'];

/** What Misty's quick menu lists: the record kinds offered, the diary and the cycle log where they are on, a child only feeling and body. */
export const menuKinds = (kid: boolean, sandbox: boolean, guest: boolean, sex: boolean, partner: boolean, diary: boolean, cycle: boolean): readonly MenuKind[] => {
  if (kid) return ['mind', 'body'];
  const offered: readonly MenuKind[] = offeredKinds(kid, sandbox, guest, sex, partner);
  return MENU_ORDER.filter((k) => (k === 'diary' ? diary && !sandbox && !guest : k === 'cycle' ? cycle && !sandbox && !guest : offered.includes(k)));
};

/** A body record being written; 0 and null mean "not given". */
export interface BodyLog {
  energy: number;
  sleepHours: number | null;
  sleepQuality: number;
  marks: BodyMark[];
  states: string[];
  note: string;
}

export const emptyBodyLog = (): BodyLog => ({ energy: 0, sleepHours: null, sleepQuality: 0, marks: [], states: [], note: '' });

/** The body record's fields of an entry: only what was given and valid. */
export function bodyEntryData(log: BodyLog): Pick<Entry, 'bodyStates' | 'body' | 'sleepHours' | 'sleepQuality' | 'energy'> & { note?: string } {
  const note = log.note.trim().slice(0, NOTE_MAX);
  return {
    bodyStates: [...new Set(log.states)],
    body: cleanMarks(log.marks),
    ...(note ? { note } : {}),
    ...cleanBodyLog({ energy: log.energy, sleepHours: log.sleepHours, sleepQuality: log.sleepQuality }),
  };
}

/** A body record is worth saving once it holds anything. */
export function bodyLogged(log: BodyLog): boolean {
  const d = bodyEntryData(log);
  return d.bodyStates.length > 0 || d.note !== undefined || d.body.length > 0 || d.sleepHours !== undefined || d.sleepQuality !== undefined || d.energy !== undefined;
}
