import { intimateRatings, type IntimateActivity } from '../domain/intimate';
import { cleanRelationshipNeeds, type RelationshipNeed } from '../domain/share';
import { envelopeSender, openFrom, sealFor, unb64url } from '../sync/crypto';
import type { Db } from './db';
import { getIdentity, type Peer } from './peers';
import { deviceKey, listRecordsOf, putRecord, sealRecord, type Vaulted } from './vault';

export const TOPIC_MAX = 120;
/** The longest "contact me only if" text of a boundary. */
export const CONTACT_IF_MAX = 80;
export const ANSWERS = ['now', 'later', 'not-now'] as const;
/** The answers to a help call: on my way, I will call, not now. */
export const HELP_ANSWERS = ['coming', 'call', 'cant'] as const;
const ALL_ANSWERS: readonly string[] = [...ANSWERS, ...HELP_ANSWERS];
export type TalkAnswer = (typeof ANSWERS)[number] | (typeof HELP_ANSWERS)[number];

/** What travels, sealed for one paired person. */
export type TalkBody =
  /** "Let's talk", with an optional topic. */
  | { type: 'ask'; topic?: string }
  /** The reply to an ask (`replyTo` is its id) or to a shared entry flagged "let's talk" (`entry:<time>`). */
  | { type: 'answer'; replyTo: string; answer: TalkAnswer }
  /** "I need you now." */
  | { type: 'help' }
  /** "I need space until `until`" (epoch ms), with an optional "contact me only if". */
  | { type: 'boundary'; until: number; contactIf?: string }
  /** The sender ends a boundary early (`replyTo` is its id). */
  | { type: 'boundary-end'; replyTo: string }
  /** One private record shared with this person only; no text, and the sender keeps no copy of its content. */
  | ({ type: 'record' } & SharedRecord);

/** What of a private record travels: the needs of a partner record, the ratings of an intimate one. */
export type SharedRecord =
  | { record: 'partner'; miss: RelationshipNeed[]; give: RelationshipNeed[] }
  | { record: 'intimate'; desire?: number; satisfaction?: number; activity?: IntimateActivity };

/** A talk message as one profile stores it. */
export type TalkMessage = TalkBody & {
  /** `<profileId>:<msgId>`; the same message arriving twice is stored once. */
  id: string;
  /** Id of the message as the sender made it, what `replyTo` names. */
  msgId: string;
  profileId: string;
  peerId: string;
  /** `in` from the peer, `out` from this profile. */
  dir: 'in' | 'out';
  time: number;
};

export type TalkReceived =
  | { kind: 'talk'; peer: Peer; message: TalkMessage; fresh: boolean }
  | { kind: 'unknown' }
  | { kind: 'invalid' };

const ID_RE = /^[A-Za-z0-9:_-]{1,60}$/;

const storeId = (profileId: string, msgId: string): string => `${profileId}:${msgId}`;

/** A wire body from untrusted JSON, or null. */
function readBody(raw: unknown): (TalkBody & { msgId: string; time: number }) | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !ID_RE.test(r.id) || typeof r.time !== 'number' || !Number.isFinite(r.time)) return null;
  const base = { msgId: r.id, time: r.time };
  if (r.type === 'help') return { ...base, type: 'help' };
  if (r.type === 'boundary' && typeof r.until === 'number' && Number.isFinite(r.until)) {
    const contactIf = typeof r.contactIf === 'string' ? r.contactIf.trim().slice(0, CONTACT_IF_MAX) : '';
    return { ...base, type: 'boundary', until: r.until, ...(contactIf ? { contactIf } : {}) };
  }
  if (r.type === 'boundary-end' && typeof r.replyTo === 'string' && ID_RE.test(r.replyTo)) {
    return { ...base, type: 'boundary-end', replyTo: r.replyTo };
  }
  if (r.type === 'record' && r.record === 'partner') {
    const list = (v: unknown): RelationshipNeed[] => cleanRelationshipNeeds(Array.isArray(v) ? v : []);
    return { ...base, type: 'record', record: 'partner', miss: list(r.miss), give: list(r.give) };
  }
  if (r.type === 'record' && r.record === 'intimate') {
    return { ...base, type: 'record', record: 'intimate', ...intimateRatings(r) };
  }
  if (r.type === 'ask') {
    const topic = typeof r.topic === 'string' ? r.topic.trim().slice(0, TOPIC_MAX) : '';
    return { ...base, type: 'ask', ...(topic ? { topic } : {}) };
  }
  if (r.type === 'answer' && typeof r.replyTo === 'string' && ID_RE.test(r.replyTo) && ALL_ANSWERS.includes(r.answer as string)) {
    return { ...base, type: 'answer', replyTo: r.replyTo, answer: r.answer as TalkAnswer };
  }
  return null;
}

const SHARED_TALK_DAYS = 7;
const SHARED_TALK_MAX = 8;

/**
 * The talk requests and answers this profile sent one peer lately, as wire bodies for the state
 * file: with no relay the file is the only road a topic or an answer has. Help calls and diary
 * notes never ride along.
 */
