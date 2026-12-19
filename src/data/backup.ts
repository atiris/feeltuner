import { cleanAreas, cleanOther, isPlace } from '../domain/area';
import { cleanMarks } from '../domain/body';
import { cleanRatings, dayEntryId, isDayArea, isDayKey } from '../domain/day';
import { cleanAnchorRows, cleanBodyLog, cutText, isComplete, isEntryKind, type Entry, type Feeling, type KeyEvent } from '../domain/entry';
import { cleanAtmosphere, cleanGroup, cleanPerson, type OwnGroup, type Person } from '../domain/people';
import { FEATURES, GUEST_ID, OPT_IN_FEATURES, OWNER_ID, cleanNeedLines, isLockMinutes, type Feature, type Profile } from '../domain/profile';
import { cleanGrowth } from '../domain/growth';
import { cleanOwnTags, cleanSources } from '../domain/sources';
import { cleanLimits, cleanQuestionSwitches } from '../domain/questions';
import { cleanNeeds, isShareLevel, type NeedsStatus } from '../domain/share';
import { b64, keyFromSecret, open, randomBytes, seal, unb64 } from './crypto';
import { cleanEnv, cleanValues, isCompassDay, parseCompass, type CompassRecord } from '../domain/compass';
import { listCompass, saveCompass, statusKey, type Db } from './db';
import { parseRecoEvent, type RecoEvent } from '../domain/reco-log';
import { listReco, saveReco } from './reco-log';
import { latestMood, storeMood } from './entries';
import { dropKey, exportPrivate, hasKey, isPrivateKind, sealImported, type BackedPrivate, type Box } from './private-store';
import { deviceKey, listAllRecords, sealRecord, type Vaulted } from './vault';
import { getNeedsStatus } from './share';
import { collectPairings, restorePairings, type Peer } from './peers';
import { cleanIdentityJwk, cleanRelayAddress, type IdentityJwk } from '../sync/crypto';

/**
 * Backup and device transfer. A backup holds profiles (with their PIN hashes), entries,
 * key events, the "what helps me now" status, the compass and the recommendation log and,
 * only on request, the private records
 * as stored (sealed with the profile PIN key when the profile has a PIN). The encrypted backup
 * also carries the pairings (each profile's key pair and its paired people), so a restored
 * phone goes on exchanging with them (through a relay only once they know its new relay device);
 * the readable export never carries keys nor peers.
 */

export interface BackupData {
  profiles: Profile[];
  entries: Entry[];
  events: KeyEvent[];
  /** The people and own groups of the profiles' people records. */
  people: Person[];
  groups: OwnGroup[];
  needs: Record<string, NeedsStatus>;
  /** The weekly compass records per profile. */
  compass?: Record<string, CompassRecord[]>;
  /** The recommendation log per profile; local only, never shared. */
  reco?: Record<string, RecoEvent[]>;
  /** Present only when asked for; sealed records open only with their profile's PIN. */
  private?: BackedPrivate[];
  /** Each profile's pairing key pair; encrypted backups only. */
  identities?: Record<string, IdentityJwk>;
  /** The paired people of the profiles; encrypted backups only. */
  peers?: Peer[];
}

const ENCRYPTED = 'feeltuner-backup';
const PLAIN = 'feeltuner-export';
const VERSION = 3;
export const BACKUP_ROUNDS = 210_000;
export const MIN_PASSWORD = 8;
/** Bounds for the cost a file may ask for, so a hostile file cannot stall the device. */
const ROUNDS_RANGE = [100_000, 2_000_000] as const;

export interface BackupScope {
  /** The one profile to export; every profile on the device when absent. */
  profileId?: string;
  /** Add the private records (whole-device backups only). */
  private?: boolean;
}

