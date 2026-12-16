import type { Peer, Received } from '../data/peers';
import type { TalkBody, TalkMessage } from '../data/talks';
import type { Assembled } from './qr';

/** How a message leaves this device. */
export type Delivery =
  /** The person carries it: show the frames as QR codes or save them as a file. */
  | { via: 'frames'; frames: string[] }
  /** A server took it. */
  | { via: 'sent' };

export interface AdapterStatus {
  kind: 'local' | 'relay';
  /** Whether messages can reach the other person without being carried by hand. */
  online: boolean;
  /** Whether `notify` can reach a phone that is not open. */
  canNotify: boolean;
  /** Whether `callForHelp` is available. */
  canCallForHelp: boolean;
}

/**
 * The only way the app moves data between people. `LocalAdapter` is QR and files; a server
 * adapter implements the same calls over the contract in `docs/server-api.md`.
 */
export interface SyncAdapter {
  status(): AdapterStatus;
  /** What this profile shows the other person so they can add it. */
  pair(profileId: string, name: string, hue: number): Promise<Delivery>;
  /** What this profile shares right now, sealed for one paired person. */
  pushSnapshot(profileId: string, peer: Peer): Promise<Delivery>;
  /**
   * Takes in messages that arrived: the ones handed in (scanned or opened from a file), plus,
   * for a server adapter, whatever waits there. Pairing cards come back for confirmation.
   */
  pullSnapshots(profileId: string, incoming?: Assembled[]): Promise<Received[]>;
  /** A readable-free push: "something new from me" or "I want to talk". False when unavailable. */
  notify(profileId: string, peer: Peer, event: 'state' | 'talk'): Promise<boolean>;
  /** Sends a talk request or answer to one paired person and stores it; null when unavailable. */
  sendTalk(profileId: string, peer: Peer, body: Extract<TalkBody, { type: 'ask' | 'answer' | 'record' | 'boundary' | 'boundary-end' }>): Promise<TalkMessage | null>;
  /** Asks one paired person for help right now. False when unavailable. */
  callForHelp(profileId: string, peer: Peer): Promise<boolean>;
}
