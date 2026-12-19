/**
 * Device-to-device crypto for partner and family exchange: an ECDH P-256 key pair per
 * profile, a pairing card carrying its public key, and AES-GCM envelopes for snapshots
 * with a key both sides derive from ECDH + HKDF. No server ever sees a key.
 */

const CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const;
const ENVELOPE_VERSION = 1;
/** Bytes of a key id: the start of the SHA-256 of the raw public key. */
const ID_BYTES = 16;
const IV_BYTES = 12;
const HEADER_BYTES = 1 + 2 * ID_BYTES;
const NAME_MAX = 40;
const HKDF_INFO = new TextEncoder().encode('feeltuner snapshot v1');

export interface Identity {
  /** Base64url key id. */
  id: string;
  /** Raw (uncompressed point) public key. */
  publicKey: Uint8Array<ArrayBuffer>;
  /** Extractable only so the encrypted backup can carry it (`exportIdentity`); otherwise used through WebCrypto alone. */
  privateKey: CryptoKey;
}

/** The parts of a P-256 private key in JWK form that a backup carries. */
export interface IdentityJwk {
  kty: 'EC';
  crv: 'P-256';
  d: string;
  x: string;
  y: string;
}

/** What one device shows the other when they pair. */
export interface PairingCard {
  id: string;
  publicKey: Uint8Array<ArrayBuffer>;
  name: string;
  hue: number;
  /** Where the sender can be reached through a relay server. */
  relay?: RelayAddress;
}

/** A device on a relay server: its device id and the server URL. */
export interface RelayAddress {
  device: string;
  url: string;
}

const RELAY_URL_MAX = 200;
/** The URL without a trailing slash when it is https (or http on this machine, for development), else null. */
export function cleanRelayUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > RELAY_URL_MAX) return null;
  try {
    const u = new URL(raw.trim());
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) return null;
    if (u.username || u.password || u.search || u.hash) return null;
    return u.origin + u.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/** The server the apps use unless the person names their own. */
export const DEFAULT_RELAY_URL = 'https://api.feeltuner.com';

// Not allowed yet (owner, 2026-12-19): another relay address stays hidden. Only the e2e build
// (VITE_OWN_RELAY=1) shows the field, to reach its local test relay.
export const OWN_RELAY_ALLOWED = import.meta.env.VITE_OWN_RELAY === '1';

/** A relay address as typed by a person: https:// is added when no scheme is given, then the usual rules apply. */
export function typedRelayUrl(raw: string): string | null {
  const text = raw.trim();
  return cleanRelayUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
}

/** A relay address from a device id and a URL as cards and backups carry them, or undefined. */
export function cleanRelayAddress(device: unknown, url: unknown): RelayAddress | undefined {
  const clean = cleanRelayUrl(url);
  return clean && typeof device === 'string' && /^[A-Za-z0-9_-]{80,100}$/.test(device) ? { device, url: clean } : undefined;
}

export const b64url = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Throws on anything that is not base64url. */
export const unb64url = (s: string): Uint8Array<ArrayBuffer> => {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('not base64url');
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
};

const idBytes = async (publicKey: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', publicKey)).slice(0, ID_BYTES);

export const keyId = async (publicKey: Uint8Array<ArrayBuffer>): Promise<string> => b64url(await idBytes(publicKey));

/** Imports a peer's raw public key; throws when it is not a P-256 point. */
const importPublic = (raw: Uint8Array<ArrayBuffer>): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', raw, CURVE, false, []);

/** Whether the bytes are a raw P-256 public point. */
export async function isPublicKey(raw: Uint8Array<ArrayBuffer>): Promise<boolean> {
  try {
    await importPublic(raw);
    return true;
  } catch {
    return false;
  }
}

export async function createIdentity(): Promise<Identity> {
  const pair = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']);
  const publicKey = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { id: await keyId(publicKey), publicKey, privateKey: pair.privateKey };
}

/** The key pair as JWK, for the encrypted backup only. */
export async function exportIdentity(me: Identity): Promise<IdentityJwk> {
  const { d, x, y } = await crypto.subtle.exportKey('jwk', me.privateKey);
  if (!d || !x || !y) throw new Error('incomplete key');
  return { kty: 'EC', crv: 'P-256', d, x, y };
}

const COORD_BYTES = 32;

/** The JWK shape a backup may carry, or null; `importIdentity` checks the key itself. */
export function cleanIdentityJwk(raw: unknown): IdentityJwk | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { kty, crv, d, x, y } = raw as Record<string, unknown>;
  if (kty !== 'EC' || crv !== 'P-256') return null;
  const part = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);
  return part(d) && part(x) && part(y) ? { kty, crv, d, x, y } : null;
}

/**
 * A key pair from a backup, or null when the parts do not form one: the private scalar must
 * match the public point, checked by one ECDH exchange with a throwaway key in each direction.
 */
