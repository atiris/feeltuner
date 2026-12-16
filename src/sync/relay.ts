import { getDb, type Db } from '../data/db';
import { pairingFrames, receive, sealedSnapshot, type Peer, type Received } from '../data/peers';
import { receiveTalk, saveTalk, sealTalk, type TalkBody, type TalkMessage } from '../data/talks';
import type { AdapterStatus, Delivery, SyncAdapter } from './adapter';
import { LocalAdapter } from './local-adapter';
import type { Assembled } from './qr';
import { b64url, unb64url } from './crypto';
import { getRelayDevice, RelayClient } from './relay-client';

/** What the recipient's phone says for a talk blob: the relay sees only this word, never the content. */
export function pushFor(body: TalkBody): 'talk' | 'answer' | 'boundary' | 'none' {
  switch (body.type) {
    case 'answer':
      return 'answer';
    case 'boundary':
      return 'boundary';
    case 'boundary-end':
      return 'none';
    default:
      return 'talk';
  }
}

interface InboxItem {
  id: string;
  kind: 'state' | 'talk' | 'help';
  blob: string;
}

const isInbox = (raw: unknown): raw is { items: InboxItem[] } =>
  typeof raw === 'object' && raw !== null && Array.isArray((raw as { items?: unknown }).items);

/**
 * Partner and family exchange through the opt-in relay (`docs/server-api.md`): sealed blobs
 * go to the other device's inbox and a push wakes it. Anyone paired without a relay address
 * is still reached the local way.
 */
export class RelayAdapter implements SyncAdapter {
  private readonly local = new LocalAdapter();
  private readonly clients = new Map<string, RelayClient>();
  private readonly pulls = new Map<string, Promise<void>>();

  constructor(
    readonly url: string,
    private readonly fetcher?: typeof fetch,
  ) {}

  status(): AdapterStatus {
    return { kind: 'relay', online: true, canNotify: true, canCallForHelp: true };
  }

  private async client(db: Db, profileId: string): Promise<RelayClient> {
    let c = this.clients.get(profileId);
    if (!c) {
      c = new RelayClient(this.url, await getRelayDevice(db, profileId), this.fetcher);
      this.clients.set(profileId, c);
    }
    return c;
  }

  /** The peer's device on this relay, or null when they are reached another way. */
  private target(peer: Peer): string | null {
    return peer.relay?.url === this.url ? peer.relay.device : null;
  }

  async pair(profileId: string, name: string, hue: number): Promise<Delivery> {
    const db = await getDb();
    const device = (await getRelayDevice(db, profileId)).id;
    return { via: 'frames', frames: await pairingFrames(db, profileId, name, hue, { device, url: this.url }) };
  }

  async pushSnapshot(profileId: string, peer: Peer): Promise<Delivery> {
    const to = this.target(peer);
    if (!to) return this.local.pushSnapshot(profileId, peer);
    const db = await getDb();
    const blob = b64url(await sealedSnapshot(db, profileId, peer));
    await (await this.client(db, profileId)).call('PUT', `/v1/snapshots/${to}`, { blob });
    return { via: 'sent' };
  }

  /** One pull at a time per profile: two readers of the same inbox would both take an item and the second delete would fail. */
  async pullSnapshots(profileId: string, incoming: Assembled[] = []): Promise<Received[]> {
    // What the person handed in never waits for the relay.
    const handed = await this.local.pullSnapshots(profileId, incoming);
    const run = (this.pulls.get(profileId) ?? Promise.resolve()).then(() => this.pullOnce(profileId, handed, incoming.length > 0));
    this.pulls.set(profileId, run.then(() => undefined, () => undefined));
    return run;
  }

  private async pullOnce(profileId: string, handed: Received[], wasHandedIn: boolean): Promise<Received[]> {
    const db = await getDb();
    const client = await this.client(db, profileId);
    let inbox: unknown;
    try {
      inbox = await client.call('GET', '/v1/snapshots');
    } catch (e) {
      // What the person just handed in (a pairing or state file) never depends on the relay.
      if (wasHandedIn) return handed;
      throw e;
    }
    if (!isInbox(inbox)) return handed;
    const got: Received[] = [];
    for (const item of inbox.items) {
      let bytes: Uint8Array<ArrayBuffer>;
      try {
        bytes = unb64url(item.blob);
      } catch {
        await client.call('DELETE', `/v1/snapshots/${item.id}`);
        continue;
      }
      const r: Received =
        item.kind === 'state' ? await receive(db, profileId, { kind: 'S', bytes }) : await receiveTalk(db, profileId, bytes);
      // From someone not paired here yet: it waits on the server (30 days) for the pairing.
      if (r.kind !== 'unknown') await client.call('DELETE', `/v1/snapshots/${item.id}`);
      got.push(r);
    }
    return [...handed, ...got];
  }

  async notify(profileId: string, peer: Peer, event: 'state' | 'talk'): Promise<boolean> {
    const to = this.target(peer);
    if (!to) return false;
    try {
      await (await this.client(await getDb(), profileId)).call('POST', `/v1/notify/${to}`, { event });
      return true;
    } catch {
      return false;
    }
  }

  async sendTalk(profileId: string, peer: Peer, body: Extract<TalkBody, { type: 'ask' | 'answer' | 'record' | 'boundary' | 'boundary-end' }>): Promise<TalkMessage | null> {
    return this.sendSealed(profileId, peer, body, 'talk');
  }

  async callForHelp(profileId: string, peer: Peer): Promise<boolean> {
    return (await this.sendSealed(profileId, peer, { type: 'help' }, 'help').catch(() => null)) !== null;
  }

  /**
   * Subscribes this browser to pushes for the profile's device. `ask` shows the permission
   * prompt, so it needs a tap; without it a permission not yet granted gives `denied`.
   */
  async enablePush(profileId: string, ask: boolean): Promise<'on' | 'denied' | 'unsupported'> {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return 'unsupported';
    }
    if (Notification.permission !== 'granted' && (!ask || (await Notification.requestPermission()) !== 'granted')) return 'denied';
    const client = await this.client(await getDb(), profileId);
    const { publicKey } = (await client.plain('GET', '/v1/push/key')) as { publicKey: string };
    const key = unb64url(publicKey);
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    const current = sub?.options.applicationServerKey;
    if (sub && (!current || b64url(new Uint8Array(current)) !== publicKey)) {
      await sub.unsubscribe();
      sub = null;
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await client.call('PUT', '/v1/push', sub.toJSON());
    return 'on';
  }

  private async sendSealed(profileId: string, peer: Peer, body: TalkBody, route: 'talk' | 'help'): Promise<TalkMessage | null> {
    const to = this.target(peer);
    if (!to) return null;
    const db = await getDb();
    const { message, bytes } = await sealTalk(db, profileId, peer, body);
    await (await this.client(db, profileId)).call('POST', `/v1/${route}/${to}`, route === 'talk' ? { blob: b64url(bytes), push: pushFor(body) } : { blob: b64url(bytes) });
    await saveTalk(db, message);
    return message;
  }
}
