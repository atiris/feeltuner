import {
  BACKUP_ROUNDS,
  collectBackup,
  deriveBackupKey,
  encryptBackupWith,
  isEncryptedBackup,
  mergeBackup,
  readBackup,
  type BackupData,
  type BackupKey,
  type ImportSummary,
} from '../data/backup';
import { b64 } from '../data/crypto';
import { deleteSetting, getDb, getSetting, onWrite, setSetting } from '../data/db';
import { StorageError, storageProviders, type RestoreState, type StorageErrorKind, type StorageProvider } from './index';

/**
 * The automatic encrypted backup to the person's own storage, and its restore. The key is
 * derived once from the backup password and kept on this device as a non-extractable
 * CryptoKey, so later uploads need no password. The file holds the whole device backup in
 * the encrypted export format, the private records as stored included.
 */

/** The backup file in the provider's private app folder (Drive `appDataFolder`). */
export const BACKUP_FILE = 'feeltuner-backup';
/** A change uploads after this much quiet. */
export const DEBOUNCE_MS = 2 * 60_000;
/** Uploads are at least this far apart, except "Back up now" and a new password. */
export const HOUR_MS = 60 * 60_000;

/** Settings key of the stored `BackupKey`; absent while the backup is off. */
const KEY = 'backupKey';
/** Settings key of the last upload: its time and the hash of what it held. */
const STATE = 'backupState';

interface BackupState {
  at: number;
  hash: string;
}

/** `same`: nothing changed since the last upload; `wait`: offline or the connection needs a tap. */
export type UploadOutcome = 'done' | 'same' | 'wait' | 'off';

/**
 * When uploads run. A change waits for two quiet minutes and uploads are at most an hour
 * apart; leaving the app uploads a waiting change at once when the hour has passed. An
 * upload that has to wait keeps the change for the next change, leave or `online`.
 */
export class BackupScheduler {
  private dirty = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private chain: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly upload: (force: boolean) => Promise<UploadOutcome>,
    /** The time of the last upload. */
    public last?: number,
  ) {}

  changed(): void {
    this.dirty = true;
    this.arm(DEBOUNCE_MS);
  }

  /** Back online: a waiting change goes when the hourly cap allows. */
  retry(): void {
    if (this.dirty) this.arm(0);
  }

  leaving(): void {
    if (this.dirty && this.hourPassed()) void this.run(false);
  }

  /** Uploads at once, even an unchanged backup. */
  now(): Promise<UploadOutcome> {
    return this.run(true);
  }

  stop(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Stops the timer and resolves once a running upload has finished. */
  settled(): Promise<unknown> {
    this.stop();
    return this.chain;
  }

  private hourPassed(): boolean {
    return this.last === undefined || Date.now() >= this.last + HOUR_MS;
  }

  private arm(quiet: number): void {
    this.stop();
    const at = Math.max(Date.now() + quiet, (this.last ?? -Infinity) + HOUR_MS);
    this.timer = setTimeout(() => void this.run(false), at - Date.now());
  }

  private run(force: boolean): Promise<UploadOutcome> {
    this.stop();
    const next = this.chain.then(() => this.exec(force));
    this.chain = next.catch(() => undefined);
    return next;
  }

  private async exec(force: boolean): Promise<UploadOutcome> {
    const waiting = this.dirty || force;
    this.dirty = false;
    const outcome = await this.upload(force).catch((): UploadOutcome => 'wait');
    if (outcome === 'done') this.last = Date.now();
    // A change made during the upload armed its own timer; a failed upload keeps this one.
    if (outcome === 'wait') this.dirty ||= waiting;
    return outcome;
  }
}

export interface Connected {
  provider: StorageProvider;
  state: Exclude<RestoreState, 'none'>;
}

/** The provider with a stored connection, if any; one connection at a time. */
export async function connectedStorage(): Promise<Connected | undefined> {
  for (const provider of storageProviders()) {
    const state = await provider.restore().catch(() => 'none' as const);
    if (state !== 'none') return { provider, state };
  }
  return undefined;
}

async function digest(text: string): Promise<string> {
  return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}

async function storedKey(): Promise<BackupKey | undefined> {
  const k = await getSetting<BackupKey>(await getDb(), KEY);
  return k && k.key instanceof CryptoKey ? k : undefined;
}

const backedUp = new Set<(at: number) => void>();

/** Calls the listener with the time of each finished upload. */
export function onBackedUp(listener: (at: number) => void): () => void {
  backedUp.add(listener);
  return () => backedUp.delete(listener);
}

