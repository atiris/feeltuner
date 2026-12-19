import type { AreaId } from './area';
import type { DayArea } from './day';
import type { Entry, KeyEvent } from './entry';
import type { ShareLevel } from './share';
import type { ValueId } from './compass';
import type { DesiredState } from './desired';
import type { Grown } from './growth';
import type { QuestionLimits } from './questions';
import { cutText } from './entry';

/** One adult owns the device; children and a guest borrow it. */
export type ProfileKind = 'owner' | 'child' | 'guest';
/** Who writes a child's entries: the child alone, or a parent for the child. */
export type ChildWriter = 'child' | 'parent';
/** `core` shows the small kid-friendly set of feelings, `full` the whole model. */
export type ProfileLevel = 'core' | 'full';

/** Parts of the app a profile can switch off; each hides its own UI. */
export const FEATURES = ['sharing', 'areas', 'sex', 'family', 'sound', 'reminders', 'diary', 'anchors', 'sources', 'boundaries', 'parking', 'environment', 'compass', 'desired', 'partner', 'cycle'] as const;
export type Feature = (typeof FEATURES)[number];
/** Features that stay off until a profile switches them on (`Profile.on`); the rest are on until switched off. */
export const OPT_IN_FEATURES: readonly Feature[] = ['sex', 'parking', 'compass', 'cycle'];
/** Features kid mode never has, whatever the profile's switches say. */
export const ADULT_FEATURES: readonly Feature[] = ['diary', 'sex', 'boundaries', 'parking', 'compass', 'desired', 'partner', 'cycle'];

/** Whether a profile has a feature on; kid mode never has an adult feature. */
export const hasFeature = (p: Pick<Profile, 'on' | 'off'> & Partial<Pick<Profile, 'kind' | 'level'>>, feature: Feature): boolean => {
  if (ADULT_FEATURES.includes(feature) && p.kind && p.level && isKidMode({ kind: p.kind, level: p.level })) return false;
  return OPT_IN_FEATURES.includes(feature) ? !!p.on?.includes(feature) : !p.off?.includes(feature);
};

/** The circles a profile writes lasting boundaries for, up to `NEED_LINES_MAX` short lines each. */
export const NEED_CIRCLES = ['family', 'partner', 'around'] as const;
export type NeedCircle = (typeof NEED_CIRCLES)[number];
export const NEED_LINES_MAX = 5;
export const NEED_LINE_MAX = 120;

/** Valid stored lines per circle: trimmed, cut, no empty ones, nothing for an empty circle. */
export function cleanNeedLines(raw: unknown): Partial<Record<NeedCircle, string[]>> {
  const out: Partial<Record<NeedCircle, string[]>> = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const c of NEED_CIRCLES) {
    const v = (raw as Record<string, unknown>)[c];
    const lines = (Array.isArray(v) ? v : [])
      .flatMap((x) => (typeof x === 'string' && x.trim() ? [cutText(x.trim(), NEED_LINE_MAX)] : []))
      .slice(0, NEED_LINES_MAX);
    if (lines.length) out[c] = lines;
  }
  return out;
}

export interface PinRecord {
  /** Base64 salt and PBKDF2 hash of the PIN. */
  salt: string;
  hash: string;
  /** Base64 salt of the key derived from the same PIN to wrap the private key; never the hash salt. */
  keySalt: string;
  /** The profile's private key (raw bytes) sealed with that derived key, base64 nonce and data. */
  wrapped: { iv: string; data: string };
}

/** Minutes without input after which a profile with a PIN locks itself. */
export const LOCK_MINUTES = [1, 5, 15, 60] as const;
export type LockMinutes = (typeof LOCK_MINUTES)[number];
export const DEFAULT_LOCK_MINUTES: LockMinutes = 5;
export const isLockMinutes = (v: unknown): v is LockMinutes => LOCK_MINUTES.some((m) => m === v);

