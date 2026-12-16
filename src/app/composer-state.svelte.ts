import { INTENSITY_DEFAULT } from '../domain/entry';
import { cleanEnv, type EnvChip } from '../domain/compass';
import { cleanSources, type Source } from '../domain/sources';
import {
  emptyBodyLog,
  emptyContext,
  offeredKinds,
  pour,
  pourable,
  RECORD_KINDS,
  canConfirm,
  chooseArea,
  chooseSource,
  type BodyLog,
  type BodyStep,
  type ComposerContext,
  type DropRef,
  type Poured,
  type RecordKind,
  type SourceId,
} from '../domain/composer';
import { cleanRatings, dayKeyOf, type DayArea, type DayRating } from '../domain/day';
import { emptyCircleLog, type CircleLog, type CircleStep } from '../domain/people';
import { emptyIntimateLog, type IntimateLog } from '../domain/intimate';
import { emptyPartnerLog, type PartnerLog, type PartnerStep } from '../domain/partner';
import type { AreaId, PlaceId } from '../domain/area';
import type { FilterId } from '../domain/filter';
import { getDb } from '../data/db';
import { getAnchorSkips } from '../data/anchors';
import { restingRows, type AnchorRow } from '../domain/anchors';
import { getDay } from '../data/entries';
import { getDaySex } from '../data/daysex';
import { composerLayout, type ComposerLayout } from './composer-math';
import type { Insets } from './dock-math';
import { currentRoute, openRoute } from './router.svelte';
import { dock, markOpened } from './dock-state.svelte';
import { featureOn } from './profile-state.svelte';
import { activeId, isGuest } from './session.svelte';
import { conceptLab, currentStage, field, gfx } from './stage.svelte';
import { familyLab, type Lab } from '../gfx/color';

/** The search panel's two ways to a feeling. */
export type SearchMode = 'questions' | 'filter';

