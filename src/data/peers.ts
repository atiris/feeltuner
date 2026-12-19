import { hasFeature } from '../domain/profile';
import { cleanLimits, type QuestionLimits } from '../domain/questions';
import { buildSnapshot, readSnapshot, type Snapshot } from '../domain/snapshot';
import {
  b64url,
  createIdentity,
  encodeCard,
  envelopeSender,
  exportIdentity,
  importIdentity,
  isEnvelope,
  isPublicKey,
  keyId,
  openFrom,
  readCard,
  safetyCode,
  sealFor,
  unb64url,
  type Identity,
  type IdentityJwk,
  type PairingCard,
  type RelayAddress,
} from '../sync/crypto';
import { deflate, inflate, toFrames, type Assembled } from '../sync/qr';
import { getSetting, identityKey, setSetting, type Db } from './db';
import { listEntries } from './entries';
import { getProfile } from './profiles';
import { getNeedsStatus } from './share';
import { ingestTalks, sharedTalks, type TalkReceived } from './talks';
import { deviceKey, getRecord, listRecordsOf, sealRecord } from './vault';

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
  /**
   * Restored from a backup onto a device that kept its own key pair: this person still seals
   * for the old key, so they scan this profile's code again. Cleared by a new pairing or by
   * the first snapshot from them that opens.
   */
  pairAgain?: true;
  /** The one paired person this profile marked as its partner: only they get its question limits. */
  partner?: true;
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

const peersOf = async (db: Db, profileId: string): Promise<Peer[]> =>
  (await db.getAll('peers')).filter((p) => p.profileId === profileId).sort((a, b) => a.pairedAt - b.pairedAt);

/** The people this profile can exchange with now. */
export async function listPeers(db: Db, profileId: string): Promise<Peer[]> {
  return (await peersOf(db, profileId)).filter((p) => !p.pairAgain);
}

/** People restored from a backup who have to scan this profile's code again. */
export async function listPairAgain(db: Db, profileId: string): Promise<Peer[]> {
  return (await peersOf(db, profileId)).filter((p) => p.pairAgain);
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
    ...(before?.partner ? { partner: true as const } : {}),
  };
  await db.put('peers', peer);
  return peer;
}

/** Marks one paired person as this profile's partner, or nobody with null; at most one is marked. */
export async function markPartner(db: Db, profileId: string, peerId: string | null): Promise<void> {
  const tx = db.transaction('peers', 'readwrite');
  for (const p of await tx.store.getAll()) {
    if (p.profileId !== profileId) continue;
    const { partner: _was, ...rest } = p;
    await tx.store.put(p.peerId === peerId ? { ...rest, partner: true } : rest);
  }
  await tx.done;
}

/** The profile's question limits, only for its marked partner, only when the owner set them with the partner feature on. */
async function limitsFor(db: Db, profileId: string, peer: Peer): Promise<{ questionLimits?: QuestionLimits }> {
  if (!peer.partner) return {};
  const profile = await getProfile(db, profileId);
  const limits = profile?.kind === 'owner' && hasFeature(profile, 'partner') ? cleanLimits(profile.questionLimits) : undefined;
  return limits ? { questionLimits: limits } : {};
}

/** What the encrypted backup carries of the profiles' pairings: their key pairs and paired people. */
export interface Pairings {
  /** Per profile id. */
  identities: Record<string, IdentityJwk>;
  peers: Peer[];
}

export async function collectPairings(db: Db, profileIds: ReadonlySet<string>): Promise<Pairings> {
  const identities: Record<string, IdentityJwk> = {};
  for (const id of profileIds) {
    const me = await getSetting<Identity>(db, identityKey(id));
    if (me) identities[id] = await exportIdentity(me);
  }
  return { identities, peers: (await db.getAll('peers')).filter((p) => profileIds.has(p.profileId)) };
}