/** Everything of the scope, read from the database; the guest is never part of it. */
export async function collectBackup(db: Db, scope: BackupScope = {}): Promise<BackupData> {
  const profiles = (await db.getAll('profiles')).filter((p) => p.id !== GUEST_ID && (!scope.profileId || p.id === scope.profileId));
  const ids = new Set(profiles.map((p) => p.id));
  // Soft-deleted records travel too, so a delete is not undone by a later import.
  const entries = (await listAllRecords(db, 'entries')).filter((e) => ids.has(e.profileId));
  const events = (await listAllRecords(db, 'events')).filter((e) => ids.has(e.profileId));
  const people = (await listAllRecords(db, 'people')).filter((p) => ids.has(p.profileId));
  const groups = (await listAllRecords(db, 'groups')).filter((g) => ids.has(g.profileId));
  const needs: Record<string, NeedsStatus> = {};
  for (const p of profiles) {
    const status = await getNeedsStatus(db, p.id);
    if (status) needs[p.id] = status;
  }
  const compass: Record<string, CompassRecord[]> = {};
  for (const p of profiles) {
    const records = await listCompass(db, p.id);
    if (records.length) compass[p.id] = records;
  }
  const reco: Record<string, RecoEvent[]> = {};
  for (const p of profiles) {
    const events = await listReco(db, p.id);
    if (events.length) reco[p.id] = events;
  }
  const priv = scope.private && !scope.profileId ? await exportPrivate(db, new Map(profiles.map((p) => [p.id, p.pin !== undefined]))) : [];
  const pairings = await collectPairings(db, ids);
  return {
    profiles,
    entries,
    events,
    people,
    groups,
    needs,
    ...(Object.keys(compass).length ? { compass } : {}),
    ...(Object.keys(reco).length ? { reco } : {}),
    ...(priv.length ? { private: priv } : {}),
    ...(Object.keys(pairings.identities).length ? { identities: pairings.identities } : {}),
    ...(pairings.peers.length ? { peers: pairings.peers } : {}),
  };
}

/** A key derived from a backup password, with the salt and rounds a file needs to derive it again. */
export interface BackupKey {
  key: CryptoKey;
  salt: string;
  rounds: number;
}

/** Derives a non-extractable key; a fresh salt unless the one of an existing file is given. */
export async function deriveBackupKey(
  password: string,
  salt: Uint8Array<ArrayBuffer> = randomBytes(16),
  rounds = BACKUP_ROUNDS,
): Promise<BackupKey> {
  return { key: await keyFromSecret(password, salt, rounds), salt: b64(salt), rounds };
}

/** The encrypted format with a key derived earlier, so a later backup needs no password. */
export async function encryptBackupWith(data: BackupData, { key, salt, rounds }: BackupKey): Promise<string> {
  const sealed = await seal(key, new TextEncoder().encode(JSON.stringify(data)));
  return JSON.stringify({ format: ENCRYPTED, v: VERSION, rounds, salt, ...sealed });
}

export async function encryptBackup(data: BackupData, password: string): Promise<string> {
  return encryptBackupWith(data, await deriveBackupKey(password));
}

/**
 * The readable export never carries PIN material (a short PIN falls to a guess from its hash)
 * private records, which would be readable or unopenable without the PIN, nor pairing keys and peers.
 */
export const plainExport = ({ private: _private, identities: _identities, peers: _peers, ...data }: BackupData): string => {
  const profiles = data.profiles.map(({ pin: _pin, ...rest }) => rest);
  return JSON.stringify({ format: PLAIN, v: VERSION, ...data, profiles }, null, 2);
};

/** An encrypted backup that opened also gives its key, so backing up can go on with the same password. */
export type ReadResult = { ok: true; data: BackupData; key?: BackupKey } | { ok: false; reason: 'invalid' | 'password' };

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
  if (raw.format === PLAIN) return { ok: true, data: cleanBackup(raw, false) };
  if (raw.format !== ENCRYPTED) return { ok: false, reason: 'invalid' };
  const { rounds, salt, iv, data } = raw;
  if (!num(rounds) || !Number.isInteger(rounds) || rounds < ROUNDS_RANGE[0] || rounds > ROUNDS_RANGE[1]) {
    return { ok: false, reason: 'invalid' };
  }
  if (!str(salt) || !str(iv) || !str(data)) return { ok: false, reason: 'invalid' };
  let key: BackupKey;
  try {
    key = await deriveBackupKey(password, unb64(salt), rounds);
  } catch {
    return { ok: false, reason: 'password' };
  }
  const read = await openSealed(iv, data, key.key);
  return read.ok ? { ...read, key } : read;
}

