import { getDb } from '../data/db';
import { listPeers, listSnapshots, type Peer } from '../data/peers';
import { activeBoundaries, listTalks, unanswered, type TalkAnswer } from '../data/talks';
import { isKidMode } from '../domain/profile';
import { adapter, loadRelay, relayConfig } from './relay-state.svelte';
import { activeId, isGuest, session } from './session.svelte';
import { resendPending, shareOut } from './share-out';

/** How often the app looks for waiting messages while it is open. */
const PULL_MS = 60_000;

export interface OpenItem {
  /** Unique among the open items. */
  id: string;
  type: 'help' | 'ask';
  topic?: string;
  /** What an answer refers to: a message id, or `entry:<time>` for a talk-flagged shared entry. */
  replyTo: string;
  peer: Peer;
}

/** A boundary a paired person set: "I need space until ...", shown until it ends. */
export interface BoundaryItem {
  id: string;
  peer: Peer;
  until: number;
  contactIf?: string;
}

/**
 * Who this profile is paired with and what from them waits for an answer; `arrived` counts the pulls
 * that brought something, so an open page knows to reload; `dropped` lists the profiles whose pull threw
 * away something that could not be read, until the People page has told the person.
 */
export const news = $state<{ peers: number; open: OpenItem[]; boundaries: BoundaryItem[]; arrived: number; dropped: string[] }>({
  peers: 0,
  open: [],
  boundaries: [],
  arrived: 0,
  dropped: [],
});

/** Notes what one relay pull of a profile brought, for whichever page is open. */
export function notePulled(profileId: string, got: { kind: string }[]): void {
  if (got.some((r) => r.kind === 'snapshot' || r.kind === 'talk')) news.arrived++;
  if (got.some((r) => r.kind === 'invalid') && !news.dropped.includes(profileId)) news.dropped.push(profileId);
}

const allowed = (): boolean => !isGuest() && !isKidMode(session.profile);

/** Reads the stored people and messages of the active profile. */
export async function refreshNews(): Promise<void> {
  if (!allowed()) {
    news.peers = 0;
    news.open = [];
    news.boundaries = [];
    return;
  }
  const db = await getDb();
  const [peers, talks, snaps] = await Promise.all([
    listPeers(db, activeId()),
    listTalks(db, activeId()),
    listSnapshots(db, activeId()),
  ]);
  news.peers = peers.length;
  const asked = unanswered(talks).flatMap((m): OpenItem[] => {
    const peer = peers.find((p) => p.peerId === m.peerId);
    return peer && (m.type === 'help' || m.type === 'ask')
      ? [{ id: m.id, type: m.type, ...(m.type === 'ask' && m.topic ? { topic: m.topic } : {}), replyTo: m.msgId, peer }]
      : [];
  });
  // A talk flag on a shared entry is a request too; the same answer clears it.
  const flagged = peers.flatMap((peer): OpenItem[] => {
    const e = snaps.find((s) => s.peerId === peer.peerId)?.snapshot.entries.find((x) => x.talk);
    if (!e) return [];
    const replyTo = `entry:${e.time}`;
    const done = talks.some((m) => m.peerId === peer.peerId && m.type === 'answer' && m.dir === 'out' && m.replyTo === replyTo);
    return done ? [] : [{ id: `${peer.peerId}|${replyTo}`, type: 'ask', replyTo, peer }];
  });
  news.open = [...asked, ...flagged];
  news.boundaries = activeBoundaries(talks, 'in').flatMap((m): BoundaryItem[] => {
    const peer = peers.find((p) => p.peerId === m.peerId);
    return peer ? [{ id: m.id, peer, until: m.until, ...(m.contactIf ? { contactIf: m.contactIf } : {}) }] : [];
  });
}

/** Takes in what waits on the relay (a quiet no-op when it is off or unreachable), then refreshes. */
export async function pullNews(): Promise<void> {
  if (!allowed()) return;
  await resendPending();
  try {
    if (relayConfig.enabled) {
      const id = activeId();
      notePulled(id, await adapter().pullSnapshots(id));
    }
  } catch {
    // Offline or the server is down: the next round tries again.
  }
  await refreshNews().catch(() => undefined);
}

/** Answers an incoming help call or talk request; false when it could not be sent. */
export async function answerNews(item: OpenItem, answer: TalkAnswer): Promise<boolean> {
  const sent = await adapter()
    .sendTalk(activeId(), $state.snapshot(item.peer), { type: 'answer', replyTo: item.replyTo, answer })
    .catch(() => null);
  await refreshNews().catch(() => undefined);
  return sent !== null;
}

/** Looks for news now, when the app comes back into view and every minute while it is open. */
export function startNews(): () => void {
  void loadRelay().then(async () => {
    await shareOut();
    await pullNews();
  });
  const timer = setInterval(() => void pullNews(), PULL_MS);
  const onVisible = (): void => {
    if (document.visibilityState === 'visible') void pullNews();
  };
  const onOnline = (): void => void resendPending();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onOnline);
  };
}
