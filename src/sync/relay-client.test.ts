import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDb } from '../data/db';
import { b64url, unb64url } from './crypto';
import { pushFor } from './relay';
import { getRelayDevice, RelayClient, RelayError } from './relay-client';

const VERIFY = { name: 'ECDSA', hash: 'SHA-256' } as const;

interface Seen {
  method: string;
  path: string;
  headers: Record<string, string>;
  body: Uint8Array<ArrayBuffer>;
}

/** A relay stand-in that records every request and answers by a handler. */
function fakeRelay(answer: (s: Seen) => Response = () => new Response(null, { status: 204 })) {
  const seen: Seen[] = [];
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = init?.body;
    const s: Seen = {
      method: init?.method ?? 'GET',
      path: String(input).replace('https://relay.test', ''),
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: typeof body === 'string' ? new TextEncoder().encode(body) : ((body as Uint8Array<ArrayBuffer> | undefined) ?? new Uint8Array(0)),
    };
    seen.push(s);
    return answer(s);
  }) as typeof fetch;
  return { seen, fetcher };
}

async function signedOk(s: Seen, deviceId: string): Promise<boolean> {
  const key = await crypto.subtle.importKey('raw', unb64url(deviceId), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const hash = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', s.body)));
  const message = new TextEncoder().encode(`${s.method}\n${s.path}\n${s.headers['x-time']}\n${hash}`);
  return crypto.subtle.verify(VERIFY, key, unb64url(s.headers['x-signature']!), message);
}

describe('relay device', () => {
  it('is made once per profile and kept', async () => {
    const db = await openDb('t-relay-device');
    const a = await getRelayDevice(db, 'p1');
    expect((await getRelayDevice(db, 'p1')).id).toBe(a.id);
    expect((await getRelayDevice(db, 'p2')).id).not.toBe(a.id);
    db.close();
  });
});

describe('relay client', () => {
  it('registers once and signs method, path, time and body hash', async () => {
    const db = await openDb('t-relay-sign');
    const device = await getRelayDevice(db, 'p');
    const { seen, fetcher } = fakeRelay();
    const client = new RelayClient('https://relay.test', device, fetcher, () => 1234);
    await client.call('PUT', '/v1/snapshots/x', { blob: 'abc' });
    await client.call('GET', '/v1/snapshots');
    expect(seen.map((s) => `${s.method} ${s.path}`)).toEqual(['POST /v1/devices', 'PUT /v1/snapshots/x', 'GET /v1/snapshots']);
    const [, put, get] = seen;
    expect(put!.headers['x-time']).toBe('1234');
    expect(put!.headers['x-device']).toBe(device.id);
    expect(await signedOk(put!, device.id)).toBe(true);
    expect(await signedOk(get!, device.id)).toBe(true);
    db.close();
  });

  it('breaks the signature when the body, path or time changes', async () => {
    const db = await openDb('t-relay-tamper');
    const device = await getRelayDevice(db, 'p');
    const { seen, fetcher } = fakeRelay();
    await new RelayClient('https://relay.test', device, fetcher, () => 50).call('PUT', '/v1/snapshots/x', { blob: 'abc' });
    const put = seen[1]!;
    expect(await signedOk({ ...put, body: new TextEncoder().encode('{"blob":"abd"}') }, device.id)).toBe(false);
    expect(await signedOk({ ...put, path: '/v1/snapshots/y' }, device.id)).toBe(false);
    expect(await signedOk({ ...put, headers: { ...put.headers, 'x-time': '51' } }, device.id)).toBe(false);
    db.close();
  });

  it('raises the server code as a RelayError', async () => {
    const db = await openDb('t-relay-error');
    const device = await getRelayDevice(db, 'p');
    const { fetcher } = fakeRelay((s) =>
      s.path === '/v1/devices' ? new Response(null, { status: 204 }) : Response.json({ error: 'stale' }, { status: 401 }),
    );
    const err = await new RelayClient('https://relay.test', device, fetcher).call('GET', '/v1/snapshots').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(RelayError);
    expect(err).toMatchObject({ status: 401, message: 'stale' });
    db.close();
  });

  it('retries registration after a failure', async () => {
    const db = await openDb('t-relay-retry');
    const device = await getRelayDevice(db, 'p');
    let fail = true;
    const { seen, fetcher } = fakeRelay(() => (fail ? new Response(null, { status: 503 }) : new Response(null, { status: 204 })));
    const client = new RelayClient('https://relay.test', device, fetcher);
    await expect(client.register()).rejects.toThrow();
    fail = false;
    await client.register();
    await client.register();
    expect(seen).toHaveLength(2);
    db.close();
  });
});

describe('pushFor', () => {
  it('names the push per talk message type', () => {
    expect(pushFor({ type: 'answer', replyTo: 'x', answer: 'now' })).toBe('answer');
    expect(pushFor({ type: 'boundary', until: 1 })).toBe('boundary');
    expect(pushFor({ type: 'boundary-end', replyTo: 'x' })).toBe('none');
    expect(pushFor({ type: 'ask' })).toBe('talk');
    expect(pushFor({ type: 'record', record: 'intimate' })).toBe('talk');
  });
});