/**
 * Opens the encrypted format with a key held already, such as the relay backup's key
 * (`src/sync/relay-backup.ts`), which is not derived from the password the way a file's is.
 */
export async function readBackupWith(text: string, key: CryptoKey): Promise<ReadResult> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!isObject(raw) || raw.v !== VERSION || raw.format !== ENCRYPTED || !str(raw.iv) || !str(raw.data)) {
    return { ok: false, reason: 'invalid' };
  }
  return openSealed(raw.iv, raw.data, key);
}

async function openSealed(iv: string, data: string, key: CryptoKey): Promise<ReadResult> {
  let plain: Uint8Array<ArrayBuffer>;
  try {
    plain = await open(key, { iv, data });
  } catch {
    return { ok: false, reason: 'password' };
  }
  try {
    const inner: unknown = JSON.parse(new TextDecoder().decode(plain));
    return isObject(inner) ? { ok: true, data: cleanBackup(inner, true) } : { ok: false, reason: 'invalid' };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

/** Non-empty base64, as PIN salts and hashes are; a broken one would make unlocking throw. */
function isB64(v: unknown): v is string {
  if (!str(v)) return false;
  try {
    return unb64(v).length > 0;
  } catch {
    return false;
  }
}

/** A profile's `on` or `off` list: known features of the right sort only, nothing when empty. */
function featureList(key: 'on' | 'off', raw: unknown, fits: (f: Feature) => boolean): Partial<Record<'on' | 'off', Feature[]>> {
  const found = FEATURES.filter((f) => fits(f) && list(raw).includes(f));
  return found.length ? { [key]: found } : {};
}

function cleanProfile(raw: unknown): Profile | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.name) || !num(raw.hue) || !num(raw.createdAt) || raw.id === GUEST_ID) return null;
  const kind = (['owner', 'child'] as const).find((k) => k === raw.kind);
  if (!kind || (kind === 'owner') !== (raw.id === OWNER_ID)) return null;
  // Only the owner has a PIN; a child carries who writes for them.
  const pin =
    kind === 'owner' &&
    isObject(raw.pin) &&
    isB64(raw.pin.salt) &&
    isB64(raw.pin.hash) &&
    isB64(raw.pin.keySalt) &&
    isObject(raw.pin.wrapped) &&
    isB64(raw.pin.wrapped.iv) &&
    isB64(raw.pin.wrapped.data)
      ? { salt: raw.pin.salt, hash: raw.pin.hash, keySalt: raw.pin.keySalt, wrapped: { iv: raw.pin.wrapped.iv, data: raw.pin.wrapped.data } }
      : undefined;
  return {
    id: raw.id,
    name: raw.name.slice(0, 40),
    kind,
    hue: raw.hue,
    ...(Array.isArray(raw.paint) && raw.paint.length === 3 && raw.paint.every((v) => num(v) && Math.abs(v) <= 1) && raw.paint[0] >= 0
      ? { paint: raw.paint as [number, number, number] }
      : {}),
    mode: raw.mode === 'simple' ? 'simple' : 'complex',
    ...(raw.language === 'auto' || raw.language === 'en' || raw.language === 'sk' ? { language: raw.language } : {}),
    ...(pin ? { pin } : {}),
    ...(kind === 'child' && (raw.writer === 'child' || raw.writer === 'parent') ? { writer: raw.writer } : {}),
    ...(pin && isLockMinutes(raw.lockMinutes) ? { lockMinutes: raw.lockMinutes } : {}),
    ...(isShareLevel(raw.shareDefault) ? { shareDefault: raw.shareDefault } : {}),
    ...featureList('off', raw.off, (f) => !OPT_IN_FEATURES.includes(f)),
    ...featureList('on', raw.on, (f) => OPT_IN_FEATURES.includes(f)),
    ...(Array.isArray(raw.dayAreas) ? { dayAreas: [...new Set(raw.dayAreas.filter(isDayArea))] } : {}),
    ...(Object.keys(cleanQuestionSwitches(raw.questions)).length ? { questions: cleanQuestionSwitches(raw.questions) } : {}),
    ...(cleanLimits(raw.questionLimits) ? { questionLimits: cleanLimits(raw.questionLimits) } : {}),
    ...(cleanValues(raw.values).length ? { values: cleanValues(raw.values) } : {}),
    ...(isCompassDay(raw.compassDay) ? { compassDay: raw.compassDay } : {}),
    ...(cleanOwnTags(raw.ownTags).length ? { ownTags: cleanOwnTags(raw.ownTags) } : {}),
    ...(Object.keys(cleanNeedLines(raw.needLines)).length ? { needLines: cleanNeedLines(raw.needLines) } : {}),
    ...(num(raw.simpleSince) ? { simpleSince: raw.simpleSince } : {}),
    ...growthOf(raw.finer, raw.grown),
    createdAt: raw.createdAt,
  };
}

