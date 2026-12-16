import { buildSnapshot, readSnapshot, type Snapshot } from '../domain/snapshot';
import {
  b64url,
  createIdentity,
  encodeCard,
  envelopeSender,
  isEnvelope,
  openFrom,
  readCard,
  safetyCode,
  sealFor,
  unb64url,
  type Identity,
  type PairingCard,
  type RelayAddress,
} from '../sync/crypto';
import { deflate, inflate, toFrames, type Assembled } from '../sync/qr';
import { getSetting, identityKey, setSetting, type Db } from './db';
import { listEntries } from './entries';
import { getNeedsStatus } from './share';
import { ingestTalks, sharedTalks, type TalkReceived } from './talks';

/** A person this profile paired with. */
export interface Peer {
  /** `<profileId>:<peerId>` */
  id: string;
  profileId: string;
  peerId: string;
  name: string;
  hue: number;
  /** Base64url raw public key. */
  publicKey: string;
  pairedAt: number;
  /** Where this person is reached through a relay server, when their card said so. */
  relay?: RelayAddress;
}

export interface ReceivedSnapshot {
  id: string;
  profileId: string;
  peerId: string;
  snapshot: Snapshot;
  receivedAt: number;
}

const recordId = (profileId: string, peerId: string): string => `${profileId}:${peerId}`;

/** First-time key pairs being made, so two callers at once never make two. */
const making = new Map<string, Promise<Identity>>();

/** The profile's key pair, made on first need. */
export async function getIdentity(db: Db, profileId: string): Promise<Identity> {
  const stored = await getSetting<Identity>(db, identityKey(profileId));
  if (stored) return stored;
  const key = `${db.name}:${profileId}`;
  let pending = making.get(key);
  if (!pending) {
    pending = (async () => {
      const fresh = await createIdentity();
      await setSetting(db, identityKey(profileId), fresh);
      return fresh;
    })().finally(() => making.delete(key));
    making.set(key, pending);
  }
  return pending;
}

/** The six digits both sides of a pair compare. */
export async function pairSafetyCode(db: Db, profileId: string, peerPublic: Uint8Array<ArrayBuffer>): Promise<string> {
  return safetyCode((await getIdentity(db, profileId)).publicKey, peerPublic);
}

export async function pairingFrames(db: Db, profileId: string, name: string, hue: number, relay?: RelayAddress): Promise<string[]> {
  return toFrames('P', await deflate(encodeCard(await getIdentity(db, profileId), name, hue, relay)));
}

export async function listPeers(db: Db, profileId: string): Promise<Peer[]> {
  return (await db.getAll('peers')).filter((p) => p.profileId === profileId).sort((a, b) => a.pairedAt - b.pairedAt);
}

/** Stores a scanned card; pairing again with the same key only renames. */
export async function savePeer(db: Db, profileId: string, card: PairingCard, name: string, now = Date.now()): Promise<Peer> {
  const id = recordId(profileId, card.id);
  const before = await db.get('peers', id);
  const peer: Peer = {
    id,
    profileId,
    peerId: card.id,
    name: name.trim().slice(0, 40),
    hue: card.hue,
    publicKey: b64url(card.publicKey),
    pairedAt: before?.pairedAt ?? now,
    ...(card.relay ? { relay: card.relay } : {}),
  };
  await db.put('peers', peer);
  return peer;
}

export async function deletePeer(db: Db, id: string): Promise<void> {
  const tx = db.transaction(['peers', 'snapshots', 'talks'], 'readwrite');
  await tx.objectStore('peers').delete(id);
  await tx.objectStore('snapshots').delete(id);
  for (const m of await tx.objectStore('talks').getAll()) {
    if (`${m.profileId}:${m.peerId}` === id) await tx.objectStore('talks').delete(m.id);
  }
  await tx.done;
}

export async function listSnapshots(db: Db, profileId: string): Promise<ReceivedSnapshot[]> {
  return (await db.getAll('snapshots')).filter((s) => s.profileId === profileId);
}

/** What this profile shares right now, sealed for one peer. */
export async function sealedSnapshot(db: Db, profileId: string, peer: Peer, now = Date.now()): Promise<Uint8Array<ArrayBuffer>> {
  const talks = await sharedTalks(db, profileId, peer, now);
  const snapshot = { ...buildSnapshot(await listEntries(db, profileId), await getNeedsStatus(db, profileId), now), ...(talks.length ? { talks } : {}) };
  const plain = await deflate(new TextEncoder().encode(JSON.stringify(snapshot)));
  return sealFor(await getIdentity(db, profileId), unb64url(peer.publicKey), plain);
}

/** The frames of what this profile shares right now, sealed for one peer. */
export async function snapshotFrames(db: Db, profileId: string, peer: Peer, now = Date.now()): Promise<string[]> {
  return toFrames('S', await sealedSnapshot(db, profileId, peer, now));
}

export type Received =
  | Extract<TalkReceived, { kind: 'talk' }>
  | { kind: 'card'; card: PairingCard }
  | { kind: 'self' }
  | { kind: 'snapshot'; peer: Peer; stale: boolean }
  | { kind: 'unknown' }
  | { kind: 'foreign' }
  | { kind: 'invalid' };

/**
 * Reads a whole message: a pairing card to confirm, or a snapshot from a paired person,
 * which is stored unless an equal or newer one is already there.
 */
export async function receive(db: Db, profileId: string, msg: Assembled, now = Date.now()): Promise<Received> {
  const me = await getIdentity(db, profileId);
  try {
    if (msg.kind === 'P') {
      const card = await readCard(await inflate(msg.bytes));
      if (!card) return { kind: 'invalid' };
      return card.id === me.id ? { kind: 'self' } : { kind: 'card', card };
    }
    const from = envelopeSender(me, msg.bytes);
    if (!from) return isEnvelope(msg.bytes) ? { kind: 'foreign' } : { kind: 'invalid' };
    const peer = await db.get('peers', recordId(profileId, from));
    if (!peer) return { kind: 'unknown' };
    const plain = await inflate(await openFrom(me, unb64url(peer.publicKey), msg.bytes));
    const read = readSnapshot(JSON.parse(new TextDecoder().decode(plain)), now);
    if (!read) return { kind: 'invalid' };
    const { talks, ...snapshot } = read;
    await ingestTalks(db, profileId, peer, talks, now);
    const tx = db.transaction('snapshots', 'readwrite');
    const before = await tx.store.get(peer.id);
    const stale = !!before && before.snapshot.time >= snapshot.time;
    if (!stale) await tx.store.put({ id: peer.id, profileId, peerId: peer.peerId, snapshot, receivedAt: now });
    await tx.done;
    return { kind: 'snapshot', peer, stale };
  } catch {
    return { kind: 'invalid' };
  }
}
