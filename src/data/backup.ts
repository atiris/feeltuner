import { cleanAreas, cleanOther, isPlace } from '../domain/area';
import { cleanMarks } from '../domain/body';
import { cleanRatings, dayEntryId, isDayArea, isDayKey } from '../domain/day';
import { cleanBodyLog, cutText, isComplete, isEntryKind, type Entry, type Feeling, type KeyEvent } from '../domain/entry';
import { cleanAtmosphere, cleanPerson, isCircle, type Person } from '../domain/people';
import { GUEST_ID, OWNER_ID, type Profile } from '../domain/profile';
import { cleanNeeds, isShareLevel, type NeedsStatus } from '../domain/share';
import { b64, keyFromSecret, open, randomBytes, seal, unb64 } from './crypto';
import { statusKey, type Db } from './db';
import { latestMood, storeMood } from './entries';
import { exportIntimate, importIntimate, type IntimateBundle } from './intimate';
import { getNeedsStatus } from './share';

/**
 * Backup and device transfer. A backup holds profiles (with their PIN hashes), entries,
 * key events, the "what helps me now" status and, only on request, the sealed intimate
 * diary. Pairing keys never leave a device (they are not extractable), so paired people
 * pair again on the new phone.
 */

export interface BackupData {
  profiles: Profile[];
  entries: Entry[];
  events: KeyEvent[];
  /** The people and groups of the profiles' family and around records. */
  people: Person[];
  needs: Record<string, NeedsStatus>;
  /** Present only when the owner asked for the diary; it stays sealed with the owner's PIN. */
  intimate?: IntimateBundle;
}

const ENCRYPTED = 'feeltuner-backup';
const PLAIN = 'feeltuner-export';
const VERSION = 2;
export const BACKUP_ROUNDS = 210_000;
export const MIN_PASSWORD = 8;
/** Bounds for the cost a file may ask for, so a hostile file cannot stall the device. */
const ROUNDS_RANGE = [100_000, 2_000_000] as const;

export interface BackupScope {
  /** The one profile to export; every profile on the device when absent. */
  profileId?: string;
  /** Add the sealed intimate diary (whole-device backups only). */
  intimate?: boolean;
}

/** Everything of the scope, read from the database; the guest is never part of it. */
export async function collectBackup(db: Db, scope: BackupScope = {}): Promise<BackupData> {
  const profiles = (await db.getAll('profiles')).filter((p) => p.id !== GUEST_ID && (!scope.profileId || p.id === scope.profileId));
  const ids = new Set(profiles.map((p) => p.id));
  // Soft-deleted records travel too, so a delete is not undone by a later import.
  const entries = (await db.getAll('entries')).filter((e) => ids.has(e.profileId));
  const events = (await db.getAll('events')).filter((e) => ids.has(e.profileId));
  const people = (await db.getAll('people')).filter((p) => ids.has(p.profileId));
  const needs: Record<string, NeedsStatus> = {};
  for (const p of profiles) {
    const status = await getNeedsStatus(db, p.id);
    if (status) needs[p.id] = status;
  }
  const intimate = scope.intimate && !scope.profileId ? await exportIntimate(db) : null;
  return { profiles, entries, events, people, needs, ...(intimate ? { intimate } : {}) };
}

export async function encryptBackup(data: BackupData, password: string): Promise<string> {
  const salt = randomBytes(16);
  const sealed = await seal(
    await keyFromSecret(password, salt, BACKUP_ROUNDS),
    new TextEncoder().encode(JSON.stringify(data)),
  );
  return JSON.stringify({ format: ENCRYPTED, v: VERSION, rounds: BACKUP_ROUNDS, salt: b64(salt), ...sealed });
}

/** The readable export never carries PIN material: a short PIN falls to a guess from its hash. */
export const plainExport = (data: BackupData): string => {
  const profiles = data.profiles.map(({ pin: _pin, ...rest }) => rest);
  return JSON.stringify({ format: PLAIN, v: VERSION, ...data, profiles }, null, 2);
};

export type ReadResult = { ok: true; data: BackupData } | { ok: false; reason: 'invalid' | 'password' };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === 'string';
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strings = (v: unknown): string[] => list(v).filter(str);

/** Whether the text is an encrypted backup (it then needs a password). */
export function isEncryptedBackup(text: string): boolean {
  try {
    const raw: unknown = JSON.parse(text);
    return isObject(raw) && raw.format === ENCRYPTED;
  } catch {
    return false;
  }
}

