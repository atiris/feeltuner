import { getDb } from '../data/db';
import { pairingFrames, receive, snapshotFrames, type Peer, type Received } from '../data/peers';
import type { AdapterStatus, Delivery, SyncAdapter } from './adapter';
import type { Assembled } from './qr';

/** Partner and family exchange without a server: the person carries QR codes and files. */
export class LocalAdapter implements SyncAdapter {
  status(): AdapterStatus {
    return { kind: 'local', online: false, canNotify: false, canCallForHelp: false };
  }

  async pair(profileId: string, name: string, hue: number): Promise<Delivery> {
    return { via: 'frames', frames: await pairingFrames(await getDb(), profileId, name, hue) };
  }

  async pushSnapshot(profileId: string, peer: Peer): Promise<Delivery> {
    return { via: 'frames', frames: await snapshotFrames(await getDb(), profileId, peer) };
  }

  async pullSnapshots(profileId: string, incoming: Assembled[] = []): Promise<Received[]> {
    const db = await getDb();
    return Promise.all(incoming.map((msg) => receive(db, profileId, msg)));
  }

  async notify(): Promise<boolean> {
    return false;
  }

  async callForHelp(): Promise<boolean> {
    return false;
  }
}

/** The adapter the app uses; the opt-in relay replaces it here. */
export const syncAdapter: SyncAdapter = new LocalAdapter();
