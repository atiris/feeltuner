import { listPeers, type Peer } from '../data/peers';
import { getDb } from '../data/db';
import { isKidMode } from '../domain/profile';
import { adapter, relayConfig } from './relay-state.svelte';
import { activeId, isGuest, session } from './session.svelte';

/** Whether this person can be reached through the relay that is on now. */
export const reachable = (peer: Peer): boolean => relayConfig.enabled && !!peer.relay && peer.relay.url === relayConfig.url;

/** Hand-overs run one after another, so the snapshot of the latest change is the last to land and replaces older ones. */
let queue: Promise<void> = Promise.resolve();

/** A hand-over that failed (offline, server down), kept until a later one gets through. */
let pending: { talk: boolean } | null = null;

async function send(opts: { talk?: boolean }): Promise<void> {
  if (!relayConfig.enabled || isGuest() || isKidMode(session.profile)) return;
  const talk = opts.talk === true || pending?.talk === true;
  try {
    const profileId = activeId();
    const sync = adapter();
    for (const peer of (await listPeers(await getDb(), profileId)).filter(reachable)) {
      const plain = JSON.parse(JSON.stringify(peer)) as Peer;
      await sync.pushSnapshot(profileId, plain);
      if (talk) await sync.notify(profileId, plain, 'talk');
    }
    pending = null;
  } catch {
    pending = { talk };
  }
}

/** Sends again what an earlier offline or failed hand-over left behind; no-op when nothing waits. */
export function resendPending(): Promise<void> {
  return pending ? shareOut() : Promise.resolve();
}

/**
 * With the relay on, sends the current sealed snapshot to every person reachable through it,
 * silently; with `talk` the people are also woken, because an entry asks to talk. Without the
 * relay, or without anyone paired, nothing happens: QR and files stay a manual hand-over.
 */
export function shareOut(opts: { talk?: boolean } = {}): Promise<void> {
  queue = queue.then(() => send(opts));
  return queue;
}