/**
 * Restores pairings of the given profiles. A profile without any pairing on this device takes
 * the backup's key pair, so its people go on as before; one with a pairing here keeps its own
 * key, and the backup's people come in marked `pairAgain`. Peers merge by id: one already here
 * is kept as it is. Keys and peers that do not check out are dropped.
 */
export async function restorePairings(
  db: Db,
  profileIds: ReadonlySet<string>,
  { identities, peers }: Pairings,
): Promise<{ added: number; skipped: number }> {
  const keys = new Map<string, Identity>();
  for (const [id, jwk] of Object.entries(identities)) {
    const me = profileIds.has(id) ? await importIdentity(jwk) : null;
    if (me) keys.set(id, me);
  }
  const valid: Peer[] = [];
  for (const p of peers) {
    if (!profileIds.has(p.profileId) || p.id !== recordId(p.profileId, p.peerId)) continue;
    // A real key whose own id is the record's, or a record could pose as someone else.
    try {
      const key = unb64url(p.publicKey);
      if ((await isPublicKey(key)) && (await keyId(key)) === p.peerId) valid.push(p);
    } catch {
      // Not base64url: dropped.
    }
  }
  const sum = { added: 0, skipped: 0 };
  const tx = db.transaction(['peers', 'settings'], 'readwrite');
  const local = await tx.objectStore('peers').getAll();
  const adopted = new Set<string>();
  for (const [id, me] of keys) {
    if (local.some((p) => p.profileId === id)) continue;
    await tx.objectStore('settings').put({ key: identityKey(id), value: me });
    adopted.add(id);
  }
  for (const p of valid) {
    if (local.some((l) => l.id === p.id)) {
      sum.skipped++;
      continue;
    }
    const { pairAgain: _was, ...rest } = p;
    await tx.objectStore('peers').put(adopted.has(p.profileId) && !p.pairAgain ? rest : { ...rest, pairAgain: true });
    sum.added++;
  }
  await tx.done;
  return sum;
}

export async function deletePeer(db: Db, id: string): Promise<void> {
  const profileId = (await db.get('peers', id))?.profileId;
  const talks = profileId === undefined ? [] : await listRecordsOf(db, 'talks', profileId);
  const tx = db.transaction(['peers', 'snapshots', 'talks'], 'readwrite');
  await tx.objectStore('peers').delete(id);
  await tx.objectStore('snapshots').delete(id);
  for (const m of talks) {
    if (`${m.profileId}:${m.peerId}` === id) await tx.objectStore('talks').delete(m.id);
  }
  await tx.done;
}

export async function listSnapshots(db: Db, profileId: string): Promise<ReceivedSnapshot[]> {
  return listRecordsOf(db, 'snapshots', profileId);
}

/** What this profile shares right now, sealed for one peer. */
export async function sealedSnapshot(db: Db, profileId: string, peer: Peer, now = Date.now()): Promise<Uint8Array<ArrayBuffer>> {
  const talks = await sharedTalks(db, profileId, peer, now);
  const snapshot = {
    ...buildSnapshot(await listEntries(db, profileId), await getNeedsStatus(db, profileId), now),
    ...(talks.length ? { talks } : {}),
    ...(await limitsFor(db, profileId, peer)),
  };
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
    const before = await getRecord(db, 'snapshots', peer.id);
    const stale = !!before && before.snapshot.time >= snapshot.time;
    const sealed = stale
      ? null
      : await sealRecord<'snapshots'>(await deviceKey(db, profileId), { id: peer.id, profileId, peerId: peer.peerId, snapshot, receivedAt: now });
    const tx = db.transaction(['snapshots', 'peers'], 'readwrite');
    if (sealed) await tx.objectStore('snapshots').put(sealed);
    // It opened: they sealed it for this profile's current key, so the pairing works again.
    const { pairAgain, ...paired } = peer;
    if (pairAgain) await tx.objectStore('peers').put(paired);
    await tx.done;
    return { kind: 'snapshot', peer: paired, stale };
  } catch {
    return { kind: 'invalid' };
  }
}