export interface Profile {
  id: string;
  name: string;
  kind: ProfileKind;
  /** Hue (0..360) of the profile's drop in the switcher. */
  hue: number;
  level: ProfileLevel;
  language?: 'auto' | 'en' | 'sk';
  /** Only the owner ever has a PIN. */
  pin?: PinRecord;
  /** A child's writer; `parent` when unset. Leaving a profile the child writes asks the owner's PIN. */
  writer?: ChildWriter;
  /** Auto-lock delay of a profile with a PIN; `DEFAULT_LOCK_MINUTES` when unset. */
  lockMinutes?: LockMinutes;
  /** Share level new entries start with; private when unset. */
  shareDefault?: ShareLevel;
  /** Features the profile switched off; everything is on when unset. */
  off?: Feature[];
  /** Opt-in features the profile switched on (`OPT_IN_FEATURES`); none when unset. */
  on?: Feature[];
  /** Question game categories the profile switched on or off in Fine-tuning (`cleanQuestionSwitches`); the files' defaults when unset. */
  questions?: Record<string, boolean>;
  /** The last spice and trust limits of the partner question game (`ownLimits`); the defaults when unset. */
  questionLimits?: QuestionLimits;
  /** The areas the day record rates (`dayAreasOf`); the defaults when unset. */
  dayAreas?: DayArea[];
  /** The profile's own energy-source names (`cleanOwnTags`). */
  ownTags?: string[];
  /** The 3-5 values the weekly compass asks about (`cleanValues`). */
  values?: ValueId[];
  /** The weekday of the weekly compass bead, 0 (Sunday) to 6; Sunday when unset. */
  compassDay?: number;
  /** "What I need from ..." per circle: private short lines, never sent unless the person copies them (`cleanNeedLines`). */
  needLines?: Partial<Record<NeedCircle, string[]>>;
  /** The state support helps toward from the person's own history (`ownPaths`); none when unset. */
  desired?: DesiredState;
  /** When an owner entered kid mode; a child is in it from `createdAt` (`kidSinceOf`). */
  kidSince?: number;
  /** Requests for finer words per concept in kid mode (`askFiner` in `growth.ts`). */
  finer?: Record<string, number>;
  /** Concepts whose finer words kid mode shows freely, or every level. */
  grown?: Grown;
  createdAt: number;
}

/** Since when a profile's records count toward its vocabulary growth. */
export const kidSinceOf = (p: Pick<Profile, 'kidSince' | 'createdAt'>): number => p.kidSince ?? p.createdAt;

/** The first profile keeps the id entries had before profiles existed. */
export const OWNER_ID = 'default';
export const GUEST_ID = 'guest';

export const PIN_LENGTH = 4;
export const FREE_TRIES = 5;
const LOCK_BASE_MS = 30_000;
const LOCK_MAX_MS = 15 * 60_000;

export const isValidPin = (pin: string): boolean => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);

/** How long a PIN pad stays locked after `fails` wrong tries in a row; doubles from 30 s. */
export function lockoutMs(fails: number): number {
  if (fails < FREE_TRIES) return 0;
  return Math.min(LOCK_MAX_MS, LOCK_BASE_MS * 2 ** (fails - FREE_TRIES));
}

/**
 * Whether switching `from` one profile `to` another asks for the owner's PIN (when the owner has
 * one): entering the owner, leaving the guest, and leaving a child who writes alone. Entering a
 * child and leaving a child a parent writes for need none.
 */
export const switchNeedsOwnerPin = (from: Pick<Profile, 'id' | 'kind' | 'writer'>, to: Pick<Profile, 'id'>): boolean =>
  from.id !== to.id && (to.id === OWNER_ID || from.kind === 'guest' || (from.kind === 'child' && from.writer === 'child'));

/** Kid mode: a child profile always, any other profile when its level is `core`. */
export const isKidMode = (p: Pick<Profile, 'kind' | 'level'>): boolean => p.kind === 'child' || p.level === 'core';

/** Whether another profile is already called `name` (trimmed, case-insensitive); `exceptId` is the one being renamed. */
export const nameTaken = (profiles: readonly Pick<Profile, 'id' | 'name'>[], name: string, exceptId?: string): boolean => {
  const wanted = name.trim().toLocaleLowerCase();
  return !!wanted && profiles.some((p) => p.id !== exceptId && p.name.trim().toLocaleLowerCase() === wanted);
};

const DAY_MS = 86_400_000;

const DEMO: [day: number, concept: string, intensity: number, area?: AreaId][] = [
  [6, 'worry', 3, 'work'],
  [5, 'calm', 4, 'leisure'],
  [4, 'gratitude', 3, 'friends'],
  [3, 'hope', 4],
  [2, 'relief', 3, 'home'],
  [1, 'calm', 3],
  [0, 'gratitude', 4, 'family'],
];

/** Fictional entries and one event (titled in the reader's language) for the guest profile, over the last week. */
export function demoData(profileId: string, now: number, eventTitle: string): { entries: Entry[]; events: KeyEvent[] } {
  const entries = DEMO.map(([day, conceptId, intensity, area], i): Entry => ({
    id: `${profileId}-demo-${i}`,
    profileId,
    kind: 'mind',
    time: now - day * DAY_MS - 3_600_000,
    feelings: [{ conceptId, intensity }],
    bodyStates: [],
    body: [],
    tag: '',
    ...(area ? { areas: [area] } : {}),
    note: '',
    shareLevel: 'private',
  }));
  const events: KeyEvent[] = [
    { id: `${profileId}-demo-event`, profileId, time: now - 4 * DAY_MS, title: eventTitle, note: '' },
  ];
  return { entries, events };
}
