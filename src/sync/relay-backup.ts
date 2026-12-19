import { collectBackup, encryptBackupWith, mergeBackup, readBackupWith, type ImportSummary } from '../data/backup';
import { b64, randomBytes } from '../data/crypto';
import { deleteSetting, getDb, getSetting, onWrite, setSetting } from '../data/db';
import { BackupScheduler, type UploadOutcome } from '../storage/backup-sync';
import { b64url, unb64url } from './crypto';

/**
 * The encrypted backup on the relay under a login name (`docs/server-api.md`, Backup
 * accounts). The password never leaves the device: it gives a master key, from which an
 * auth key (the only thing sent, to log in) and an encryption key (which seals the backup in
 * the encrypted export format) are derived. Both are kept as non-extractable CryptoKeys, so
 * later uploads need no password; a session token is fetched when needed.
 */

/** What the relay answers for a name it does not know; registering with it keeps names unguessable. */
export const RELAY_ROUNDS = 600_000;
/**
 * Rounds a relay may ask for at login: fewer would let a hostile relay make the auth key it
 * receives cheaper to guess the password from, more would stall the device.
 */
const ROUNDS_RANGE = [RELAY_ROUNDS, 2_000_000] as const;
const SALT_BYTES = 16;
const KEY_BITS = 256;
const AUTH_INFO = 'feeltuner auth';
const ENC_INFO = 'feeltuner enc';
/** A token is fetched again this long before it runs out. */
const TOKEN_MARGIN_MS = 60_000;

/** Settings key of the stored `RelayAccount`; absent while the relay backup is off. */
const ACCOUNT = 'relayBackup';
/** Settings key of the last upload: its time and the hash of what it held. */
const STATE = 'relayBackupState';

const NAME = /^[a-z0-9._-]{1,32}$/;

/** The login name as the relay keeps it (lowercase), or null when it cannot be one. */
export function cleanName(raw: string): string | null {
  const name = raw.trim().toLowerCase();
  return NAME.test(name) ? name : null;
}

export interface RelayKeys {
  /** HKDF base key; only the auth key is ever derived from it after setup. */
  master: CryptoKey;
  /** AES-GCM key sealing the backup. */
  enc: CryptoKey;
}

const hkdf = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(info) });

/** `master = PBKDF2-SHA256(password, kdfSalt, rounds)`, `encKey = HKDF(master, "feeltuner enc")`. */
export async function deriveRelayKeys(password: string, kdfSalt: Uint8Array<ArrayBuffer>, rounds: number): Promise<RelayKeys> {
  const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: kdfSalt, iterations: rounds }, secret, KEY_BITS),
  );
  const master = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveBits', 'deriveKey']);
  bits.fill(0);
  const enc = await crypto.subtle.deriveKey(hkdf(ENC_INFO), master, { name: 'AES-GCM', length: KEY_BITS }, false, ['encrypt', 'decrypt']);
  return { master, enc };
}

/** `authKey = HKDF(master, "feeltuner auth")`, base64url, what the relay checks at login. */
export async function authKeyOf(master: CryptoKey): Promise<string> {
  return b64url(new Uint8Array(await crypto.subtle.deriveBits(hkdf(AUTH_INFO), master, KEY_BITS)));
}

/** `offline`: no answer at all; else the relay's status and error code. */
export class RelayBackupError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export interface BackupVersion {
  version: number;
  size: number;
  at: number;
}