/** A profile's stored vocabulary growth, only the parts it has. */
function growthOf(finer: unknown, grown: unknown): Pick<Profile, 'finer' | 'grown'> {
  const g = cleanGrowth(finer, grown);
  return { ...(Object.keys(g.finer).length ? { finer: g.finer } : {}), ...(g.grown.length ? { grown: g.grown } : {}) };
}

function cleanEntry(raw: unknown): Entry | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.profileId) || !num(raw.time)) return null;
  const feelings = list(raw.feelings).flatMap((f): Feeling[] =>
    isObject(f) && str(f.conceptId) && num(f.intensity) ? [{ conceptId: f.conceptId, intensity: f.intensity }] : [],
  );
  const areas = cleanAreas(raw.areas);
  const areaOther = areas?.includes('other') ? cleanOther(raw.areaOther) : undefined;
  const kind = isEntryKind(raw.kind) ? raw.kind : 'mind';
  const ratings = kind === 'day' ? cleanRatings(raw.ratings) : [];
  const atmosphere = cleanAtmosphere(raw.atmosphere);
  const sources = cleanSources(raw.sources);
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
    ...(kind === 'body' ? cleanBodyLog(raw) : {}),
    ...(kind === 'day' && isDayKey(raw.day) ? { day: raw.day } : {}),
    ...(ratings.length ? { ratings } : {}),
    ...(kind === 'day' ? cleanAnchorRows(raw) : {}),
    ...(kind === 'day' && cleanEnv(raw.env).length ? { env: cleanEnv(raw.env) } : {}),
    ...(sources.length ? { sources } : {}),
    ...(kind === 'people' && str(raw.groupId) ? { groupId: raw.groupId } : {}),
    ...(kind === 'people' && str(raw.groupId) && str(raw.personId) ? { personId: raw.personId } : {}),
    ...(kind === 'people' && Object.keys(atmosphere).length ? { atmosphere } : {}),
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

function cleanBox(raw: unknown): Box | null {
  if (!isObject(raw)) return null;
  if (isObject(raw.sealed) && str(raw.sealed.iv) && str(raw.sealed.data)) return { sealed: { iv: raw.sealed.iv, data: raw.sealed.data } };
  // A plain record is checked again by its kind's parser whenever it is read.
  return 'plain' in raw ? { plain: raw.plain } : null;
}

