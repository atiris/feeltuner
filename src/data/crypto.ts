/** Shared WebCrypto helpers: base64 and AES-GCM with a random 12-byte nonce. */

export const b64 = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

export const unb64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const randomBytes = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(n));

export interface Sealed {
  /** Base64 nonce and ciphertext (with the GCM tag). */
  iv: string;
  data: string;
}

export async function seal(key: CryptoKey, plain: Uint8Array<ArrayBuffer>): Promise<Sealed> {
  const iv = randomBytes(12);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  return { iv: b64(iv), data: b64(data) };
}

/** Throws when the key is wrong or the data was changed. */
export async function open(key: CryptoKey, sealed: Sealed): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(sealed.iv) }, key, unb64(sealed.data)));
}

/** A sealed box kept as bytes, for stores: base64 would cost several times the open time. */
export interface SealedBytes {
  iv: Uint8Array<ArrayBuffer>;
  data: Uint8Array<ArrayBuffer>;
}

export async function sealBytes(key: CryptoKey, plain: Uint8Array<ArrayBuffer>): Promise<SealedBytes> {
  const iv = randomBytes(12);
  return { iv, data: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)) };
}

/** Throws when the key is wrong or the data was changed. */
export async function openSealedBytes(key: CryptoKey, box: SealedBytes): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, key, box.data));
}

export const toSealed = (box: SealedBytes): Sealed => ({ iv: b64(box.iv), data: b64(box.data) });

export const fromSealed = (sealed: Sealed): SealedBytes => ({ iv: unb64(sealed.iv), data: unb64(sealed.data) });

/** A fresh random AES-GCM 256 key; extractable only when it must be wrapped by a PIN. */
export const generateAesKey = (extractable: boolean): Promise<CryptoKey> =>
  crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, extractable, ['encrypt', 'decrypt']);

export const importAesKey = (raw: Uint8Array<ArrayBuffer>, extractable = false): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', raw, 'AES-GCM', extractable, ['encrypt', 'decrypt']);

/** An AES-GCM key from a secret string (PIN or password) and a salt. */
export async function keyFromSecret(secret: string, salt: Uint8Array<ArrayBuffer>, rounds: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
