import { INTENSITY_DEFAULT } from '../domain/entry';
import { cleanEnv, type EnvChip } from '../domain/compass';
import { cleanSources, type Source } from '../domain/sources';
import {
  emptyContext,
  offeredKinds,
  pour,
  pourable,
  RECORD_KINDS,
  canConfirm,
  chooseArea,
  chooseSource,
  type ComposerContext,
  type DropRef,
  type MenuKind,
  type Poured,
  type RecordKind,
  type SourceId,
} from '../domain/composer';
import { cleanRatings, dayKeyOf, type DayArea, type DayRating } from '../domain/day';
import { emptyPeopleLog, type PeopleLog, type PeopleStep } from '../domain/people';
import type { PhraseRef } from '../domain/phrase-match';
import { RELATIONSHIP_NEEDS_MAX, type RelationshipNeed } from '../domain/share';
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
import { newHref, routeHref } from './routes';
import { dock, markOpened } from './dock-state.svelte';
import { featureOn } from './profile-state.svelte';
import { activeId, isGuest } from './session.svelte';
import { conceptLab, currentStage, field, gfx } from './stage.svelte';
import { type Lab } from '../gfx/color';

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
  /** The diary sheet was asked for (the quick menu); the composer opens it and clears this. */
  askDiary: boolean;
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
  /** The day being rated: its date, its digits so far, the area whose note is open. */
  day: DayState;
  /** The family or around record being written; `picking` shows the feeling picker in its place. */
  people: PeopleLog & { picking: boolean; step: PeopleStep };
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
  askDiary: false,
  context: emptyContext(),
  panel: null,
  search: 'questions',
  found: [],
  filter: [],
  day: emptyDay(''),
  people: { ...emptyPeopleLog(), picking: false, step: 'who' as PeopleStep },
  partner: { ...emptyPartnerLog(), picking: false, step: 'miss' as PartnerStep },
  intimate: emptyIntimateLog(),
  screen: { vw: 0, vh: 0, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
});

/** The record types this composer offers. */
export const kindsOffered = (): readonly RecordKind[] =>
  offeredKinds(dock.kids, composer.sandbox, isGuest(), featureOn('sex'), featureOn('partner'));

/**
 * The personal diary is not a record type: its bead ends the kind row and opens a sheet of
 * its own. Never for kids, guests or the sandbox.
 */
export const diaryOffered = (): boolean => featureOn('diary') && !dock.kids && !composer.sandbox && !isGuest();

const layout = $derived(
  composerLayout(
    composer.screen.vw,
    composer.screen.vh,
    gfx.params.radius,
    composer.screen.safe,
    kindsOffered().length + (diaryOffered() ? 1 : 0),
  ),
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
  day: emptyDay(dayKeyOf(Date.now())),
  people: { ...emptyPeopleLog(), picking: false, step: 'who' as PeopleStep },
  partner: { ...emptyPartnerLog(), picking: false, step: 'miss' as PartnerStep },
  intimate: emptyIntimateLog(),
});

/**
 * The finder docked at the bottom of home: the filter toggles and the search field on one
 * sheet, acting on the drops above. `mode` is the bead that opened it and where the focus goes.
 */
export const finder = $state<{ mode: 'filter' | 'search' | null; filter: FilterId[] }>({ mode: null, filter: [] });

/** Opens the finder on its toggles or its field; the pressed bead closes it, the other bead moves the focus and keeps the choice. */
export function toggleFinder(mode: 'filter' | 'search'): void {
  if (finder.mode === null) finder.filter = [];
  finder.mode = finder.mode === mode ? null : mode;
}

/** A feeling found on home waits here as a drill path; the home drill takes it over and marks it. */
export const homeDrill = $state<{ path: string[] | null }>({ path: null });

/** Closes the finder and marks the found feeling on the home drill, its children shown in place. */
export function drillFound(path: string[]): void {
  finder.mode = null;
  homeDrill.path = path;
}

/** A found feeling is marked in the picker, the other found feelings beside it; the composer is already open. */
export function placeFound(ids: string[]): void {
  if (composer.kind === 'partner') composer.partner.picking = true;
  else if (composer.kind === 'people') composer.people.picking = true;
  else composer.kind = 'mind';
  composer.filter = [];
  composer.found = ids;
  mark({ kind: 'concept', id: ids[0]! });
}

