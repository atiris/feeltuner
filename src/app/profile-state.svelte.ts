import { getDb } from '../data/db';
import { latestMood, listEntries } from '../data/entries';
import type { Entry } from '../domain/entry';
import { askFiner, finerAsked, type Growth } from '../domain/growth';
import * as store from '../data/profiles';
import { cleanValues, type ValueId } from '../domain/compass';
import { LOAD_AREAS, dayAreasOf, type DayArea } from '../domain/day';
import {
  GUEST_ID,
  OPT_IN_FEATURES,
  OWNER_ID,
  hasFeature,
  cleanNeedLines,
  modeSwitches,
  simpleSinceOf,
  nameTaken,
  switchNeedsOwnerPin,
  type ChildWriter,
  type Feature,
  type LockMinutes,
  type NeedCircle,
  type Profile,
  type ProfileMode,
} from '../domain/profile';
import type { ShareLevel } from '../domain/share';
import { cleanOwnTags } from '../domain/sources';
import { cleanQuestionSwitches, type QuestionLimits } from '../domain/questions';
import { dock } from './dock-state.svelte';
import { applyLangSetting, t, type LangSetting } from './i18n.svelte';
import { dropKey, holdKey } from '../data/private-store';
import { settleLock } from './lock-state.svelte';
import { session } from './session.svelte';

/** Every profile on the device except the guest. */
export const roster = $state<{ profiles: Profile[] }>({ profiles: [] });

async function refresh(): Promise<void> {
  roster.profiles = (await store.listProfiles(await getDb())).filter((p) => p.kind !== 'guest');
}

/**
 * Makes a profile the one in use: its language, level and drop mood take over the screen.
 * Only a key just unlocked for it stays in memory; with a PIN and no key it starts locked.
 */
async function activate(profile: Profile): Promise<void> {
  dropKey(profile.id);
  session.profile = profile;
  settleLock();
  await applyLangSetting(profile.language ?? 'auto');
  dock.mood = await latestMood(await getDb(), profile.id);
}

/** Loads the profiles and the one in use before the first paint. */
export async function initProfiles(): Promise<void> {
  try {
    const db = await getDb();
    await refresh();
    await activate(await store.getActiveProfile(db));
  } catch {
    // Storage unavailable (private mode): the unsaved owner stands.
    await applyLangSetting('auto');
  }
}

let writing: Promise<void> = Promise.resolve();

/**
 * Changes fields of the active profile, merged into its stored record (the PIN may be newer
 * than the session's copy). The profile is fixed before any wait, so a switch meanwhile
 * never carries the change to another profile, and a profile wiped meanwhile (a guest left) stays gone.
 */
function patchActive(patch: Partial<Profile>): Promise<void> {
  const own = { ...session.profile, ...patch };
  session.profile = own;
  // One write at a time: two quick taps would otherwise each read the old record and the later write drop the earlier patch.
  writing = writing.then(() => storePatch(own.id, patch));
  return writing;
}

