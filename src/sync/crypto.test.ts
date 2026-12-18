import { describe, expect, it } from 'vitest';
import {
  cleanIdentityJwk,
  createIdentity,
  encodeCard,
  envelopeSender,
  exportIdentity,
  importIdentity,
  openFrom,
  readCard,
  typedRelayUrl,
  safetyCode,
  sealFor,
} from './crypto';

const text = (s: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(s);

describe('pairing crypto', () => {
  it('reads a pairing card back and refuses a broken one', async () => {
    const me = await createIdentity();
    const card = await readCard(encodeCard(me, '  Lucia ', 400));
    expect(card).toMatchObject({ id: me.id, name: 'Lucia', hue: 40 });
    expect(card?.publicKey).toEqual(me.publicKey);
    expect(await readCard(text('{"pub":"AAAA","name":"x","hue":1}'))).toBeNull();
    expect(await readCard(text('not json'))).toBeNull();
  });

  it('shows the same safety code on both devices, another one for another key', async () => {
    const [a, b, eve] = [await createIdentity(), await createIdentity(), await createIdentity()];
    const code = await safetyCode(a.publicKey, b.publicKey);
    expect(code).toMatch(/^\d{3} \d{3}$/);
    expect(await safetyCode(b.publicKey, a.publicKey)).toBe(code);
    expect(await safetyCode(a.publicKey, eve.publicKey)).not.toBe(code);
  });

  it('opens a snapshot sealed for me by my peer, in both directions', async () => {
    const [a, b] = [await createIdentity(), await createIdentity()];
    const sealed = await sealFor(a, b.publicKey, text('state of a'));
    expect(envelopeSender(b, sealed)).toBe(a.id);
    expect(new TextDecoder().decode(await openFrom(b, a.publicKey, sealed))).toBe('state of a');
    const back = await sealFor(b, a.publicKey, text('state of b'));
    expect(new TextDecoder().decode(await openFrom(a, b.publicKey, back))).toBe('state of b');
  });

  it('restores a key pair from its JWK, and it still opens what was sealed before', async () => {
    const [a, b] = [await createIdentity(), await createIdentity()];
    const sealed = await sealFor(b, a.publicKey, text('before the backup'));
    const jwk = cleanIdentityJwk(JSON.parse(JSON.stringify(await exportIdentity(a))));
    const back = await importIdentity(jwk!);
    expect(back?.id).toBe(a.id);
    expect(new TextDecoder().decode(await openFrom(back!, b.publicKey, sealed))).toBe('before the backup');
    // A private scalar that does not belong to the public point is refused.
    const other = await exportIdentity(b);
    expect(await importIdentity({ ...jwk!, d: other.d })).toBeNull();
    expect(cleanIdentityJwk({ ...jwk, crv: 'P-384' })).toBeNull();
  });

  it('refuses a changed envelope, a wrong recipient and a forged sender', async () => {
    const [a, b, eve] = [await createIdentity(), await createIdentity(), await createIdentity()];
    const sealed = await sealFor(a, b.publicKey, text('state of a'));
    for (const at of [0, 5, 20, sealed.length - 1]) {
      const bad = sealed.slice();
      bad[at]! ^= 1;
      await expect(openFrom(b, a.publicKey, bad)).rejects.toThrow();
    }
    expect(envelopeSender(eve, sealed)).toBeNull();
    await expect(openFrom(eve, a.publicKey, sealed)).rejects.toThrow();
    // Eve seals with her own key but cannot pass as a.
    const forged = await sealFor(eve, b.publicKey, text('fake'));
    await expect(openFrom(b, a.publicKey, forged)).rejects.toThrow();
  });
});

describe('typedRelayUrl', () => {
  it('adds https when no scheme is typed and rejects plain http', () => {
    expect(typedRelayUrl('feeltuner.pazin.sk')).toBe('https://feeltuner.pazin.sk');
    expect(typedRelayUrl(' https://relay.example/ ')).toBe('https://relay.example');
    expect(typedRelayUrl('http://relay.example')).toBeNull();
    expect(typedRelayUrl('http://localhost:8787')).toBe('http://localhost:8787');
    expect(typedRelayUrl('')).toBeNull();
  });
});