/** A relationship need opens the partner record with it in "what I miss"; a general need opens the people record with it. */
export function placeNeed(r: PhraseRef): void {
  if (r.kind === 'relneed') {
    const id = r.id as RelationshipNeed;
    const miss = composer.partner.miss;
    Object.assign(composer.partner, {
      picking: false,
      step: 'miss',
      miss: miss.includes(id) || miss.length >= RELATIONSHIP_NEEDS_MAX ? miss : [...miss, id],
    });
    composer.kind = 'partner';
  } else {
    const needs = composer.people.needs;
    Object.assign(composer.people, { picking: false, step: 'needs', needs: needs.includes(r.id) ? needs : [...needs, r.id] });
    composer.kind = 'people';
  }
  mark(null);
}

/** Opens the composer over the current view; the view's pools are veiled until it closes. */
export const openComposer = (): void => open(false);

/** Opens the composer on a record kind (or its diary sheet), as a pill of Misty's quick menu does. */
export function openComposerOn(kind: MenuKind): void {
  open(false, kind === 'diary' || kind === 'mind' ? '' : kind);
  if (kind === 'diary') composer.askDiary = true;
  else composer.kind = kind;
}

/** Opens the composer straight in its search panel, on the questions or the filter. */
export function openSearch(mode: SearchMode): void {
  open(false);
  Object.assign(composer, { panel: 'search', search: mode });
}

/** Opens the composer on the day record of the date, to rate it again. */
export function openDayRecord(key: string): void {
  open(false, 'day');
  composer.kind = 'day';
  void openDay(key);
}

/** Opens the composer in the sandbox mode: it never saves. */
export const openSandbox = (): void => open(true);

/** The composer's page is `#/new`: true when the opening pushed that history entry, so closing can step back to where it came from. */
let pushed = false;

/** Opens the composer; outside the sandbox that is the route `#/new[/kind]`, which the open state follows. */
function open(sandbox: boolean, kind = ''): void {
  if (composer.open) return;
  finder.mode = null;
  markOpened();
  field.veil();
  Object.assign(composer, { ...fresh(), open: true, sandbox });
  if (!sandbox && currentRoute() !== 'new') {
    pushed = true;
    location.hash = newHref(kind);
  }
}

/** Resets the composer to closed; the route is already elsewhere (or the sandbox leaves its view). */
function shut(): void {
  const leave = composer.sandbox && currentRoute() === 'sandbox';
  Object.assign(composer, { ...fresh(), open: false, sandbox: false });
  pushed = false;
  if (leave) openRoute('');
  field.unveil();
}

/** Closes the composer; nothing poured is kept. On `#/new` that steps back to the route it was opened from (home when the page was loaded directly). */
export function closeComposer(): void {
  if (!composer.open) return;
  if (currentRoute() !== 'new') return shut();
  if (pushed) history.back();
  else location.replace(routeHref(''));
}

/** The route changed: `#/new` opens the composer (a direct load, forward), any other route closes it. */
export function syncComposerRoute(route: string, kind: string): void {
  if (route === 'new') {
    if (kind === 'body') return location.replace(routeHref('body'));
    if (composer.open) return;
    open(false);
    if ((RECORD_KINDS as readonly string[]).includes(kind)) composer.kind = kind as RecordKind;
  } else if (composer.open && !composer.sandbox) shut();
}

/** Marks a drop (null: back to the start ring) at the default strength. */
export function mark(ref: DropRef | null): void {
  composer.marked = ref;
  composer.intensity = INTENSITY_DEFAULT;
}

/** Body and need states have no family: a pale, cool water. */
const BODY_LAB: Lab = [0.82, -0.01, -0.03];

/** A drop's pool color: its feeling, or the body water. */
export function dropLab(ref: DropRef): Lab {
  if (ref.kind === 'concept') return conceptLab(ref.id);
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
      composer.context.note = saved?.note ?? '';
    }
    // The private sex rating rejoins the plain ones only while the profile is open.
    const sex = featureOn('sex') ? await getDaySex(db, activeId(), key).catch(() => undefined) : undefined;
    const ratings = cleanRatings([...(saved?.ratings ?? []), ...(sex ? [sex] : [])]);
    if (composer.day.key === key && !composer.day.ratings.length) composer.day.ratings = ratings;
  } catch {
    // Storage unavailable: the day starts empty.
  }
}