/** Reads a backup or a plain export; a wrong password and a damaged file are told apart. */
export async function readBackup(text: string, password = ''): Promise<ReadResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!isObject(raw) || raw.v !== VERSION) return { ok: false, reason: 'invalid' };
  if (raw.format === PLAIN) return { ok: true, data: cleanBackup(raw) };
  if (raw.format !== ENCRYPTED) return { ok: false, reason: 'invalid' };
  const { rounds, salt, iv, data } = raw;
  if (!num(rounds) || !Number.isInteger(rounds) || rounds < ROUNDS_RANGE[0] || rounds > ROUNDS_RANGE[1]) {
    return { ok: false, reason: 'invalid' };
  }
  if (!str(salt) || !str(iv) || !str(data)) return { ok: false, reason: 'invalid' };
  let plain: Uint8Array<ArrayBuffer>;
  try {
    plain = await open(await keyFromSecret(password, unb64(salt), rounds), { iv, data });
  } catch {
    return { ok: false, reason: 'password' };
  }
  try {
    const inner: unknown = JSON.parse(new TextDecoder().decode(plain));
    return isObject(inner) ? { ok: true, data: cleanBackup(inner) } : { ok: false, reason: 'invalid' };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

function cleanProfile(raw: unknown): Profile | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.name) || !num(raw.hue) || !num(raw.createdAt) || raw.id === GUEST_ID) return null;
  const kind = (['owner', 'adult', 'child'] as const).find((k) => k === raw.kind);
  if (!kind || (kind === 'owner') !== (raw.id === OWNER_ID)) return null;
  const pin = isObject(raw.pin) && str(raw.pin.salt) && str(raw.pin.hash) ? { salt: raw.pin.salt, hash: raw.pin.hash } : undefined;
  return {
    id: raw.id,
    name: raw.name.slice(0, 40),
    kind,
    hue: raw.hue,
    level: raw.level === 'core' ? 'core' : 'full',
    ...(raw.language === 'auto' || raw.language === 'en' || raw.language === 'sk' ? { language: raw.language } : {}),
    ...(pin ? { pin } : {}),
    ...(isShareLevel(raw.shareDefault) ? { shareDefault: raw.shareDefault } : {}),
    ...(Array.isArray(raw.dayAreas) ? { dayAreas: [...new Set(raw.dayAreas.filter(isDayArea))] } : {}),
    createdAt: raw.createdAt,
  };
}

function cleanEntry(raw: unknown): Entry | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.profileId) || !num(raw.time)) return null;
  const feelings = list(raw.feelings).flatMap((f): Feeling[] =>
    isObject(f) && str(f.conceptId) && num(f.intensity) ? [{ conceptId: f.conceptId, intensity: f.intensity }] : [],
  );
  const areas = cleanAreas(raw.areas);
  const areaOther = areas?.includes('other') ? cleanOther(raw.areaOther) : undefined;
  const helped = isObject(raw.helped)
    ? Object.fromEntries(Object.entries(raw.helped).filter((kv): kv is [string, boolean] => typeof kv[1] === 'boolean'))
    : {};
  const kind = isEntryKind(raw.kind) ? raw.kind : 'mind';
  const ratings = kind === 'day' ? cleanRatings(raw.ratings) : [];
  const atmosphere = cleanAtmosphere(raw.atmosphere);
  const entry: Entry = {
    id: raw.id,
    profileId: raw.profileId,
    kind,
    time: raw.time,
    feelings,
    ...(str(raw.blendId) ? { blendId: raw.blendId } : {}),
    bodyStates: strings(raw.bodyStates),
    body: cleanMarks(raw.body),
    ...(areas ? { areas } : {}),
    ...(areaOther ? { areaOther } : {}),
    ...(isPlace(raw.place) ? { place: raw.place } : {}),
    tag: str(raw.tag) ? raw.tag : '',
    note: str(raw.note) ? cutText(raw.note) : '',
    shareLevel: isShareLevel(raw.shareLevel) ? raw.shareLevel : 'private',
    ...(raw.talk === true ? { talk: true as const } : {}),
    ...(Array.isArray(raw.needs) ? { needs: strings(raw.needs) } : {}),
    ...(str(raw.loggedBy) ? { loggedBy: raw.loggedBy } : {}),
    ...(Object.keys(helped).length ? { helped } : {}),
    ...(kind === 'body' ? cleanBodyLog(raw) : {}),
    ...(kind === 'day' && isDayKey(raw.day) ? { day: raw.day } : {}),
    ...(ratings.length ? { ratings } : {}),
    ...(isCircle(kind) && str(raw.personId) ? { personId: raw.personId } : {}),
    ...(isCircle(kind) && Object.keys(atmosphere).length ? { atmosphere } : {}),
    ...(num(raw.deletedAt) ? { deletedAt: raw.deletedAt } : {}),
  };
  if (!isComplete(entry)) return null;
  // One record per date: a day always carries the id of its date.
  return entry.day ? { ...entry, id: dayEntryId(entry.profileId, entry.day) } : entry;
}

