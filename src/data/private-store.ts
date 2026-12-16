import { parseDiary, type DiaryEntry } from '../domain/entry';
import type { PinRecord } from '../domain/profile';
import { keyFromSecret, open as openBytes, seal as sealBytes, unb64, type Sealed } from './crypto';
import type { Db } from './db';

/**
 * Private data of a profile: partner and intimate records, the sex rating of a day, the diary
 * and parked thoughts.
 * With a PIN every record is sealed with a key derived from that PIN; the key lives only
 * in memory while the profile is unlocked. Without a PIN records stay readable as they are.
 * Every private record lives in the `private` store, so a PIN change can re-encrypt all of them.
 */

export const PRIVATE_KINDS = ['intimate', 'partner', 'daysex', 'diary', 'parked'] as const;
export type PrivateKind = (typeof PRIVATE_KINDS)[number];
export const isPrivateKind = (v: unknown): v is PrivateKind => PRIVATE_KINDS.some((k) => k === v);

/** Sealed with the profile key, or plain when the profile has no PIN. */
export type Box = { sealed: Sealed } | { plain: unknown };

export interface PrivateRecord {
  id: string;
  profileId: string;
  kind: PrivateKind;
  box: Box;
}

const ROUNDS = 210_000;

/** A profile key and the salt of the PIN record it came from, so a stale key is noticed. */
export interface ProfileKey {
  key: CryptoKey;
  keySalt: string;
}

/** The private key of a PIN (the PIN must have been checked against the record's hash). */
export const deriveKey = async (pin: string, record: PinRecord): Promise<ProfileKey> => ({
  key: await keyFromSecret(pin, unb64(record.keySalt), ROUNDS),
  keySalt: record.keySalt,
});

/** The one key in memory: the active, unlocked profile's. */
let held: { profileId: string; key: ProfileKey } | null = null;

export const holdKey = (profileId: string, key: ProfileKey): void => {
  held = { profileId, key };
};

/** Drops the held key, unless it belongs to `keep`. */
export const dropKey = (keep?: string): void => {
  if (keep === undefined || held?.profileId !== keep) held = null;
};

export const hasKey = (profileId: string): boolean => held?.profileId === profileId;

/** Thrown when private data of a profile with a PIN is touched while it is locked. */
export class LockedError extends Error {
  constructor() {
    super('profile locked');
  }
}

const encode = (data: unknown): Uint8Array<ArrayBuffer> => new TextEncoder().encode(JSON.stringify(data));
const decode = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes));

async function sealWith(key: CryptoKey | null, data: unknown): Promise<Box> {
  return key ? { sealed: await sealBytes(key, encode(data)) } : { plain: data };
}

async function openWith(key: CryptoKey | null, box: Box): Promise<unknown> {
  if ('plain' in box) return box.plain;
  if (!key) throw new LockedError();
  return decode(await openBytes(key, box.sealed));
}

/**
 * The key private data of a profile is boxed with now: null without a PIN. Throws while
 * locked; a held key of an older PIN (changed in another tab, a restore) is dropped first.
 */
async function currentKey(db: Db, profileId: string): Promise<CryptoKey | null> {
  const pin = (await db.get('profiles', profileId))?.pin;
  const mine = held?.profileId === profileId ? held.key : null;
  if (mine && mine.keySalt === pin?.keySalt) return mine.key;
  if (mine) dropKey();
  if (pin) throw new LockedError();
  return null;
}

/** Boxes data for a profile: sealed with its held key, plain without a PIN; throws while locked. */
export const seal = async (db: Db, profileId: string, data: unknown): Promise<Box> =>
  sealWith(await currentKey(db, profileId), data);

/** The data in a box of a profile; throws while locked, on a wrong key and on changed data. */
export const open = (profileId: string, box: Box): Promise<unknown> =>
  openWith(hasKey(profileId) ? held!.key.key : null, box);

export async function putPrivate(db: Db, rec: Omit<PrivateRecord, 'box'>, data: unknown): Promise<void> {
  await db.put('private', { ...rec, box: await seal(db, rec.profileId, data) });
}

const recordsOf = async (db: Db, profileId: string): Promise<PrivateRecord[]> =>
  (await db.getAll('private')).filter((r) => r.profileId === profileId);

/** The readable data of one kind; records the key cannot open are skipped. */
export async function listPrivate(db: Db, profileId: string, kind: PrivateKind): Promise<{ id: string; data: unknown }[]> {
  const key = await currentKey(db, profileId);
  const out: { id: string; data: unknown }[] = [];
  for (const rec of await recordsOf(db, profileId)) {
    if (rec.kind !== kind) continue;
    try {
      out.push({ id: rec.id, data: await openWith(key, rec.box) });
    } catch {
      // Changed or sealed with another key: unreadable for good.
    }
  }
  return out;
}

export const deletePrivate = (db: Db, id: string): Promise<void> => db.delete('private', id);

/** Diary pages are private records: sealed with the profile key when the profile has a PIN. */
export const saveDiary = (db: Db, profileId: string, entry: DiaryEntry): Promise<void> =>
  putPrivate(db, { id: entry.id, profileId, kind: 'diary' }, entry);

/** Readable diary pages, newest first; throws while the profile is locked. */
export async function listDiary(db: Db, profileId: string): Promise<DiaryEntry[]> {
  return (await listPrivate(db, profileId, 'diary'))
    .flatMap(({ data }) => parseDiary(data) ?? [])
    .sort((a, b) => b.time - a.time);
}

export async function hasPrivate(db: Db, profileId?: string): Promise<boolean> {
  return (await db.getAll('private')).some((r) => profileId === undefined || r.profileId === profileId);
}

/** Every private record of the profiles given; sealed ones stay sealed. */
export async function exportPrivate(db: Db, profileIds: ReadonlySet<string>): Promise<PrivateRecord[]> {
  return (await db.getAll('private')).filter((r) => profileIds.has(r.profileId));
}

/**
 * A profile's records re-boxed from one key to another (null: plain), for a PIN set, change
 * or removal; the caller writes them in the transaction that stores the new PIN. A record the
 * old key cannot open is unreadable for good and goes to `drop`.
 */
export async function reboxed(
  db: Db,
  profileId: string,
  from: ProfileKey | null,
  to: ProfileKey | null,
): Promise<{ put: PrivateRecord[]; drop: string[] }> {
  const put: PrivateRecord[] = [];
  const drop: string[] = [];
  for (const rec of await recordsOf(db, profileId)) {
    try {
      put.push({ ...rec, box: await sealWith(to?.key ?? null, await openWith(from?.key ?? null, rec.box)) });
    } catch {
      drop.push(rec.id);
    }
  }
  return { put, drop };
}