export async function sharedTalks(db: Db, profileId: string, peer: Peer, now = Date.now()): Promise<unknown[]> {
  return (await listTalks(db, profileId))
    .filter((m) => m.peerId === peer.peerId && m.dir === 'out' && m.type !== 'help' && m.type !== 'record' && m.time >= now - SHARED_TALK_DAYS * 86_400_000)
    .slice(0, SHARED_TALK_MAX)
    .map((m) => ({
      type: m.type,
      id: m.msgId,
      time: m.time,
      ...(m.type === 'ask' && m.topic ? { topic: m.topic } : {}),
      ...(m.type === 'answer' ? { replyTo: m.replyTo, answer: m.answer } : {}),
      ...(m.type === 'boundary' ? { until: m.until, ...(m.contactIf ? { contactIf: m.contactIf } : {}) } : {}),
      ...(m.type === 'boundary-end' ? { replyTo: m.replyTo } : {}),
    }));
}

/** Stores the talk bodies a peer's state file carried; what is already stored stays as it is. */
export async function ingestTalks(db: Db, profileId: string, peer: Peer, raw: unknown, now = Date.now()): Promise<boolean> {
  const have = new Set(await db.getAllKeys('talks'));
  const key = await deviceKey(db, profileId);
  const fresh: Vaulted[] = [];
  for (const item of Array.isArray(raw) ? raw.slice(0, SHARED_TALK_MAX) : []) {
    const body = readBody(item);
    if (!body || body.type === 'help' || body.type === 'record') continue;
    const { msgId, time, ...rest } = body;
    const id = storeId(profileId, msgId);
    if (have.has(id)) continue;
    have.add(id);
    fresh.push(await sealRecord<'talks'>(key, { ...rest, id, msgId, profileId, peerId: peer.peerId, dir: 'in', time: Math.min(time, now) }));
  }
  const tx = db.transaction('talks', 'readwrite');
  for (const v of fresh) await tx.store.put(v);
  await tx.done;
  return fresh.length > 0;
}

/** A new message for one peer and its sealed bytes; store it with `saveTalk` once it is sent. */
export async function sealTalk(
  db: Db,
  profileId: string,
  peer: Peer,
  body: TalkBody,
  now = Date.now(),
): Promise<{ message: TalkMessage; bytes: Uint8Array<ArrayBuffer> }> {
  const msgId = crypto.randomUUID();
  const kept: TalkBody =
    body.type !== 'record' ? body : body.record === 'partner' ? { type: 'record', record: 'partner', miss: [], give: [] } : { type: 'record', record: 'intimate' };
  const message: TalkMessage = { ...kept, id: storeId(profileId, msgId), msgId, profileId, peerId: peer.peerId, dir: 'out', time: now };
  const plain = new TextEncoder().encode(JSON.stringify({ ...body, id: msgId, time: now }));
  return { message, bytes: await sealFor(await getIdentity(db, profileId), unb64url(peer.publicKey), plain) };
}

export async function saveTalk(db: Db, message: TalkMessage): Promise<void> {
  await putRecord(db, 'talks', message);
}

/** Opens a sealed talk message from a paired person and stores it unless it is already there. */
export async function receiveTalk(db: Db, profileId: string, bytes: Uint8Array<ArrayBuffer>, now = Date.now()): Promise<TalkReceived> {
  const me = await getIdentity(db, profileId);
  try {
    const from = envelopeSender(me, bytes);
    const peer = from ? await db.get('peers', `${profileId}:${from}`) : undefined;
    if (!peer) return { kind: 'unknown' };
    const body = readBody(JSON.parse(new TextDecoder().decode(await openFrom(me, unb64url(peer.publicKey), bytes))));
    if (!body) return { kind: 'invalid' };
    const { msgId, time, ...rest } = body;
    const message: TalkMessage = {
      ...rest,
      id: storeId(profileId, msgId),
      msgId,
      profileId,
      peerId: peer.peerId,
      dir: 'in',
      // The sender's clock may be wrong: never a time in the future.
      time: Math.min(time, now),
    };
    const fresh = (await db.getKey('talks', message.id)) === undefined;
    if (fresh) await putRecord(db, 'talks', message);
    return { kind: 'talk', peer, message, fresh };
  } catch {
    return { kind: 'invalid' };
  }
}

/** Incoming help calls and talk requests this profile has not answered yet, newest first. */
export function unanswered(talks: readonly TalkMessage[]): TalkMessage[] {
  const key = (peerId: string, id: string): string => `${peerId}|${id}`;
  const answered = new Set(talks.flatMap((m) => (m.type === 'answer' && m.dir === 'out' ? [key(m.peerId, m.replyTo)] : [])));
  return talks
    .filter((m) => m.dir === 'in' && (m.type === 'help' || m.type === 'ask') && !answered.has(key(m.peerId, m.msgId)))
    .sort((a, b) => b.time - a.time);
}

/**
 * The boundaries of one direction still in force at `now`: `in` are the ones paired people set
 * (shown on the home screen), `out` the ones this profile set (it may end them early).
 */
export function activeBoundaries(talks: readonly TalkMessage[], dir: 'in' | 'out', now = Date.now()): (TalkMessage & { type: 'boundary' })[] {
  const ended = new Set(talks.flatMap((m) => (m.type === 'boundary-end' && m.dir === dir ? [`${m.peerId}|${m.replyTo}`] : [])));
  return talks
    .filter((m): m is TalkMessage & { type: 'boundary' } => m.type === 'boundary' && m.dir === dir && m.until > now && !ended.has(`${m.peerId}|${m.msgId}`))
    .sort((a, b) => a.until - b.until);
}

/** Every talk message of a profile, newest first. */
export async function listTalks(db: Db, profileId: string): Promise<TalkMessage[]> {
  return (await listRecordsOf(db, 'talks', profileId)).sort((a, b) => b.time - a.time);
}
