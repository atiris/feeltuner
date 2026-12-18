import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { encryptBackupWith, readBackupWith, type BackupData } from '../data/backup';
import { importAesKey, open, seal } from '../data/crypto';
import { unb64url } from './crypto';
import { authKeyOf, BackupAccountClient, cleanName, deriveRelayKeys, logIn, RelayBackupError, relayBackupStatus, startRelayBackup } from './relay-backup';

// Computed apart from WebCrypto with Node's pbkdf2Sync and hkdfSync (empty HKDF salt).
const VECTOR = {
  password: 'correct horse battery',
  salt: new Uint8Array(16).fill(7),
  rounds: 1000,
  auth: 'RmEGoXK4DMSW8AwqURMM8c6LmjeATxXK0y4tMy0s2mI',
  enc: '7AEzzhg7BEH4RvguqJnPV_uSEwM3qXcwcFkadIZuYpg',
};

const data: BackupData = { profiles: [], entries: [], events: [], people: [], groups: [], needs: {} };

describe('relay backup keys', () => {
  it('derive the contract vectors', async () => {
    const keys = await deriveRelayKeys(VECTOR.password, VECTOR.salt, VECTOR.rounds);
    expect(await authKeyOf(keys.master)).toBe(VECTOR.auth);
    // What the derived key seals opens with the vector's raw encryption key.
    const sealed = await seal(keys.enc, new TextEncoder().encode('hello'));
    const plain = await open(await importAesKey(unb64url(VECTOR.enc)), sealed);
    expect(new TextDecoder().decode(plain)).toBe('hello');
  });

  it('are never extractable', async () => {
    const keys = await deriveRelayKeys(VECTOR.password, VECTOR.salt, VECTOR.rounds);
    expect(keys.master.extractable).toBe(false);
    expect(keys.enc.extractable).toBe(false);
  });

  it('from a wrong password neither log in nor open the backup', async () => {
    const keys = await deriveRelayKeys(VECTOR.password, VECTOR.salt, VECTOR.rounds);
    const wrong = await deriveRelayKeys('correct horse battery!', VECTOR.salt, VECTOR.rounds);
    expect(await authKeyOf(wrong.master)).not.toBe(VECTOR.auth);
    const text = await encryptBackupWith(data, { key: keys.enc, salt: 'BwcHBwcHBwcHBwcHBwcHBw', rounds: VECTOR.rounds });
    expect(await readBackupWith(text, wrong.enc)).toEqual({ ok: false, reason: 'password' });
    expect(await readBackupWith(text, keys.enc)).toEqual({ ok: true, data });
  });
});

describe('BackupAccountClient', () => {
  const answering = (body: unknown, status = 200) =>
    new BackupAccountClient('https://relay.test', (async () =>
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })) as typeof fetch);

  it('refuses a salt answer a hostile relay could stall the device with', async () => {
    const kdfSalt = 'BwcHBwcHBwcHBwcHBwcHBw';
    await expect(answering({ kdfSalt, kdf: { name: 'PBKDF2-SHA256', rounds: 600_000 } }).salt('alex')).resolves.toMatchObject({ rounds: 600_000 });
    await expect(answering({ kdfSalt, kdf: { name: 'PBKDF2-SHA256', rounds: 50_000_000 } }).salt('alex')).rejects.toThrow('bad_salt');
    // Fewer rounds than registration uses would make the sent auth key cheaper to guess from.
    await expect(answering({ kdfSalt, kdf: { name: 'PBKDF2-SHA256', rounds: 100_000 } }).salt('alex')).rejects.toThrow('bad_salt');
    await expect(answering({ kdfSalt: 'AAAA', kdf: { name: 'PBKDF2-SHA256', rounds: 600_000 } }).salt('alex')).rejects.toThrow('bad_salt');
  });

  it('reports the relay error code, and no answer as offline', async () => {
    await expect(answering({ error: 'bad_login' }, 401).login('alex', 'x')).rejects.toMatchObject({ status: 401, code: 'bad_login' });
    const down = new BackupAccountClient('https://relay.test', (() => Promise.reject(new TypeError('down'))) as typeof fetch);
    await expect(down.login('alex', 'x')).rejects.toEqual(new RelayBackupError(0, 'offline'));
  });

  it('maps a waiting or closed registration to its own outcome and keeps no account', async () => {
    const answers = (status: number, body: unknown) =>
      vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));
    answers(202, { status: 'pending' });
    await expect(startRelayBackup('https://pending.test', 'alex', 'password1')).resolves.toBe('pending');
    answers(403, { error: 'registration_closed' });
    await expect(startRelayBackup('https://closed.test', 'alex', 'password1')).resolves.toBe('closed');
    expect(await relayBackupStatus()).toEqual({});
    const json = { 'content-type': 'application/json' };
    // A taken name whose account still waits: the login says so.
    const kdfSalt = 'BwcHBwcHBwcHBwcHBwcHBw';
    vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
      const path = new URL(input).pathname;
      if (path === '/v1/accounts') return new Response('{"error":"name_taken"}', { status: 409, headers: json });
      if (init?.method === 'POST') return new Response('{"error":"account_pending"}', { status: 403, headers: json });
      return new Response(JSON.stringify({ kdfSalt, kdf: { name: 'PBKDF2-SHA256', rounds: 600_000 } }), { status: 200, headers: json });
    });
    await expect(startRelayBackup('https://waiting.test', 'alex', 'password1')).resolves.toBe('pending');
    await expect(logIn('https://waiting.test', 'alex', 'password1')).resolves.toEqual({ ok: false, reason: 'pending' });
    vi.unstubAllGlobals();
  });

  it('keeps login names to what the relay accepts', () => {
    expect(cleanName('  Alex.K ')).toBe('alex.k');
    expect(cleanName('i')).toBe('i');
    expect(cleanName('a'.repeat(32))).toBe('a'.repeat(32));
    expect(cleanName('a'.repeat(33))).toBeNull();
    expect(cleanName('alex k')).toBeNull();
  });
});