async function storePatch(id: string, patch: Partial<Profile>): Promise<void> {
  try {
    const db = await getDb();
    const stored = await store.getProfile(db, id);
    if (!stored) return;
    await store.saveProfile(db, { ...stored, ...patch });
    await refresh();
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}

/** Growth counts from the moment the simple vocabulary goes on. */
const simpleSincePatch = (on: readonly Feature[]): Partial<Profile> =>
  on.includes('simpleVocab') && !featureOn('simpleVocab') ? { simpleSince: Date.now() } : {};

/** Presses Simple or Complex: writes that preset into the switches (`modeSwitches`), each still changeable in Fine-tuning. */
export const chooseMode = (mode: ProfileMode): Promise<void> => {
  const switches = modeSwitches(session.profile, mode);
  return patchActive({ mode, ...switches, ...simpleSincePatch(switches.on) });
};

/** The once-only Misty notice that every level of the vocabulary has grown. */
export const vocab = $state({ notice: false });

/**
 * Counts the finer feelings a just-saved entry of the active profile records while it uses
 * the simple vocabulary (`finerAsked`, `askFiner` in `growth.ts`), against the feelings it
 * recorded since that vocabulary went on.
 */
export async function countFinerPicks(entry: Entry): Promise<void> {
  const profile = session.profile;
  const asked = finerAsked(entry.feelings.map((f) => f.conceptId));
  if (entry.profileId !== profile.id || !hasFeature(profile, 'simpleVocab') || !asked.length) return;
  let recorded = 0;
  try {
    const entries = await listEntries(await getDb(), profile.id, { from: simpleSinceOf(profile) });
    recorded = entries.reduce((n, e) => n + e.feelings.length, 0);
  } catch {
    // Not stored: the requests alone count.
  }
  // A switch meanwhile never carries the request to another profile.
  if (session.profile.id !== profile.id) return;
  const before = session.profile.grown ?? [];
  const next = asked.reduce<Growth>((g, id) => askFiner(g, id, recorded), { finer: session.profile.finer ?? {}, grown: before });
  if (next.grown === 'all' && before !== 'all') vocab.notice = true;
  await patchActive(next);
}

export const chooseHue = (hue: number, paint: Profile['paint']): Promise<void> => patchActive({ hue, paint });

export const chooseShareDefault = (level: ShareLevel): Promise<void> => patchActive({ shareDefault: level });

/** Whether the active profile has a feature switched on. */
export const featureOn = (feature: Feature): boolean => hasFeature(session.profile, feature);

export const chooseFeature = (feature: Feature, on: boolean): Promise<void> => {
  const key = OPT_IN_FEATURES.includes(feature) ? 'on' : 'off';
  const rest = (session.profile[key] ?? []).filter((f) => f !== feature);
  const list = on === (key === 'on') ? [...rest, feature] : rest;
  const features = { [key]: list, ...(key === 'on' ? simpleSincePatch(list) : {}) };
  // Mental load comes with its two day areas, and goes with them.
  if (feature !== 'parking') return patchActive(features);
  const sex = featureOn('sex');
  const others = dayAreasOf(session.profile.dayAreas, sex).filter((a) => !LOAD_AREAS.includes(a));
  return patchActive({ ...features, dayAreas: dayAreasOf(on ? [...others, ...LOAD_AREAS] : others, sex) });
};

/** Switches a question game category on or off for the profile (Fine-tuning). */
export const chooseQuestionCategory = (category: string, on: boolean): Promise<void> =>
  patchActive({ questions: cleanQuestionSwitches({ ...session.profile.questions, [category]: on }) });

/** Remembers the partner question game's limits for the next game. */
export const chooseQuestionLimits = (limits: QuestionLimits): Promise<void> => patchActive({ questionLimits: { ...limits } });

/** Saves the lasting "what I need" lines of one circle (`cleanNeedLines`). */
export const chooseNeedLines = (circle: NeedCircle, lines: readonly string[]): Promise<void> =>
  patchActive({ needLines: cleanNeedLines({ ...session.profile.needLines, [circle]: lines }) });

/** Saves the values the weekly compass asks about (`cleanValues`). */
export const chooseValues = (values: readonly ValueId[]): Promise<void> => patchActive({ values: cleanValues(values) });

/** Saves the weekday of the weekly compass bead (0 Sunday to 6). */
export const chooseCompassDay = (day: number): Promise<void> => patchActive({ compassDay: day });

/** Saves the profile's own energy-source names (`cleanOwnTags`). */
export const chooseOwnTags = (names: readonly string[]): Promise<void> => patchActive({ ownTags: cleanOwnTags(names) });

/** Adds or removes an area of the day record; `overall` always stays. */
export const chooseDayArea = (area: DayArea, on: boolean): Promise<void> => {
  const sex = featureOn('sex');
  const rest = dayAreasOf(session.profile.dayAreas, sex).filter((a) => a !== area);
  return patchActive({ dayAreas: on ? dayAreasOf([...rest, area], sex) : rest });
};

export const chooseLanguage =async (setting: LangSetting): Promise<void> => {
  await applyLangSetting(setting);
  await patchActive({ language: setting });
};

/** Whether the profile switcher sheet is open. */
export const switcher = $state({ open: false });

/** Checks a PIN without switching anything (used before a PIN is removed). */
export async function verifyPin(id: string, pin: string): Promise<store.PinCheck> {
  return store.checkPin(await getDb(), id, pin);
}

/** When the PIN lockout of a profile ends (0: not locked). */
export async function pinLock(id: string): Promise<number> {
  return store.pinLockedUntil(await getDb(), id);
}

/** Whether switching from the profile in use to `target` asks for the owner's PIN (`switchNeedsOwnerPin`). */
export const switchAsksPin = (target: Profile): boolean => ownerHasPin() && switchNeedsOwnerPin(session.profile, target);

/** Switches profile, with the owner's PIN where the switch asks for it. Switching away from a guest ends guest mode. */
export async function switchProfile(id: string, pin = ''): Promise<store.PinCheck> {
  const db = await getDb();
  const check = await store.enterProfile(db, id, pin);
  if (check.ok) await activate(await store.getActiveProfile(db));
  return check;
}

/** Adds a child; null when the child would write alone and the owner has no PIN yet. */
export async function addChild(name: string, writer: ChildWriter, hue: number): Promise<Profile | null> {
  const child = await store.addChild(await getDb(), name, writer, hue);
  await refresh();
  return child;
}

/** Changes who writes a child's entries, with the owner's PIN. */
export async function setWriter(id: string, writer: ChildWriter, ownerPin: string): Promise<store.PinCheck> {
  const check = await store.setWriter(await getDb(), id, writer, ownerPin);
  await refresh();
  await reloadActive(id);
  return check;
}

/** Renames a profile; an empty name or one another profile has is refused. */
export async function renameProfile(id: string, name: string): Promise<void> {
  const db = await getDb();
  const stored = await store.getProfile(db, id);
  if (!stored || !name.trim() || nameTaken(roster.profiles, name, id)) return;
  await store.saveProfile(db, { ...stored, name: name.trim() });
  if (session.profile.id === id) session.profile = { ...session.profile, name: name.trim() };
  await refresh();
}

/** Removes a profile and everything it owns; the owner stays. */
export async function removeProfile(id: string): Promise<void> {
  if (id === OWNER_ID || id === GUEST_ID) return;
  const db = await getDb();
  await store.wipeProfile(db, id);
  await refresh();
}

/** The active profile as stored, so the session sees a PIN change. */
async function reloadActive(id: string): Promise<void> {
  const stored = await store.getProfile(await getDb(), id);
  if (stored && session.profile.id === id) {
    session.profile = stored;
    settleLock();
  }
}

/**
 * Sets a PIN; changing one passes the old one, and the profile's private records are
 * re-encrypted with the new key. The profile in use stays unlocked with it.
 */
export async function setPin(id: string, pin: string, oldPin?: string): Promise<boolean> {
  const key = await store.setPin(await getDb(), id, pin, oldPin);
  if (key && id === session.profile.id) holdKey(id, key);
  await refresh();
  await reloadActive(id);
  return key !== null;
}

/** Removes a PIN when `pin` is the current one; the private records become plain. */
export async function clearPin(id: string, pin: string): Promise<boolean> {
  const ok = await store.clearPin(await getDb(), id, pin);
  await refresh();
  await reloadActive(id);
  return ok;
}

export const chooseLockMinutes = (minutes: LockMinutes): Promise<void> => patchActive({ lockMinutes: minutes });

export const ownerHasPin = (): boolean => roster.profiles.some((p) => p.id === OWNER_ID && p.pin);

/** Starts guest mode; only the owner's PIN ends it, so it needs one (false without). */
export async function enterGuest(): Promise<boolean> {
  const guest = await store.startGuest(await getDb(), t('guest.demoEvent'));
  if (guest) await activate(guest);
  return guest !== null;
}