function cleanPrivate(raw: unknown): BackedPrivate | null {
  if (!isObject(raw) || !str(raw.id) || !str(raw.profileId) || !isPrivateKind(raw.kind)) return null;
  const box = cleanBox(raw.box);
  return box ? { id: raw.id, profileId: raw.profileId, kind: raw.kind, box } : null;
}

/** The shape of a paired person; `restorePairings` checks the key against the id. */
function cleanPeer(raw: unknown): Peer | null {
  if (!isObject(raw) || !str(raw.profileId) || !str(raw.peerId) || !str(raw.name) || !num(raw.hue) || !num(raw.pairedAt)) return null;
  if (!str(raw.publicKey) || !/^[A-Za-z0-9_-]+$/.test(raw.publicKey)) return null;
  const relay = isObject(raw.relay) ? cleanRelayAddress(raw.relay.device, raw.relay.url) : undefined;
  return {
    id: `${raw.profileId}:${raw.peerId}`,
    profileId: raw.profileId,
    peerId: raw.peerId,
    name: raw.name.trim().slice(0, 40),
    hue: ((Math.round(raw.hue) % 360) + 360) % 360,
    publicKey: raw.publicKey,
    pairedAt: raw.pairedAt,
    ...(relay ? { relay } : {}),
    ...(raw.pairAgain === true ? { pairAgain: true as const } : {}),
    ...(raw.partner === true ? { partner: true as const } : {}),
  };
}

/**
 * Keeps only what the app knows, in the shape it expects; anything else is dropped. Pairings
 * are taken from an encrypted backup only (`sealed`).
 */
function cleanBackup(raw: Record<string, unknown>, sealed: boolean): BackupData {
  const needs: Record<string, NeedsStatus> = {};
  if (isObject(raw.needs)) {
    for (const [id, s] of Object.entries(raw.needs)) {
      if (isObject(s) && num(s.time)) needs[id] = { needs: cleanNeeds(strings(s.needs)), time: s.time };
    }
  }
  const compass: Record<string, CompassRecord[]> = {};
  if (isObject(raw.compass)) {
    for (const [id, records] of Object.entries(raw.compass)) {
      const kept = list(records).flatMap((r) => parseCompass(r) ?? []);
      if (kept.length) compass[id] = kept;
    }
  }
  const reco: Record<string, RecoEvent[]> = {};
  if (isObject(raw.reco)) {
    for (const [id, events] of Object.entries(raw.reco)) {
      const kept = list(events).flatMap((r) => parseRecoEvent(r) ?? []).filter((e) => e.profileId === id);
      if (kept.length) reco[id] = kept;
    }
  }
  const priv = list(raw.private).flatMap((r) => cleanPrivate(r) ?? []);
  const identities: Record<string, IdentityJwk> = {};
  if (sealed && isObject(raw.identities)) {
    for (const [id, jwk] of Object.entries(raw.identities)) {
      const clean = cleanIdentityJwk(jwk);
      if (clean) identities[id] = clean;
    }
  }
  const peers = sealed ? list(raw.peers).flatMap((p) => cleanPeer(p) ?? []) : [];
  return {
    profiles: list(raw.profiles).flatMap((p) => cleanProfile(p) ?? []),
    entries: list(raw.entries).flatMap((e) => cleanEntry(e) ?? []),
    events: list(raw.events).flatMap((e) => cleanEvent(e) ?? []),
    people: list(raw.people).flatMap((p) => cleanPerson(p) ?? []),
    groups: list(raw.groups).flatMap((g) => cleanGroup(g) ?? []),
    needs,
    ...(Object.keys(compass).length ? { compass } : {}),
    ...(Object.keys(reco).length ? { reco } : {}),
    ...(priv.length ? { private: priv } : {}),
    ...(Object.keys(identities).length ? { identities } : {}),
    ...(peers.length ? { peers } : {}),
  };
}

export interface ImportSummary {
  added: number;
  updated: number;
  skipped: number;
  /** `imported`: private records came along; `skipped`: they would clash with the device's own. */
  diary: 'none' | 'imported' | 'skipped';
}

