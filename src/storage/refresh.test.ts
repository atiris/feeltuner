import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDb } from '../data/db';
import { Dropbox } from './dropbox';
import { GoogleDrive } from './google';
import { loadTokens, saveTokens } from './oauth';
import { OneDrive } from './onedrive';
import type { ProviderId } from './provider';

const NOW = 1_800_000_000_000;

interface Call {
  url: string;
  init: RequestInit;
}

/** A fetch that records every call and answers from the routes in order of their prefix. */
function mockFetch(routes: [string, () => Response][]): { fetch: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetcher = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    const route = routes.find(([prefix]) => url.startsWith(prefix));
    if (!route) throw new TypeError(`offline: ${url}`);
    return route[1]();
  }) as typeof fetch;
  return { fetch: fetcher, calls };
}

const json = (value: unknown, status = 200): Response => new Response(JSON.stringify(value), { status });

let n = 0;
async function setup(provider: ProviderId, expiresAt: number, refreshToken?: string) {
  const db = await openDb(`t-refresh-${n++}`);
  await saveTokens(db, { provider, accessToken: 'old', expiresAt, refreshToken });
  return db;
}

const form = (call: Call): URLSearchParams => call.init.body as URLSearchParams;
const auth = (call: Call): string | undefined => (call.init.headers as Record<string, string>).Authorization;

describe('token refresh', () => {
  it('Dropbox renews an expired token with its refresh token and uses the new one', async () => {
    const db = await setup('dropbox', NOW - 1, 'r1');
    const { fetch, calls } = mockFetch([
      ['https://api.dropboxapi.com/oauth2/token', () => json({ access_token: 'new', expires_in: 14400 })],
      ['https://content.dropboxapi.com/2/files/upload', () => json({})],
    ]);
    const p = new Dropbox({ appKey: 'key', redirectUri: 'https://app.example.test/', db: async () => db, fetch, now: () => NOW });
    await p.write('backup', new Uint8Array([1]));
    expect(Object.fromEntries(form(calls[0]!))).toEqual({ grant_type: 'refresh_token', refresh_token: 'r1', client_id: 'key' });
    expect(auth(calls[1]!)).toBe('Bearer new');
    expect(await loadTokens(db, 'dropbox')).toMatchObject({ accessToken: 'new', refreshToken: 'r1', expiresAt: NOW + 14_400_000 });
  });

  it('a fresh token is used without renewing it', async () => {
    const db = await setup('dropbox', NOW + 3_600_000, 'r1');
    const { fetch, calls } = mockFetch([['https://content.dropboxapi.com/2/files/download', () => new Response(new Uint8Array([9]))]]);
    const p = new Dropbox({ appKey: 'key', redirectUri: 'x', db: async () => db, fetch, now: () => NOW });
    expect(await p.read('backup')).toEqual(new Uint8Array([9]));
    expect(calls.map((c) => c.url)).toEqual(['https://content.dropboxapi.com/2/files/download']);
  });

  it('a refused refresh asks for a tap and keeps the connection', async () => {
    const db = await setup('dropbox', NOW - 1, 'dead');
    const { fetch } = mockFetch([['https://api.dropboxapi.com/oauth2/token', () => json({ error: 'invalid_grant' }, 400)]]);
    const p = new Dropbox({ appKey: 'key', redirectUri: 'x', db: async () => db, fetch, now: () => NOW });
    expect(await p.restore()).toBe('needs-tap');
    expect(await loadTokens(db, 'dropbox')).toMatchObject({ refreshToken: 'dead' });
  });

  it('being offline while renewing is offline, not a tap', async () => {
    const db = await setup('dropbox', NOW - 1, 'r1');
    const p = new Dropbox({ appKey: 'key', redirectUri: 'x', db: async () => db, fetch: mockFetch([]).fetch, now: () => NOW });
    await expect(p.restore()).rejects.toMatchObject({ kind: 'offline' });
  });

  it('OneDrive stores the rotated refresh token and asks for the same scope', async () => {
    const db = await setup('onedrive', NOW - 1, 'r1');
    const { fetch, calls } = mockFetch([
      ['https://login.microsoftonline.com/common/oauth2/v2.0/token', () => json({ access_token: 'new', expires_in: 3600, refresh_token: 'r2' })],
    ]);
    const p = new OneDrive({ clientId: 'cid', redirectUri: 'x', db: async () => db, fetch, now: () => NOW });
    expect(await p.restore()).toBe('ready');
    expect(form(calls[0]!).get('scope')).toBe('openid profile offline_access Files.ReadWrite.AppFolder');
    expect(await loadTokens(db, 'onedrive')).toMatchObject({ accessToken: 'new', refreshToken: 'r2' });
  });

  it('concurrent requests share one renewal, so a rotated refresh token is spent once', async () => {
    const db = await setup('onedrive', NOW - 1, 'r1');
    const { fetch, calls } = mockFetch([
      ['https://login.microsoftonline.com/', () => json({ access_token: 'new', expires_in: 3600, refresh_token: 'r2' })],
    ]);
    const p = new OneDrive({ clientId: 'cid', redirectUri: 'x', db: async () => db, fetch, now: () => NOW });
    expect(await Promise.all([p.restore(), p.restore()])).toEqual(['ready', 'ready']);
    expect(calls).toHaveLength(1);
  });

  it('OneDrive names the account from the ID token of the sign-in', async () => {
    const db = await openDb(`t-refresh-${n++}`);
    const claims = btoa(JSON.stringify({ preferred_username: 'misty@example.test' })).replace(/=+$/, '');
    const { fetch } = mockFetch([
      ['https://login.microsoftonline.com/', () => json({ access_token: 'a', expires_in: 3600, refresh_token: 'r', id_token: `h.${claims}.s` })],
    ]);
    const p = new OneDrive({ clientId: 'cid', redirectUri: 'x', db: async () => db, fetch, now: () => NOW });
    await p.complete({ state: 's', code: 'c' }, { provider: 'onedrive', state: 's', verifier: 'v', returnTo: '#/', redirectUri: 'x' });
    expect(await p.account()).toBe('misty@example.test');
  });

  it('Google has no refresh: an expired token asks for a tap without a request', async () => {
    const db = await setup('google', NOW - 1);
    const { fetch, calls } = mockFetch([]);
    const p = new GoogleDrive({ clientId: 'cid', redirectUri: 'x', db: async () => db, fetch, now: () => NOW });
    expect(await p.restore()).toBe('needs-tap');
    await expect(p.read('backup')).rejects.toMatchObject({ kind: 'auth' });
    expect(calls).toEqual([]);
  });
});
