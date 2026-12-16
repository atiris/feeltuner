import { getDb } from '../data/db';
import { listPeers, type Peer } from '../data/peers';
import { CONTACT_IF_MAX, activeBoundaries, listTalks, type TalkMessage } from '../data/talks';
import { adapter } from './relay-state.svelte';
import { refreshNews } from './people-news.svelte';
import { activeId } from './session.svelte';

/** The "Boundary now" sheet: opened from the menu, shown by the dock. */
export const boundaryUi = $state({ open: false });

/** The choices of "until": minutes from now, or the next morning at eight. */
export const BOUNDARY_UNTIL = ['30', '60', '120', '240', 'morning'] as const;
export type BoundaryUntil = (typeof BOUNDARY_UNTIL)[number];

/** The moment a choice ends, from `now`. */
export function untilOf(choice: BoundaryUntil, now = Date.now()): number {
  if (choice !== 'morning') return now + Number(choice) * 60_000;
  const morning = new Date(now);
  morning.setHours(8, 0, 0, 0);
  if (morning.getTime() <= now) morning.setDate(morning.getDate() + 1);
  return morning.getTime();
}

/** The paired people and the boundaries this profile has running, for the sheet. */
export async function loadBoundaryState(): Promise<{ peers: Peer[]; mine: (TalkMessage & { type: 'boundary' })[] }> {
  const db = await getDb();
  const [peers, talks] = await Promise.all([listPeers(db, activeId()), listTalks(db, activeId())]);
  return { peers, mine: activeBoundaries(talks, 'out') };
}

/** Sends "I need space until ..." to the chosen people; the number that could be reached. */
export async function sendBoundary(peers: readonly Peer[], until: number, contactIf: string): Promise<number> {
  const text = contactIf.trim().slice(0, CONTACT_IF_MAX);
  let sent = 0;
  for (const peer of peers) {
    const message = await adapter()
      .sendTalk(activeId(), JSON.parse(JSON.stringify(peer)), { type: 'boundary', until, ...(text ? { contactIf: text } : {}) })
      .catch(() => null);
    if (message) sent++;
  }
  return sent;
}

/** Ends a running boundary early for the person it went to; false when it could not be sent. */
export async function endBoundary(boundary: TalkMessage, peers: readonly Peer[]): Promise<boolean> {
  const peer = peers.find((p) => p.peerId === boundary.peerId);
  if (!peer) return false;
  const message = await adapter()
    .sendTalk(activeId(), JSON.parse(JSON.stringify(peer)), { type: 'boundary-end', replyTo: boundary.msgId })
    .catch(() => null);
  await refreshNews().catch(() => undefined);
  return message !== null;
}