export interface Session {
  token: string;
  expiresAt: number;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The unsigned account and backup calls of one relay. */
export class BackupAccountClient {
  constructor(
    readonly url: string,
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  private async request(method: string, path: string, init: { json?: unknown; bytes?: Uint8Array<ArrayBuffer>; token?: string } = {}): Promise<Response> {
    const headers: Record<string, string> = {};
    if (init.token) headers.authorization = `Bearer ${init.token}`;
    if (init.json !== undefined) headers['content-type'] = 'application/json';
    if (init.bytes) headers['content-type'] = 'application/octet-stream';
    const body = init.json !== undefined ? JSON.stringify(init.json) : init.bytes;
    const res = await this.fetcher(this.url + path, { method, headers, ...(body === undefined ? {} : { body }) }).catch(() => null);
    if (!res) throw new RelayBackupError(0, 'offline');
    if (res.ok) return res;
    const answer = (await res.json().catch(() => null)) as { error?: unknown } | null;
    throw new RelayBackupError(res.status, typeof answer?.error === 'string' ? answer.error : 'error');
  }

  private async json(method: string, path: string, init?: Parameters<BackupAccountClient['request']>[2]): Promise<unknown> {
    const res = await this.request(method, path, init);
    return res.headers.get('content-type')?.includes('json') ? await res.json().catch(() => null) : null;
  }

  /** The KDF salt and rounds of a name; a made-up but stable answer for an unknown one. */
  async salt(name: string): Promise<{ kdfSalt: Uint8Array<ArrayBuffer>; rounds: number }> {
    const raw = await this.json('GET', `/v1/accounts/${encodeURIComponent(name)}/salt`);
    const rounds = isObject(raw) && isObject(raw.kdf) && raw.kdf.name === 'PBKDF2-SHA256' ? raw.kdf.rounds : undefined;
    let kdfSalt: Uint8Array<ArrayBuffer> | undefined;
    try {
      kdfSalt = isObject(raw) && typeof raw.kdfSalt === 'string' ? unb64url(raw.kdfSalt) : undefined;
    } catch {
      kdfSalt = undefined;
    }
    if (!kdfSalt || kdfSalt.length !== SALT_BYTES || !num(rounds) || !Number.isInteger(rounds) || rounds < ROUNDS_RANGE[0] || rounds > ROUNDS_RANGE[1]) {
      throw new RelayBackupError(502, 'bad_salt');
    }
    return { kdfSalt, rounds };
  }

  /** `pending`: the relay keeps the request until its owner approves it. */
  async register(name: string, kdfSalt: string, rounds: number, authKey: string): Promise<'created' | 'pending'> {
    const raw = await this.json('POST', '/v1/accounts', { json: { name, kdfSalt, rounds, authKey } });
    return isObject(raw) && raw.status === 'pending' ? 'pending' : 'created';
  }

  async login(name: string, authKey: string): Promise<Session> {
    const raw = await this.json('POST', '/v1/sessions', { json: { name, authKey } });
    if (!isObject(raw) || typeof raw.token !== 'string' || !num(raw.expiresAt)) throw new RelayBackupError(502, 'bad_session');
    return { token: raw.token, expiresAt: raw.expiresAt };
  }

  async upload(token: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    await this.request('PUT', '/v1/backup', { token, bytes });
  }

  /** Newest first. */
  async versions(token: string): Promise<BackupVersion[]> {
    const raw = await this.json('GET', '/v1/backup/versions', { token });
    const items = isObject(raw) && Array.isArray(raw.items) ? raw.items : [];
    return items.flatMap((v: unknown) =>
      isObject(v) && num(v.version) && num(v.size) && num(v.at) ? [{ version: v.version, size: v.size, at: v.at }] : [],
    );
  }

  /** One version, or the latest; `null` when the account holds none. */
  async download(token: string, version?: number): Promise<string | null> {
    try {
      const res = await this.request('GET', version === undefined ? '/v1/backup' : `/v1/backup/${version}`, { token });
      return new TextDecoder().decode(await res.arrayBuffer());
    } catch (e) {
      if (e instanceof RelayBackupError && e.status === 404) return null;
      throw e;
    }
  }

  async setLogin(token: string, kdfSalt: string, rounds: number, authKey: string): Promise<void> {
    await this.request('PUT', '/v1/accounts/self', { token, json: { kdfSalt, rounds, authKey } });
  }

  async remove(token: string): Promise<void> {
    await this.request('DELETE', '/v1/accounts/self', { token });
  }
}

/** A login on this device: the keys of one name on one relay. */
export interface RelayAccount extends RelayKeys {
  url: string;
  name: string;
  /** Base64url, as the relay holds it. */
  kdfSalt: string;
  rounds: number;
  /** The relay refused the keys (the password was changed elsewhere): uploads wait for a new login. */
  stale?: true;
}

interface BackupState {
  at: number;
  hash: string;
}

let client: BackupAccountClient | undefined;
const clientFor = (url: string): BackupAccountClient => {
  if (client?.url !== url) client = new BackupAccountClient(url);
  return client;
};

/** The token of the stored account, kept in memory only. */
let session: (Session & { url: string; name: string }) | undefined;

async function tokenFor(account: RelayAccount, fresh = false): Promise<string> {
  if (!fresh && session?.url === account.url && session.name === account.name && session.expiresAt - TOKEN_MARGIN_MS > Date.now()) {
    return session.token;
  }
  session = undefined;
  const s = await clientFor(account.url).login(account.name, await authKeyOf(account.master));
  session = { ...s, url: account.url, name: account.name };
  return s.token;
}

/** Runs a call with the account's token; an expired or revoked token is replaced once. */
async function withToken<T>(account: RelayAccount, call: (token: string) => Promise<T>): Promise<T> {
  try {
    return await call(await tokenFor(account));
  } catch (e) {
    if (!(e instanceof RelayBackupError) || e.code !== 'bad_token') throw e;
    return call(await tokenFor(account, true));
  }
}

async function storedAccount(): Promise<RelayAccount | undefined> {
  const a = await getSetting<RelayAccount>(await getDb(), ACCOUNT);
  return a && a.master instanceof CryptoKey && a.enc instanceof CryptoKey ? a : undefined;
}

async function digest(text: string): Promise<string> {
  return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}

const backedUp = new Set<(at: number) => void>();

/** Calls the listener with the time of each finished upload. */
export function onRelayBackedUp(listener: (at: number) => void): () => void {
  backedUp.add(listener);
  return () => backedUp.delete(listener);
}

/** Seals the whole device backup (private records as stored) with the account's key. */
async function sealFor(account: RelayAccount): Promise<{ bytes: Uint8Array<ArrayBuffer>; hash: string }> {
  const data = await collectBackup(await getDb(), { private: true });
  const text = await encryptBackupWith(data, { key: account.enc, salt: account.kdfSalt, rounds: account.rounds });
  return { bytes: new TextEncoder().encode(text), hash: await digest(JSON.stringify(data)) };
}

/** Set while the account itself changes (stop, delete, new password): scheduled uploads keep off. */
let paused = false;

/** Seals and uploads with this account; `wait` when the relay cannot take it now. */
async function send(account: RelayAccount, force: boolean): Promise<UploadOutcome> {
  const db = await getDb();
  const { bytes, hash } = await sealFor(account);
  if (!force && (await getSetting<BackupState>(db, STATE))?.hash === hash) return 'same';
  try {
    await withToken(account, (token) => clientFor(account.url).upload(token, bytes));
  } catch (e) {
    if (!(e instanceof RelayBackupError)) throw e;
    // Only the account this upload started with is marked; one stopped or replaced meanwhile stays as it is.
    const now = await storedAccount();
    if (e.code === 'bad_login' && now?.kdfSalt === account.kdfSalt) await setSetting(db, ACCOUNT, { ...now, stale: true } satisfies RelayAccount);
    return 'wait';
  }
  const at = Date.now();
  await setSetting(db, STATE, { at, hash } satisfies BackupState);
  backedUp.forEach((fn) => fn(at));
  return 'done';
}

async function upload(force: boolean): Promise<UploadOutcome> {
  const account = paused ? undefined : await storedAccount();
  if (!account) return 'off';
  return account.stale ? 'wait' : send(account, force);
}

const scheduler = new BackupScheduler(upload);

/** Runs a change of the account with scheduled uploads held off, after a running one has finished. */
async function holding<T>(change: () => Promise<T>): Promise<T> {
  paused = true;
  try {
    await scheduler.settled();
    return await change();
  } finally {
    paused = false;
  }
}
let started = false;

/** Watches writes, leaving and coming back online; called once at boot. */
export function startRelayBackupSync(): void {
  if (started) return;
  started = true;
  void getDb()
    .then((db) => getSetting<BackupState>(db, STATE))
    .then((s) => {
      scheduler.last = s?.at;
      scheduler.changed();
    })
    .catch(() => {});
  // Token refreshes of the own storage write only the connection store; nothing worth a backup.
  onWrite((stores) => {
    if (stores.some((s) => s !== 'storage')) scheduler.changed();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') scheduler.leaving();
  });
  addEventListener('online', () => scheduler.retry());
}

export interface RelayBackupStatus {
  /** The login name, while the relay backup is on. */
  name?: string;
  url?: string;
  /** The time of the last upload. */
  at?: number;
  stale?: boolean;
}

export async function relayBackupStatus(): Promise<RelayBackupStatus> {
  const account = await storedAccount();
  const at = (await getSetting<BackupState>(await getDb(), STATE))?.at;
  return account
    ? { name: account.name, url: account.url, ...(at !== undefined ? { at } : {}), ...(account.stale ? { stale: true } : {}) }
    : {};
}

export const relayBackUpNow = (): Promise<UploadOutcome> => scheduler.now();

/**
 * `taken`: the name is someone else's, or this password does not open it (the relay does not say
 * which). `pending`: the account waits for the relay owner's approval; `closed`: the relay takes
 * no new accounts.
 */
export type StartOutcome = 'on' | 'taken' | 'pending' | 'closed' | 'offline' | 'busy' | 'error';

const failureOf = (e: unknown): 'offline' | 'busy' | 'error' => {
  if (!(e instanceof RelayBackupError)) return 'error';
  if (e.status === 0) return 'offline';
  return e.status === 429 ? 'busy' : 'error';
};

/** Keeps the account and its fresh token, then uploads at once. */
async function useAccount(account: RelayAccount, token?: Session): Promise<void> {
  await setSetting(await getDb(), ACCOUNT, account);
  await deleteSetting(await getDb(), STATE);
  if (token) session = { ...token, url: account.url, name: account.name };
}

/**
 * Turns the relay backup on under a name. A new name is registered; a name that exists and
 * opens with this password is logged into, and its latest backup is merged in first so
 * nothing in it is lost.
 */
export async function startRelayBackup(url: string, name: string, password: string): Promise<StartOutcome> {
  const api = clientFor(url);
  try {
    const kdfSalt = randomBytes(SALT_BYTES);
    const keys = await deriveRelayKeys(password, kdfSalt, RELAY_ROUNDS);
    const account: RelayAccount = { url, name, kdfSalt: b64url(kdfSalt), rounds: RELAY_ROUNDS, ...keys };
    try {
      if ((await api.register(name, account.kdfSalt, RELAY_ROUNDS, await authKeyOf(keys.master))) === 'pending') return 'pending';
      await useAccount(account);
    } catch (e) {
      if (e instanceof RelayBackupError && e.code === 'registration_closed') return 'closed';
      if (!(e instanceof RelayBackupError) || e.code !== 'name_taken') throw e;
      const joined = await join(url, name, password);
      if (joined !== 'on') return joined === 'login' ? 'taken' : joined;
    }
  } catch (e) {
    return failureOf(e);
  }
  await scheduler.now();
  return 'on';
}

/** Logs into an existing account, merges its latest backup in and keeps the account. */
async function join(url: string, name: string, password: string): Promise<'on' | LoginFailure['reason']> {
  const login = await logIn(url, name, password);
  if (!login.ok) return login.reason;
  const text = await clientFor(url).download(login.session.token);
  if (text !== null) {
    const read = await readBackupWith(text, login.account.enc);
    if (!read.ok) return 'error';
    await mergeBackup(await getDb(), read.data);
  }
  await useAccount(login.account, login.session);
  return 'on';
}

/**
 * Signs in to an account made on the account portal, never registering one: the backup
 * turns on under it. The keys stay until the backup is turned off, so the sign-in stays too.
 */
export async function signInRelayBackup(url: string, name: string, password: string): Promise<'on' | LoginFailure['reason']> {
  try {
    const joined = await join(url, name, password);
    if (joined !== 'on') return joined;
  } catch (e) {
    return failureOf(e);
  }
  await scheduler.now();
  return 'on';
}

export type LoginFailure = { ok: false; reason: 'login' | 'pending' | 'offline' | 'busy' | 'error' };
export interface Login {
  ok: true;
  account: RelayAccount;
  session: Session;
}

/** Derives the keys from the relay's salt and logs in; nothing is stored. */
export async function logIn(url: string, name: string, password: string): Promise<Login | LoginFailure> {
  const api = clientFor(url);
  try {
    const { kdfSalt, rounds } = await api.salt(name);
    const keys = await deriveRelayKeys(password, kdfSalt, rounds);
    const s = await api.login(name, await authKeyOf(keys.master));
    return { ok: true, account: { url, name, kdfSalt: b64url(kdfSalt), rounds, ...keys }, session: s };
  } catch (e) {
    if (e instanceof RelayBackupError && e.code === 'bad_login') return { ok: false, reason: 'login' };
    if (e instanceof RelayBackupError && e.code === 'account_pending') return { ok: false, reason: 'pending' };
    return { ok: false, reason: failureOf(e) };
  }
}

/** The versions the login's account holds, newest first. */
export const listVersions = (login: Login): Promise<BackupVersion[]> => clientFor(login.account.url).versions(login.session.token);

export type RestoreOutcome = { ok: true; summary: ImportSummary } | { ok: false; reason: 'missing' | 'invalid' | 'offline' | 'busy' | 'error' };

/**
 * Restores one version (the latest when none is chosen) by today's merge by id. A device
 * without a relay backup goes on backing up to this account. `fresh`: a new device, whose
 * untouched profiles take the backup's.
 */
export async function restoreFromRelay(login: Login, version: number | undefined, fresh: boolean): Promise<RestoreOutcome> {
  let text: string | null;
  try {
    text = await clientFor(login.account.url).download(login.session.token, version);
  } catch (e) {
    return { ok: false, reason: failureOf(e) };
  }
  if (text === null) return { ok: false, reason: 'missing' };
  const read = await readBackupWith(text, login.account.enc);
  if (!read.ok) return { ok: false, reason: 'invalid' };
  const summary = await mergeBackup(await getDb(), read.data, { fresh });
  if (fresh || !(await storedAccount())) await useAccount(login.account, login.session);
  return { ok: true, summary };
}

/**
 * A new password: new salt and keys, and at once a backup sealed with them, since the
 * versions on the relay open only with the old key. `pending`: the new password is set,
 * the upload goes with the next chance.
 */
export async function changeRelayPassword(password: string): Promise<'done' | 'pending' | 'offline' | 'busy' | 'error'> {
  const account = await storedAccount();
  if (!account) return 'error';
  const kdfSalt = randomBytes(SALT_BYTES);
  const keys = await deriveRelayKeys(password, kdfSalt, RELAY_ROUNDS);
  const next: RelayAccount = { url: account.url, name: account.name, kdfSalt: b64url(kdfSalt), rounds: RELAY_ROUNDS, ...keys };
  return holding(async () => {
    try {
      const authKey = await authKeyOf(keys.master);
      await withToken(account, (token) => clientFor(account.url).setLogin(token, next.kdfSalt, RELAY_ROUNDS, authKey));
    } catch (e) {
      return failureOf(e);
    }
    // The relay keeps the calling session, so the upload right after needs no new login. The
    // last upload's hash is dropped: a later upload must not skip as `same` with the old key.
    await setSetting(await getDb(), ACCOUNT, next);
    await deleteSetting(await getDb(), STATE);
    return (await send(next, true)) === 'done' ? 'done' : 'pending';
  });
}

async function forget(): Promise<void> {
  session = undefined;
  await deleteSetting(await getDb(), ACCOUNT);
  await deleteSetting(await getDb(), STATE);
}

/** Stops the relay backup on this device and forgets its keys; the backups on the relay stay. */
export const stopRelayBackup = (): Promise<void> => holding(forget);

/** Deletes the account and every version on the relay, then stops here. */
export async function deleteRelayBackup(): Promise<'done' | 'offline' | 'busy' | 'error'> {
  const account = await storedAccount();
  if (!account) return 'error';
  return holding(async () => {
    try {
      await withToken(account, (token) => clientFor(account.url).remove(token));
    } catch (e) {
      return failureOf(e);
    }
    await forget();
    return 'done';
  });
}
