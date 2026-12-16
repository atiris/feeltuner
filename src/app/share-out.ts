import { listPeers, type Peer } from '../data/peers';
import { getDb } from '../data/db';
import { isKidMode } from '../domain/profile';
import { adapter, relayConfig } from './relay-state.svelte';
import { activeId, isGuest, session } from './session.svelte';

/** Whether this person can be reached through the relay that is on now. */
export const reachable = (peer: Peer): boolean => relayConfig.enabled && !!peer.relay && peer.relay.url === relayConfig.url;

/** Hand-overs run one after another, so the snapshot of the latest change is the last to land and replaces older ones. */
let queue: Promise<void> = Promise.resolve();

async function send(opts: { talk?: boolean }): Promise<void> {
  if (!relayConfig.enabled || isGuest() || isKidMode(session.profile)) return;
  try {
    const profileId = activeId();
    const sync = adapter();
    for (const peer of (await listPeers(await getDb(), profileId)).filter(reachable)) {
      const plain = JSON.parse(JSON.stringify(peer)) as Peer;
      await sync.pushSnapshot(profileId, plain);
      if (opts.talk) await sync.notify(profileId, plain, 'talk');
    }
  } catch {
    // Offline or the server is down: the person can still send by hand from the people page.
  }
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