/** The composer's reactive state (plans 44, 52); its layers live in `domain/composer`, its geometry in `composer-math`. */
export const composer = $state<{
  open: boolean;
  /** A sandbox composer never saves: confirm shows what the poured feelings mean. */
  sandbox: boolean;
  /** The record type being written. */
  kind: RecordKind;
  /** The marked drop in the picker's first row, null on the start ring. */
  marked: DropRef | null;
  /** The strength the marked drop would pour at, 1-5. */
  intensity: number;
  poured: Poured[];
  /** The entry is saved and its optional steps show: Misty is back home. */
  after: boolean;
  /** Where it comes from, where I am, body and note, chosen with the context drops. */
  context: ComposerContext;
  /** The overlay that is open over the picker. */
  panel: 'body' | 'note' | 'search' | 'meaning' | null;
  /** The search panel's tab when it opens. */
  search: SearchMode;
  /** Feelings the search found; the picker shows only these while any. */
  found: string[];
  /** The filter chips chosen in the search panel. */
  filter: FilterId[];
  /** The body record being written, and the question Misty asks about it. */
  body: BodyLog;
  bodyStep: BodyStep;
  /** The day being rated: its date, its digits so far, the area whose note is open. */
  day: DayState;
  /** The family or around record being written; `picking` shows the feeling picker in its place. */
  circle: CircleLog & { picking: boolean; step: CircleStep };
  /** The partner record being written; `picking` shows the feeling picker in its place. */
  partner: PartnerLog & { picking: boolean; step: PartnerStep };
  /** The intimate record being written. */
  intimate: IntimateLog;
  /** The screen Misty lives on, as the dock measures it. */
  screen: { vw: number; vh: number; safe: Insets };
}>({
  open: false,
  sandbox: false,
  kind: RECORD_KINDS[0],
  marked: null,
  intensity: INTENSITY_DEFAULT,
  poured: [],
  after: false,
  context: emptyContext(),
  panel: null,
  search: 'questions',
  found: [],
  filter: [],
  body: emptyBodyLog(),
  bodyStep: 'energy',
  day: emptyDay(''),
  circle: { ...emptyCircleLog(), picking: false, step: 'who' as CircleStep },
  partner: { ...emptyPartnerLog(), picking: false, step: 'miss' as PartnerStep },
  intimate: emptyIntimateLog(),
  screen: { vw: 0, vh: 0, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
});

/** The record types this composer offers. */
export const kindsOffered = (): readonly RecordKind[] =>
  offeredKinds(dock.kids, composer.sandbox, isGuest(), featureOn('sex'));

const layout = $derived(
  composerLayout(composer.screen.vw, composer.screen.vh, gfx.params.radius, composer.screen.safe, kindsOffered().length),
);

/** Where Misty, his bubble, the picker and the controls sit while the composer is open. */
export const composerGeometry = (): ComposerLayout => layout;

/** Misty sits in the talk position and takes pours. */
export const composing = (): boolean => composer.open && !composer.after;

/** The day being rated: its date, its digits, the area whose note is open, and the anchor rows. */
export interface DayState {
  key: string;
  ratings: DayRating[];
  note: DayArea | null;
  anchor: string;
  wins: string[];
  gratitude: string[];
  /** What gave (+) or took (-) energy that day. */
  sources: Source[];
  /** The environment chips of the day. */
  env: EnvChip[];
  /** Rows the person finished or skipped in this sitting, and the ones that rest after repeated skips. */
  done: AnchorRow[];
  skipped: AnchorRow[];
  resting: AnchorRow[];
}

function emptyDay(key: string): DayState {
  return { key, ratings: [], note: null, anchor: '', wins: [], gratitude: [], sources: [], env: [], done: [], skipped: [], resting: [] };
}

const fresh = () => ({
  kind: RECORD_KINDS[0] as RecordKind,
  marked: null,
  intensity: INTENSITY_DEFAULT,
  poured: [],
  after: false,
  context: emptyContext(),
  panel: null,
  search: 'questions' as SearchMode,
  found: [],
  filter: [],
  body: emptyBodyLog(),
  bodyStep: 'energy' as BodyStep,
  day: emptyDay(dayKeyOf(Date.now())),
  circle: { ...emptyCircleLog(), picking: false, step: 'who' as CircleStep },
  partner: { ...emptyPartnerLog(), picking: false, step: 'miss' as PartnerStep },
  intimate: emptyIntimateLog(),
});

/** Opens the composer over the current view; the view's pools are veiled until it closes. */
export const openComposer = (): void => open(false);

/** Opens the composer straight in its search panel, on the questions or the filter. */
export function openSearch(mode: SearchMode): void {
  open(false);
  Object.assign(composer, { panel: 'search', search: mode });
}

/** Opens the composer on the day record of the date, to rate it again. */
export function openDayRecord(key: string): void {
  open(false);
  composer.kind = 'day';
  void openDay(key);
}

/** Opens the composer in the sandbox mode: it never saves. */
export const openSandbox = (): void => open(true);

function open(sandbox: boolean): void {
  if (composer.open) return;
  markOpened();
  field.veil();
  Object.assign(composer, { ...fresh(), open: true, sandbox });
}

/** Closes the composer; nothing poured is kept. Closing the sandbox leaves its view. */
export function closeComposer(): void {
  if (!composer.open) return;
  const leave = composer.sandbox && currentRoute() === 'sandbox';
  Object.assign(composer, { ...fresh(), open: false, sandbox: false });
  if (leave) openRoute('');
  field.unveil();
}

/** Marks a drop (null: back to the start ring) at the default strength. */
export function mark(ref: DropRef | null): void {
  composer.marked = ref;
  composer.intensity = INTENSITY_DEFAULT;
}

/** Body and need states have no family: a pale, cool water. */
const BODY_LAB: Lab = [0.82, -0.01, -0.03];

/** A drop's pool color: its family, its feeling, or the body water. */
export function dropLab(ref: DropRef): Lab {
  if (ref.kind === 'concept') return conceptLab(ref.id);
  if (ref.kind === 'section' && ref.id !== 'body') return familyLab(ref.id);
  return [...BODY_LAB];
}

/** Toggles a life area of the entry. */
export function pickArea(id: AreaId): void {
  composer.context = chooseArea(composer.context, id, dock.kids ? 'kid' : 'adult');
}

/** Answers "where does it come from?"; `around` asks which part of it, any other answer is the whole answer. */
export function pickSource(id: SourceId): void {
  if (id === 'around') return mark({ kind: 'source', id });
  composer.context = chooseSource(composer.context, id);
  mark(null);
}

/** Sets the place, or clears it when it is the one already set. */
export function choosePlace(id: PlaceId): void {
  composer.context.place = composer.context.place === id ? null : id;
}

/** The marked feeling pours into Misty and the ring starts over; false when nothing pourable is marked. */
export function pourMarked(): boolean {
  const ref = composer.marked;
  if (!ref || !pourable(ref)) return false;
  const first = !canConfirm(composer.poured);
  composer.poured = pour(composer.poured, ref, composer.intensity);
  currentStage()?.pour(layout.marked.x, layout.marked.y, dropLab(ref));
  // After the first feeling Misty asks where it comes from; the sandbox has no context.
  const ask = first && canConfirm(composer.poured) && !composer.sandbox && !composer.context.source && composer.kind === 'mind';
  mark(ask ? { kind: 'context', id: 'source' } : null);
  return true;
}

/** Opens the day record of the date: its saved digits when it was rated, else an empty day. */
export async function openDay(key: string): Promise<void> {
  composer.day = emptyDay(key);
  try {
    const db = await getDb();
    const saved = await getDay(db, activeId(), key);
    if (composer.day.key === key) {
      const resting = restingRows(await getAnchorSkips(db, activeId()), dayKeyOf(Date.now()));
      const texts = { anchor: saved?.anchor ?? '', wins: saved?.wins ?? [], gratitude: saved?.gratitude ?? [] };
      Object.assign(composer.day, texts, { resting, sources: cleanSources(saved?.sources), env: cleanEnv(saved?.env) });
    }
    // The private sex rating rejoins the plain ones only while the profile is open.
    const sex = featureOn('sex') ? await getDaySex(db, activeId(), key).catch(() => undefined) : undefined;
    const ratings = cleanRatings([...(saved?.ratings ?? []), ...(sex ? [sex] : [])]);
    if (composer.day.key === key && !composer.day.ratings.length) composer.day.ratings = ratings;
  } catch {
    // Storage unavailable: the day starts empty.
  }
}
