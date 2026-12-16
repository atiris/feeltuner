import { getDb } from '../data/db';
import { pairingFrames, receive, snapshotFrames, type Peer, type Received } from '../data/peers';
import { saveTalk, sealTalk, type TalkBody, type TalkMessage } from '../data/talks';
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

  /** Without a server the request is only kept here; the next state file carries it. */
  async sendTalk(profileId: string, peer: Peer, body: Extract<TalkBody, { type: 'ask' | 'answer' | 'record' | 'boundary' | 'boundary-end' }>): Promise<TalkMessage | null> {
    if (body.type === 'record') return null;
    const db = await getDb();
    const { message } = await sealTalk(db, profileId, peer, body);
    await saveTalk(db, message);
    return message;
  }

  async callForHelp(): Promise<boolean> {
    return false;
  }
}

