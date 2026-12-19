import { getDb } from '../data/db';
import { saveCycleDay } from '../data/cycle';
import { saveDaySex } from '../data/daysex';
import type { CycleDay } from '../domain/cycle';
import { saveIntimate } from '../data/intimate';
import { savePartner } from '../data/partner';
import { deletePrivate } from '../data/private-store';
import { intimateEntry, type IntimateEntry } from '../domain/intimate';
import { partnerEntry, type PartnerEntry } from '../domain/partner';
import { saveRecord, setEntryDeleted } from '../data/entries';
import { bodyEntryData, type BodyLog } from '../domain/composer';
import { dayRecord, SEX_AREA, type DayRating } from '../domain/day';
import { cleanAnchorRows, cleanNote, moodOf, type Entry, type Feeling } from '../domain/entry';
import { ANCHOR_ROWS, recordSkips, type AnchorRow } from '../domain/anchors';
import { getAnchorSkips, saveAnchorSkips } from '../data/anchors';
import { cleanAtmosphere, type PeopleLog } from '../domain/people';
import { cleanNeeds } from '../domain/share';
import { cleanEnv, type EnvChip } from '../domain/compass';
import { cleanSources, type Source } from '../domain/sources';
import { dock } from './dock-state.svelte';
import { featureOn } from './profile-state.svelte';
import { t } from './i18n.svelte';
import { saveRewarded } from './reward-state.svelte';
import { activeId } from './session.svelte';
import { showToast } from './toast-state.svelte';

/**
 * Saves a body record: no feeling, so the drop's mood and the rewards stay as they
 * are. Body records are private. Throws when the save fails.
 */
export async function logBody(log: BodyLog): Promise<Entry> {
  const entry: Entry = {
    id: crypto.randomUUID(),
    profileId: activeId(),
    kind: 'body',
    time: Date.now(),
    feelings: [],
    tag: '',
    note: '',
    shareLevel: 'private',
    ...bodyEntryData(log),
  };
  const db = await getDb();
  await saveRecord(db, entry);
  showToast({
    message: t('log.body'),
    undo: {
      label: t('toast.undo'),
      run: async () => {
        dock.mood = await setEntryDeleted(db, entry.id, true);
      },
    },
  });
  return entry;
}

/**
 * Saves a people record: private, with the atmosphere scales, the needs and any
 * feelings. With feelings it counts like a mind entry (reward, drop mood), without them the
 * drop stays as it is. Throws when the save fails.
 */
export async function logPeople(log: PeopleLog, feelings: Feeling[], note = ''): Promise<Entry> {
  const atmosphere = cleanAtmosphere(log.atmosphere);
  const needs = cleanNeeds(log.needs);
  const entry: Entry = {
    id: crypto.randomUUID(),
    profileId: activeId(),
    kind: 'people',
    time: Date.now(),
    feelings,
    bodyStates: [],
    body: [],
    tag: '',
    note: cleanNote(note),
    shareLevel: 'private',
    ...(log.groupId ? { groupId: log.groupId } : {}),
    ...(log.groupId && log.personId ? { personId: log.personId } : {}),
    ...(Object.keys(atmosphere).length ? { atmosphere } : {}),
    ...(needs.length ? { needs } : {}),
  };
  const db = await getDb();
  const mood = moodOf(feelings);
  if (mood) {
    await saveRewarded(db, entry, mood);
    dock.mood = mood;
  } else {
    await saveRecord(db, entry);
  }
  showToast({
    message: t('log.people'),
    undo: {
      label: t('toast.undo'),
      run: async () => {
        dock.mood = await setEntryDeleted(db, entry.id, true);
      },
    },
  });
  return entry;
}

/**
 * Saves the day record of a date; saving the same date again replaces it, so there is
 * no undo (it would take the earlier rating with it). Throws when the save fails.
 */
export async function logDay(
  day: string,
  ratings: readonly DayRating[],
  rows: { anchor: string; wins: readonly string[]; gratitude: readonly string[]; skipped: readonly AnchorRow[] },
  sources: readonly Source[] = [],
  env: readonly EnvChip[] = [],
  note = '',
): Promise<Entry> {
  const db = await getDb();
  // The sex rating is private: it is stored sealed apart from the plain day record.
  const sex = ratings.find((r) => r.area === SEX_AREA);
  if (sex || featureOn('sex')) await saveDaySex(db, activeId(), day, sex);
  const texts = cleanAnchorRows(rows);
  const entry = { ...dayRecord(activeId(), day, ratings.filter((r) => r.area !== SEX_AREA), Date.now()), ...texts, note: cleanNote(note) };
  const kept = featureOn('sources') ? cleanSources(sources) : [];
  if (kept.length) entry.sources = kept;
  const chips = featureOn('environment') ? cleanEnv(env) : [];
  if (chips.length) entry.env = chips;
  await saveRecord(db, entry);
  if (featureOn('anchors')) {
    const answered = ANCHOR_ROWS.filter((r) => !!texts[r]);
    const skips = recordSkips(await getAnchorSkips(db, activeId()), day, rows.skipped, answered);
    await saveAnchorSkips(db, activeId(), skips).catch(() => undefined);
  }
  showToast({ message: t('log.day'), undo: null });
  return entry;
}

/** Undo of a private record: it has no entry row, so the record itself goes. */
const undoPrivate = (id: string) => ({
  label: t('toast.undo'),
  run: async () => deletePrivate(await getDb(), id),
});

/**
 * Saves a partner record: private, sealed with the profile key, no reward and no drop mood.
 * Throws when the save fails or the profile is locked.
 */
export async function logPartner(log: {
  miss: readonly unknown[];
  give: readonly unknown[];
  atmosphere: number | null;
  feelings: readonly Feeling[];
  note?: unknown;
}): Promise<PartnerEntry> {
  const entry = partnerEntry(crypto.randomUUID(), Date.now(), log);
  await savePartner(await getDb(), activeId(), entry);
  showToast({ message: t('log.partner'), undo: undoPrivate(entry.id) });
  return entry;
}

/** Saves one cycle day: private, sealed with the profile key, no reward; saving a date again replaces it, so there is no undo. */
export async function logCycleDay(entry: CycleDay): Promise<void> {
  await saveCycleDay(await getDb(), activeId(), entry);
  showToast({ message: t('log.cycle'), undo: null });
}

/** Saves an intimate record: private, sealed with the profile key, no reward and no drop mood. */
export async function logIntimate(log: { desire?: unknown; activity?: unknown; satisfaction?: unknown; note?: unknown }): Promise<IntimateEntry> {
  const entry = intimateEntry(crypto.randomUUID(), Date.now(), log);
  await saveIntimate(await getDb(), activeId(), entry);
  showToast({ message: t('log.intimate'), undo: undoPrivate(entry.id) });
  return entry;
}