async function upload(force: boolean): Promise<UploadOutcome> {
  const key = await storedKey();
  if (!key) return 'off';
  const found = await connectedStorage();
  if (found?.state !== 'ready') return 'wait';
  const db = await getDb();
  const data = await collectBackup(db, { private: true });
  const hash = await digest(JSON.stringify(data));
  if (!force && (await getSetting<BackupState>(db, STATE))?.hash === hash) return 'same';
  try {
    await found.provider.write(BACKUP_FILE, new TextEncoder().encode(await encryptBackupWith(data, key)));
  } catch (e) {
    if (e instanceof StorageError) return 'wait';
    throw e;
  }
  const at = Date.now();
  await setSetting(db, STATE, { at, hash } satisfies BackupState);
  backedUp.forEach((fn) => fn(at));
  return 'done';
}

const scheduler = new BackupScheduler(upload);
let started = false;

/** Watches writes, leaving and coming back online; called once at boot. */
export function startBackupSync(): void {
  if (started) return;
  started = true;
  void getDb()
    .then((db) => getSetting<BackupState>(db, STATE))
    .then((s) => {
      scheduler.last = s?.at;
      // A change the last session left behind goes now; an unchanged backup is not sent again.
      scheduler.changed();
    })
    .catch(() => {});
  // Token refreshes write only the connection store; they change nothing worth backing up.
  onWrite((stores) => {
    if (stores.some((s) => s !== 'storage')) scheduler.changed();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') scheduler.leaving();
  });
  addEventListener('online', () => scheduler.retry());
}

export interface BackupStatus {
  on: boolean;
  /** The time of the last upload. */
  at?: number;
}

export async function backupStatus(): Promise<BackupStatus> {
  const at = (await getSetting<BackupState>(await getDb(), STATE))?.at;
  return { on: (await storedKey()) !== undefined, ...(at !== undefined ? { at } : {}) };
}

export const backUpNow = (): Promise<UploadOutcome> => scheduler.now();

/** Keeps the key for later uploads and uploads at once with it. */
async function useKey(key: BackupKey): Promise<UploadOutcome> {
  await setSetting(await getDb(), KEY, key);
  return scheduler.now();
}

/** A new password: a fresh key, uploaded at once. */
export async function changeBackupPassword(password: string): Promise<UploadOutcome> {
  return useKey(await deriveBackupKey(password));
}

/** Stops the automatic backup and forgets its key; the file in the storage stays. */
export async function stopBackup(): Promise<void> {
  const db = await getDb();
  // An upload already running would otherwise finish after the key is gone.
  await scheduler.settled();
  await deleteSetting(db, KEY);
  await deleteSetting(db, STATE);
}

export type FetchFailure = { ok: false; reason: 'invalid' | 'password' | StorageErrorKind };

/**
 * Reads and opens the backup in the connected storage; nothing is written here. Only the
 * encrypted format counts: a plain file in that folder was not written by this app.
 */
export async function fetchBackup(password: string): Promise<{ ok: true; data: BackupData; key: BackupKey } | FetchFailure> {
  const found = await connectedStorage();
  if (found?.state !== 'ready') return { ok: false, reason: 'auth' };
  let text: string;
  try {
    text = new TextDecoder().decode(await found.provider.read(BACKUP_FILE));
  } catch (e) {
    return { ok: false, reason: e instanceof StorageError ? e.kind : 'other' };
  }
  if (!isEncryptedBackup(text)) return { ok: false, reason: 'invalid' };
  const read = await readBackup(text, password);
  if (!read.ok) return read;
  if (!read.key) return { ok: false, reason: 'invalid' };
  // A file with fewer rounds than today's does not lower the cost of later uploads.
  const key = read.key.rounds >= BACKUP_ROUNDS ? read.key : await deriveBackupKey(password);
  return { ok: true, data: read.data, key };
}

/**
 * Turns the backup on. A backup already in the storage that opens with this password is
 * merged in first, so nothing in it is lost; one that does not open (another password, or
 * damaged) is replaced only when `replace` says so (`other` asks for that).
 */
export async function startBackup(password: string, replace = false): Promise<'on' | 'other' | StorageErrorKind> {
  const read = await fetchBackup(password);
  if (read.ok) {
    await mergeBackup(await getDb(), read.data);
    await useKey(read.key);
    return 'on';
  }
  if (read.reason === 'password' || read.reason === 'invalid') {
    if (!replace) return 'other';
  } else if (read.reason !== 'missing') return read.reason;
  await useKey(await deriveBackupKey(password));
  return 'on';
}

export type RestoreOutcome = { ok: true; summary: ImportSummary } | FetchFailure;

/**
 * Restores the backup from the connected storage with today's merge by id, and goes on
 * backing up with its key. A wrong password writes nothing. `fresh`: a new device, whose
 * untouched profiles take the backup's.
 */
export async function restoreFromStorage(password: string, fresh: boolean): Promise<RestoreOutcome> {
  const read = await fetchBackup(password);
  if (!read.ok) return read;
  const summary = await mergeBackup(await getDb(), read.data, { fresh });
  await setSetting(await getDb(), KEY, read.key);
  return { ok: true, summary };
}
