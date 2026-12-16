import { getSetting, relayDeviceKey, type Db } from '../data/db';
import { b64url } from './crypto';

const CURVE = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const;

/** One profile's device on a relay: an ECDSA key pair that never leaves the device. */
export interface RelayDevice {
  /** Base64url of the raw public point, what the server and the peers call the device. */
  id: string;
  privateKey: CryptoKey;
}

/** The profile's relay device, made on first need. Separate from its pairing key. */
export async function getRelayDevice(db: Db, profileId: string): Promise<RelayDevice> {
  const stored = await getSetting<RelayDevice>(db, relayDeviceKey(profileId));
  if (stored) return stored;
  const pair = await crypto.subtle.generateKey(CURVE, false, ['sign', 'verify']);
  const device = { id: b64url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))), privateKey: pair.privateKey };
  // A concurrent first call may have stored one meanwhile; the stored one wins.
  const tx = db.transaction('settings', 'readwrite');
  const raced = (await tx.store.get(relayDeviceKey(profileId)))?.value as RelayDevice | undefined;
  if (!raced) await tx.store.put({ key: relayDeviceKey(profileId), value: device });
  await tx.done;
  return raced ?? device;
}

export class RelayError extends Error {
  readonly status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

/** Signed requests of one device to one relay (`docs/server-api.md`, Authentication). */
export class RelayClient {
  private registered = false;

  constructor(
    readonly url: string,
    private readonly device: RelayDevice,
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
    private readonly now: () => number = Date.now,
  ) {}

  /** Registers the device once per client; the server treats a repeat as a no-op. */
  async register(): Promise<void> {
    if (this.registered) return;
    await this.plain('POST', '/v1/devices', { publicKey: this.device.id });
    this.registered = true;
  }

  async plain(method: string, path: string, body?: unknown): Promise<unknown> {
    const res = await this.fetcher(this.url + path, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
    });
    return this.read(res);
  }

  /** A signed call; registers the device first. */
  async call(method: string, path: string, body?: unknown): Promise<unknown> {
    await this.register();
    const bytes = body === undefined ? new Uint8Array(0) : new TextEncoder().encode(JSON.stringify(body));
    const time = String(this.now());
    const hash = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
    const message = new TextEncoder().encode(`${method}\n${path}\n${time}\n${hash}`);
    const signature = b64url(new Uint8Array(await crypto.subtle.sign(SIGN, this.device.privateKey, message)));
    const res = await this.fetcher(this.url + path, {
      method,
      headers: {
        'x-device': this.device.id,
        'x-time': time,
        'x-signature': signature,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: bytes }),
    });
    return this.read(res);
  }

  private async read(res: Response): Promise<unknown> {
    if (res.ok) return res.status === 204 ? null : await res.json().catch(() => null);
    const code = (await res.json().catch(() => null)) as { error?: unknown } | null;
    throw new RelayError(res.status, typeof code?.error === 'string' ? code.error : 'error');
  }
}
