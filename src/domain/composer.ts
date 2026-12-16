import { clampIntensity, INTENSITY_DEFAULT, type Feeling } from './entry';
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
  | { kind: 'body'; id: string };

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
  if (ref.kind === 'body') return [];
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
  if (ref.kind === 'section') return null;
  if (ref.kind === 'body') return section('body');
  const c = m.concepts.find((x) => x.id === ref.id);
  if (!c) return null;
  if (c.parent !== undefined) return concept(c.parent);
  // A child's top feelings sit on the start ring itself.
  return aud === 'kid' ? null : section(c.family);
}

function correctionsOf(ref: DropRef, aud: Audience, m: Model): DropRef[] {
  if (ref.kind === 'section') return aud === 'kid' ? [] : ringNeighbours(m, ref.id).map(section);
  if (ref.kind === 'body') return [];
  return similarOf(m, ref.id)
    .map((c) => c.id)
    .filter(visible(aud, m))
    .map(concept);
}

/** What the composer shows with `marked` beside Misty. A leaf keeps its siblings on the arc. */
export function layerOf(marked: DropRef | null, aud: Audience, m: Model = defaultModel): Layer {
  if (!marked) return { marked: null, choices: startDrops(aud, m), corrections: [] };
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
export const pourable = (ref: DropRef | null): boolean => !!ref && ref.kind !== 'section';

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