function cleanEvent(raw: unknown): KeyEvent | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.profileId) || !num(raw.time) || !str(raw.title)) return null;
  return {
    id: raw.id,
    profileId: raw.profileId,
    time: raw.time,
    title: raw.title,
    note: str(raw.note) ? cutText(raw.note) : '',
    ...(str(raw.entryId) ? { entryId: raw.entryId } : {}),
    ...(num(raw.deletedAt) ? { deletedAt: raw.deletedAt } : {}),
  };
}

function cleanBundle(raw: unknown): IntimateBundle | undefined {
  if (!isObject(raw) || !isObject(raw.key)) return undefined;
  const { salt, iv, data } = raw.key;
  if (!str(salt) || !str(iv) || !str(data)) return undefined;
  const records = list(raw.records).flatMap((r) =>
    isObject(r) && str(r.id) && str(r.iv) && str(r.data) ? [{ id: r.id, iv: r.iv, data: r.data }] : [],
  );
  return { key: { salt, iv, data }, records };
}

/** Keeps only what the app knows, in the shape it expects; anything else is dropped. */
function cleanBackup(raw: Record<string, unknown>): BackupData {
  const needs: Record<string, NeedsStatus> = {};
  if (isObject(raw.needs)) {
    for (const [id, s] of Object.entries(raw.needs)) {
      if (isObject(s) && num(s.time)) needs[id] = { needs: cleanNeeds(strings(s.needs)), time: s.time };
    }
  }
  const intimate = cleanBundle(raw.intimate);
  return {
    profiles: list(raw.profiles).flatMap((p) => cleanProfile(p) ?? []),
    entries: list(raw.entries).flatMap((e) => cleanEntry(e) ?? []),
    events: list(raw.events).flatMap((e) => cleanEvent(e) ?? []),
    people: list(raw.people).flatMap((p) => cleanPerson(p) ?? []),
    needs,
    ...(intimate ? { intimate } : {}),
  };
}

export interface ImportSummary {
  added: number;
  updated: number;
  skipped: number;
  /** `imported`: the sealed diary came along; `skipped`: this device has a diary already. */
  diary: 'none' | 'imported' | 'skipped';
}

const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    isObject(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x,
  );

/**
 * Merges by id. A record that is new is added; one that differs from the local copy is
 * replaced by the backup's (a local delete stays deleted); an equal one is skipped. A profile
 * already on the device is kept as it is.
 */
export async function mergeBackup(db: Db, data: BackupData): Promise<ImportSummary> {
  const sum: ImportSummary = { added: 0, updated: 0, skipped: 0, diary: 'none' };

  if (data.intimate) {
    const stored = await importIntimate(db, data.intimate);
    sum.diary = stored ? 'imported' : 'skipped';
    if (stored) sum.added += data.intimate.records.length;
  }

  const tx = db.transaction(['profiles', 'entries', 'events', 'people', 'settings'], 'readwrite');
  for (const p of data.profiles) {
    const before = await tx.objectStore('profiles').get(p.id);
    // A restored diary opens only with the PIN it was sealed with: the owner's PIN comes along.
    const adopt = p.id === OWNER_ID && sum.diary === 'imported' && p.pin !== undefined;
    if (before && !adopt) {
      sum.skipped++;
      continue;
    }
    await tx.objectStore('profiles').put(before && p.pin ? { ...before, pin: p.pin } : p);
    if (before) sum.updated++;
    else sum.added++;
  }
  for (const p of data.people) {
    const before = await tx.objectStore('people').get(p.id);
    if (!before) sum.added++;
    else if (stable(before) === stable(p)) sum.skipped++;
    else sum.updated++;
    if (!before || stable(before) !== stable(p)) await tx.objectStore('people').put(p);
  }
  for (const store of ['entries', 'events'] as const) {
    for (const rec of data[store]) {
      const before = await tx.objectStore(store).get(rec.id);
      const next = before?.deletedAt !== undefined ? { ...rec, deletedAt: before.deletedAt } : rec;
      if (!before) sum.added++;
      else if (stable(before) === stable(next)) sum.skipped++;
      else sum.updated++;
      if (!before || stable(before) !== stable(next)) await tx.objectStore(store).put(next as never);
    }
  }
  for (const [id, status] of Object.entries(data.needs)) {
    const have = await tx.objectStore('settings').get(statusKey(id));
    if (!have || (have.value as NeedsStatus).time < status.time) {
      await tx.objectStore('settings').put({ key: statusKey(id), value: status });
    }
  }
  await tx.done;

  for (const id of new Set(data.entries.map((e) => e.profileId))) await storeMood(db, id, await latestMood(db, id));
  return sum;
}

/** A file name such as `feeltuner-backup-2026-12-16.ftbackup`. */
export const backupFileName = (encrypted: boolean, now = Date.now()): string =>
  `feeltuner-${encrypted ? 'backup' : 'export'}-${new Date(now).toISOString().slice(0, 10)}.${encrypted ? 'ftbackup' : 'json'}`;