/**
 * Which profiles' private records the backup restores, and with which PIN. A profile's records
 * come along only when the device has none of its own and the profile has no PIN here (or
 * the very same one): sealed records bring the PIN they were sealed with, plain ones only go
 * to a profile without a PIN on either side.
 */
async function restorablePrivate(db: Db, data: BackupData): Promise<{ records: BackedPrivate[]; adopt: Map<string, Profile> }> {
  const records: BackedPrivate[] = [];
  const adopt = new Map<string, Profile>();
  const local = await db.getAll('private');
  for (const p of data.profiles) {
    const mine = (data.private ?? []).filter((r) => r.profileId === p.id && ('sealed' in r.box) === (p.pin !== undefined));
    if (!mine.length || local.some((r) => r.profileId === p.id)) continue;
    // A PIN set on this device is never replaced or removed by a file.
    const localPin = (await db.get('profiles', p.id))?.pin;
    if (localPin && localPin.keySalt !== p.pin?.keySalt) continue;
    records.push(...mine);
    adopt.set(p.id, p);
  }
  return { records, adopt };
}

const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    isObject(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x,
  );

/** A local delete stays deleted. */
const keepDeleted = <T extends { deletedAt?: number }>(before: T | undefined, rec: T): T =>
  before?.deletedAt !== undefined ? { ...rec, deletedAt: before.deletedAt } : rec;

/**
 * Counts what a backup adds, updates and skips per record, and returns the records to write,
 * sealed: new ones and those that differ from the local copy.
 */
async function stage<T extends { id: string }>(
  local: readonly T[],
  incoming: readonly T[],
  pick: (before: T | undefined, rec: T) => T,
  seal: (rec: T) => Promise<Vaulted>,
  sum: ImportSummary,
): Promise<Vaulted[]> {
  const have = new Map(local.map((r) => [r.id, r]));
  const out: Vaulted[] = [];
  for (const rec of incoming) {
    const before = have.get(rec.id);
    const next = pick(before, rec);
    if (!before) sum.added++;
    else if (stable(before) === stable(next)) sum.skipped++;
    else sum.updated++;
    if (!before || stable(before) !== stable(next)) out.push(await seal(next));
  }
  return out;
}

/**
 * Merges by id. A record that is new is added; one that differs from the local copy is
 * replaced by the backup's (a local delete stays deleted); an equal one is skipped. A profile
 * already on the device is kept as it is, unless `fresh`: a new device restoring its backup
 * takes the backup's profiles (name, PIN, settings) in place of its untouched defaults.
 */