export async function importIdentity(jwk: IdentityJwk): Promise<Identity | null> {
  try {
    const x = unb64url(jwk.x);
    const y = unb64url(jwk.y);
    if (x.length !== COORD_BYTES || y.length !== COORD_BYTES) return null;
    const publicKey = new Uint8Array(1 + 2 * COORD_BYTES);
    publicKey[0] = 4;
    publicKey.set(x, 1);
    publicKey.set(y, 1 + COORD_BYTES);
    const privateKey = await crypto.subtle.importKey('jwk', { ...jwk, ext: true }, CURVE, true, ['deriveBits']);
    const probe = await crypto.subtle.generateKey(CURVE, false, ['deriveBits']);
    const mine = await crypto.subtle.deriveBits({ name: 'ECDH', public: probe.publicKey }, privateKey, 256);
    const theirs = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPublic(publicKey) }, probe.privateKey, 256);
    if (b64url(new Uint8Array(mine)) !== b64url(new Uint8Array(theirs))) return null;
    return { id: await keyId(publicKey), publicKey, privateKey };
  } catch {
    return null;
  }
}

export const encodeCard = (me: Identity, name: string, hue: number, relay?: RelayAddress): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(
    JSON.stringify({ pub: b64url(me.publicKey), name: name.slice(0, NAME_MAX), hue, ...(relay ? { dev: relay.device, relay: relay.url } : {}) }),
  );

/** A pairing card from scanned bytes, or null when it is not a valid one. */
export async function readCard(bytes: Uint8Array<ArrayBuffer>): Promise<PairingCard | null> {
  try {
    const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (typeof raw !== 'object' || raw === null) return null;
    const { pub, name, hue, dev, relay } = raw as Record<string, unknown>;
    if (typeof pub !== 'string' || typeof name !== 'string' || typeof hue !== 'number' || !Number.isFinite(hue)) return null;
    const publicKey = unb64url(pub);
    await importPublic(publicKey);
    const address = cleanRelayAddress(dev, relay);
    return {
      id: await keyId(publicKey),
      publicKey,
      name: name.trim().slice(0, NAME_MAX),
      hue: ((Math.round(hue) % 360) + 360) % 360,
      ...(address ? { relay: address } : {}),
    };
  } catch {
    return null;
  }
}

/**
 * Six digits both devices of a pair show alike, from both public keys in a fixed order;
 * comparing them catches a pairing file swapped on its way.
 */
export async function safetyCode(a: Uint8Array<ArrayBuffer>, b: Uint8Array<ArrayBuffer>): Promise<string> {
  const [first, second] = [a, b].sort((x, y) => (b64url(x) < b64url(y) ? -1 : 1));
  const both = new Uint8Array(first!.length + second!.length);
  both.set(first!, 0);
  both.set(second!, first!.length);
  const n = new DataView(await crypto.subtle.digest('SHA-256', both)).getUint32(0) % 1_000_000;
  const digits = String(n).padStart(6, '0');
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

/** The AES key two devices share: ECDH, then HKDF salted with both key ids in a fixed order. */
async function sharedKey(me: Identity, peerPublic: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await importPublic(peerPublic) }, me.privateKey, 256);
  const ids = [await idBytes(me.publicKey), await idBytes(peerPublic)].sort((a, b) => (b64url(a) < b64url(b) ? -1 : 1));
  const salt = new Uint8Array(2 * ID_BYTES);
  salt.set(ids[0]!, 0);
  salt.set(ids[1]!, ID_BYTES);
  const base = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: HKDF_INFO },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Envelope: version, sender id, recipient id (the header, authenticated), nonce, ciphertext. */
export async function sealFor(
  me: Identity,
  peerPublic: Uint8Array<ArrayBuffer>,
  plain: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  const header = new Uint8Array(HEADER_BYTES);
  header[0] = ENVELOPE_VERSION;
  header.set(await idBytes(me.publicKey), 1);
  header.set(await idBytes(peerPublic), 1 + ID_BYTES);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await sharedKey(me, peerPublic);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, plain));
  const out = new Uint8Array(HEADER_BYTES + IV_BYTES + data.length);
  out.set(header, 0);
  out.set(iv, HEADER_BYTES);
  out.set(data, HEADER_BYTES + IV_BYTES);
  return out;
}

/** Whether the bytes have the shape of an envelope of this version, for anyone. */
export function isEnvelope(bytes: Uint8Array): boolean {
  return bytes.length > HEADER_BYTES + IV_BYTES && bytes[0] === ENVELOPE_VERSION;
}

/** The sender's key id, read before decrypting to find its public key. Null when it is no envelope for me. */
export function envelopeSender(me: Identity, bytes: Uint8Array): string | null {
  if (!isEnvelope(bytes)) return null;
  if (b64url(bytes.subarray(1 + ID_BYTES, HEADER_BYTES)) !== me.id) return null;
  return b64url(bytes.subarray(1, 1 + ID_BYTES));
}

/** Throws when the envelope was not sealed by this peer for me, or was changed. */
export async function openFrom(
  me: Identity,
  peerPublic: Uint8Array<ArrayBuffer>,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  if (envelopeSender(me, bytes) !== (await keyId(peerPublic))) throw new Error('not from this peer');
  const key = await sharedKey(me, peerPublic);
  return new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(HEADER_BYTES, HEADER_BYTES + IV_BYTES), additionalData: bytes.slice(0, HEADER_BYTES) },
      key,
      bytes.slice(HEADER_BYTES + IV_BYTES),
    ),
  );
}
