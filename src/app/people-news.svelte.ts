import { getDb } from '../data/db';
import { listPeers, type Peer } from '../data/peers';
import { listTalks, unanswered, type TalkAnswer, type TalkMessage } from '../data/talks';
import { isKidMode } from '../domain/profile';
import { adapter, loadRelay, relayConfig } from './relay-state.svelte';
import { activeId, isGuest, session } from './session.svelte';

/** How often the app looks for waiting messages while it is open. */
const PULL_MS = 60_000;

export interface OpenItem {
  message: TalkMessage;
  peer: Peer;
}

/** Who this profile is paired with and what from them waits for an answer; `arrived` counts the pulls that brought something, so an open page knows to reload. */
export const news = $state<{ peers: number; open: OpenItem[]; arrived: number }>({ peers: 0, open: [], arrived: 0 });

const allowed = (): boolean => !isGuest() && !isKidMode(session.profile);

/** Reads the stored people and messages of the active profile. */
export async function refreshNews(): Promise<void> {
  if (!allowed()) {
    news.peers = 0;
    news.open = [];
    return;
  }
  const db = await getDb();
  const [peers, talks] = await Promise.all([listPeers(db, activeId()), listTalks(db, activeId())]);
  news.peers = peers.length;
  news.open = unanswered(talks).flatMap((message) => {
    const peer = peers.find((p) => p.peerId === message.peerId);
    return peer ? [{ message, peer }] : [];
  });
}

/** Takes in what waits on the relay (a quiet no-op when it is off or unreachable), then refreshes. */
export async function pullNews(): Promise<void> {
  if (!allowed()) return;
  try {
    if (relayConfig.enabled) {
      const got = await adapter().pullSnapshots(activeId());
      if (got.some((r) => r.kind === 'snapshot' || r.kind === 'talk')) news.arrived++;
    }
  } catch {
    // Offline or the server is down: the next round tries again.
  }
  await refreshNews().catch(() => undefined);
}

/** Answers an incoming help call or talk request; false when it could not be sent. */
export async function answerNews(item: OpenItem, answer: TalkAnswer): Promise<boolean> {
  const sent = await adapter()
    .sendTalk(activeId(), $state.snapshot(item.peer), { type: 'answer', replyTo: item.message.msgId, answer })
    .catch(() => null);
  await refreshNews().catch(() => undefined);
  return sent !== null;
}

/** Looks for news now, when the app comes back into view and every minute while it is open. */
export function startNews(): () => void {
  void loadRelay().then(pullNews);
  const timer = setInterval(() => void pullNews(), PULL_MS);
  const onVisible = (): void => {
    if (document.visibilityState === 'visible') void pullNews();
  };
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