export async function mergeBackup(db: Db, data: BackupData, { fresh = false } = {}): Promise<ImportSummary> {
  const sum: ImportSummary = { added: 0, updated: 0, skipped: 0, diary: 'none' };

  const restore = await restorablePrivate(db, data);
  if (data.private?.length) sum.diary = restore.records.length ? 'imported' : 'skipped';
  // Private records already here keep the PIN state they were stored under.
  const ownPrivate = new Set((await db.getAll('private')).map((r) => r.profileId));

  // Sealing and opening are async and a transaction does not wait for them: read and seal first.
  const restored = await Promise.all(restore.records.map((r) => sealImported(db, r)));
  const keys = new Map<string, Promise<CryptoKey>>();
  const keyOf = (profileId: string): Promise<CryptoKey> => {
    if (!keys.has(profileId)) keys.set(profileId, deviceKey(db, profileId));
    return keys.get(profileId)!;
  };
  const staged = {
    people: await stage(await listAllRecords(db, 'people'), data.people, (_before, rec) => rec, async (rec) => sealRecord<'people'>(await keyOf(rec.profileId), rec), sum),
    groups: await stage(await listAllRecords(db, 'groups'), data.groups, (_before, rec) => rec, async (rec) => sealRecord<'groups'>(await keyOf(rec.profileId), rec), sum),
    entries: await stage(await listAllRecords(db, 'entries'), data.entries, keepDeleted, async (rec) => sealRecord<'entries'>(await keyOf(rec.profileId), rec), sum),
    events: await stage(await listAllRecords(db, 'events'), data.events, keepDeleted, async (rec) => sealRecord<'events'>(await keyOf(rec.profileId), rec), sum),
  };

  const tx = db.transaction(['profiles', 'entries', 'events', 'people', 'groups', 'settings', 'private', 'keys'], 'readwrite');
  for (const rec of restored) {
    await tx.objectStore('private').put(rec);
    sum.added++;
  }
  for (const p of data.profiles) {
    const before = await tx.objectStore('profiles').get(p.id);
    // Restored private records open only with the PIN they were sealed with: that PIN comes along.
    const adopt = restore.adopt.has(p.id) && p.pin !== undefined;
    // A PIN set on this device is never replaced or removed by a file.
    const replace = fresh && !before?.pin && (!p.pin || !ownPrivate.has(p.id));
    if (before && !adopt && !replace) {
      sum.skipped++;
      continue;
    }
    if (before && p.pin && !replace) {
      await tx.objectStore('profiles').put({ ...before, pin: p.pin });
      // The new PIN may differ from the one whose key is held: the profile locks.
      if (hasKey(p.id)) dropKey();
    } else await tx.objectStore('profiles').put(p);
    if (p.pin) {
      // The PIN wraps the private key now: the one kept on the device would be a second copy.
      const { private: _loose, ...kept } = (await tx.objectStore('keys').get(p.id)) ?? { profileId: p.id };
      await tx.objectStore('keys').put(kept);
    }
    if (before) sum.updated++;
    else sum.added++;
  }
  // A child who writes alone needs the owner PIN to leave: without one here, a parent writes.
  if (!(await tx.objectStore('profiles').get(OWNER_ID))?.pin) {
    for (const p of await tx.objectStore('profiles').getAll()) {
      if (p.kind === 'child' && p.writer === 'child') await tx.objectStore('profiles').put({ ...p, writer: 'parent' });
    }
  }
  for (const store of ['people', 'groups', 'entries', 'events'] as const) {
    for (const v of staged[store]) await tx.objectStore(store).put(v);
  }
  for (const [id, status] of Object.entries(data.needs)) {
    const have = await tx.objectStore('settings').get(statusKey(id));
    if (!have || (have.value as NeedsStatus).time < status.time) {
      await tx.objectStore('settings').put({ key: statusKey(id), value: status });
    }
  }
  await tx.done;
  for (const records of Object.values(data.compass ?? {})) {
    for (const r of records) {
      if ((await listCompass(db, r.profileId)).some((x) => x.id === r.id)) continue;
      await saveCompass(db, r);
      sum.added++;
    }
  }
  // A logged offer is kept as this device has it; only new ones come in.
  for (const [id, events] of Object.entries(data.reco ?? {})) {
    const have = new Set((await listReco(db, id)).map((e) => e.id));
    const fresh = events.filter((e) => !have.has(e.id));
    await saveReco(db, id, fresh);
    sum.added += fresh.length;
    sum.skipped += events.length - fresh.length;
  }

  const pairs = await restorePairings(db, new Set(data.profiles.map((p) => p.id)), {
    identities: data.identities ?? {},
    peers: data.peers ?? [],
  });
  sum.added += pairs.added;
  sum.skipped += pairs.skipped;

  for (const id of new Set(data.entries.map((e) => e.profileId))) await storeMood(db, id, await latestMood(db, id));
  return sum;
}

/** A file name such as `feeltuner-backup-2026-12-16.ftbackup`. */
export const backupFileName = (encrypted: boolean, now = Date.now()): string =>
  `feeltuner-${encrypted ? 'backup' : 'export'}-${new Date(now).toISOString().slice(0, 10)}.${encrypted ? 'ftbackup' : 'json'}`;
