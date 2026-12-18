import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { b64url, cleanRelayUrl, readCard } from '../sync/crypto';
import { Assembler } from '../sync/qr';
import { getRelayDevice } from '../sync/relay-client';
import { openDb, type Db } from './db';
import { deletePeer, getIdentity, listPeers, pairingFrames, receive, savePeer, snapshotFrames } from './peers';
import { activeBoundaries, listTalks, receiveTalk, saveTalk, sealTalk, unanswered } from './talks';

const RELAY = 'https://relay.example';

async function pair(a: Db, b: Db): Promise<void> {
  for (const [from, to, name] of [[a, b, 'A'], [b, a, 'B']] as const) {
    const device = (await getRelayDevice(from, 'p')).id;
    const asm = new Assembler();
    let out: ReturnType<Assembler['add']> = null;
    for (const f of await pairingFrames(from, 'p', name, 100, { device, url: RELAY })) out = asm.add(f);
    const got = out && 'kind' in out ? await receive(to, 'p', out) : null;
    if (got?.kind !== 'card') throw new Error('no card');
    await savePeer(to, 'p', got.card, got.card.name);
  }
}

describe('relay address', () => {
  it('accepts https and local http only', () => {
    expect(cleanRelayUrl('https://relay.example/')).toBe(RELAY);
    expect(cleanRelayUrl('http://localhost:8787')).toBe('http://localhost:8787');
    for (const bad of ['http://relay.example', 'https://u:p@relay.example', 'https://relay.example/?a=1', 'ftp://x', 5]) {
      expect(cleanRelayUrl(bad)).toBeNull();
    }
  });

  it('travels in the pairing card and is kept on the peer', async () => {
    const [a, b] = [await openDb('t-relay-a'), await openDb('t-relay-b')];
    await pair(a, b);
    const [peer] = await listPeers(b, 'p');
    expect(peer?.relay).toEqual({ device: (await getRelayDevice(a, 'p')).id, url: RELAY });
  });

  it('drops a card address that is not a valid device and url', async () => {
    const me = await getIdentity(await openDb('t-relay-card'), 'p');
    const bytes = new TextEncoder().encode(JSON.stringify({ pub: b64url(me.publicKey), name: 'x', hue: 1, dev: 'short', relay: RELAY }));
    expect((await readCard(bytes))?.relay).toBeUndefined();
  });
});

describe('boundaries', () => {
  it('round-trips, expires and ends early', async () => {
    const [a, b] = [await openDb('t-bound-a'), await openDb('t-bound-b')];
    await pair(a, b);
    const [toB] = await listPeers(a, 'p');
    const [toA] = await listPeers(b, 'p');
    if (!toB || !toA) throw new Error('not paired');
    const now = Date.now();

    const sent = await sealTalk(a, 'p', toB, { type: 'boundary', until: now + 3_600_000, contactIf: `  ${'x'.repeat(200)}  ` });
    await saveTalk(a, sent.message);
    const got = await receiveTalk(b, 'p', sent.bytes);
    if (got.kind !== 'talk' || got.message.type !== 'boundary') throw new Error(got.kind);
    expect(got.message.contactIf).toHaveLength(80);

    const inbox = await listTalks(b, 'p');
    expect(activeBoundaries(inbox, 'in', now)).toHaveLength(1);
    expect(activeBoundaries(inbox, 'in', now + 3_600_001)).toHaveLength(0);
    expect(activeBoundaries(await listTalks(a, 'p'), 'out', now)).toHaveLength(1);

    const end = await sealTalk(a, 'p', toB, { type: 'boundary-end', replyTo: sent.message.msgId });
    await saveTalk(a, end.message);
    expect(activeBoundaries(await listTalks(a, 'p'), 'out', now)).toHaveLength(0);
    await receiveTalk(b, 'p', end.bytes);
    expect(activeBoundaries(await listTalks(b, 'p'), 'in', now)).toHaveLength(0);
  });
});

describe('talk messages', () => {
  it('seals a request that only the peer opens, once, and the answer returns', async () => {
    const [a, b] = [await openDb('t-talk-a'), await openDb('t-talk-b')];
    await pair(a, b);
    const [toB] = await listPeers(a, 'p');
    const [toA] = await listPeers(b, 'p');
    if (!toB || !toA) throw new Error('not paired');

    const ask = await sealTalk(a, 'p', toB, { type: 'ask', topic: '  the move  ' });
    await saveTalk(a, ask.message);
    const first = await receiveTalk(b, 'p', ask.bytes);
    if (first.kind !== 'talk') throw new Error(first.kind);
    expect(first.fresh).toBe(true);
    expect(first.message).toMatchObject({ type: 'ask', topic: 'the move', dir: 'in', peerId: toA.peerId });
    expect(first.message.time).toBeLessThanOrEqual(Date.now());
    expect(await receiveTalk(b, 'p', ask.bytes)).toMatchObject({ kind: 'talk', fresh: false });

    const reply = await sealTalk(b, 'p', toA, { type: 'answer', replyTo: first.message.msgId, answer: 'later' });
    await saveTalk(b, reply.message);
    const back = await receiveTalk(a, 'p', reply.bytes);
    expect(back).toMatchObject({ kind: 'talk', message: { type: 'answer', answer: 'later', replyTo: ask.message.msgId, dir: 'in' } });
    expect((await listTalks(a, 'p')).map((m) => `${m.dir}:${m.type}`).sort()).toEqual(['in:answer', 'out:ask']);

    // A stranger's, and a changed message, are not taken in.
    const c = await openDb('t-talk-c');
    expect((await receiveTalk(c, 'p', ask.bytes)).kind).toBe('unknown');
    const changed = ask.bytes.slice();
    changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
    expect((await receiveTalk(b, 'p', changed)).kind).toBe('invalid');

    await deletePeer(a, toB.id);
    expect(await listTalks(a, 'p')).toEqual([]);
  });

  it('carries a topic and an answer in the state file when there is no relay', async () => {
    const [a, b] = [await openDb('t-talk-file-a'), await openDb('t-talk-file-b')];
    await pair(a, b);
    const [toB] = await listPeers(a, 'p');
    const [toA] = await listPeers(b, 'p');
    if (!toB || !toA) throw new Error('not paired');
    const readFrames = async (db: Db, frames: string[]): Promise<void> => {
      const asm = new Assembler();
      let out: ReturnType<Assembler['add']> = null;
      for (const f of frames) out = asm.add(f);
      if (!out || !('kind' in out)) throw new Error('incomplete');
      expect((await receive(db, 'p', out)).kind).toBe('snapshot');
    };

    await saveTalk(a, (await sealTalk(a, 'p', toB, { type: 'ask', topic: 'the move' })).message);
    await saveTalk(a, (await sealTalk(a, 'p', toB, { type: 'help' })).message);
    await readFrames(b, await snapshotFrames(a, 'p', toB));
    const asked = await listTalks(b, 'p');
    expect(asked.map((m) => m.dir + ':' + m.type)).toEqual(['in:ask']);
    expect(unanswered(asked)).toHaveLength(1);

    await saveTalk(b, (await sealTalk(b, 'p', toA, { type: 'answer', replyTo: asked[0]!.msgId, answer: 'later' })).message);
    await readFrames(a, await snapshotFrames(b, 'p', toA));
    expect(await listTalks(a, 'p')).toHaveLength(3);
    // The same file read twice stores nothing twice.
    await readFrames(b, await snapshotFrames(a, 'p', toB));
    expect(await listTalks(b, 'p')).toHaveLength(2);
  });

  it('lists incoming asks and help calls until they are answered', async () => {
    const [a, b] = [await openDb('t-talk-d'), await openDb('t-talk-e')];
    await pair(a, b);
    const [toB] = await listPeers(a, 'p');
    const [toA] = await listPeers(b, 'p');
    if (!toB || !toA) throw new Error('not paired');
    const help = await sealTalk(a, 'p', toB, { type: 'help' });
    const got = await receiveTalk(b, 'p', help.bytes);
    if (got.kind !== 'talk') throw new Error(got.kind);
    expect(unanswered(await listTalks(b, 'p')).map((m) => m.type)).toEqual(['help']);
    const reply = await sealTalk(b, 'p', toA, { type: 'answer', replyTo: got.message.msgId, answer: 'coming' });
    await saveTalk(b, reply.message);
    expect(unanswered(await listTalks(b, 'p'))).toEqual([]);
    expect(await receiveTalk(a, 'p', reply.bytes)).toMatchObject({ kind: 'talk', message: { answer: 'coming' } });
  });

  it('delivers one private record and keeps none of its content on the sender', async () => {
    const [a, b] = [await openDb('t-talk-f'), await openDb('t-talk-g')];
    await pair(a, b);
    const [toB] = await listPeers(a, 'p');
    if (!toB) throw new Error('not paired');
    const partner = await sealTalk(a, 'p', toB, { type: 'record', record: 'partner', miss: ['romance'], give: ['words', 'touch'] });
    expect(partner.message).toMatchObject({ type: 'record', record: 'partner', miss: [], give: [], dir: 'out' });
    expect(await receiveTalk(b, 'p', partner.bytes)).toMatchObject({
      kind: 'talk',
      message: { type: 'record', record: 'partner', miss: ['romance'], give: ['words', 'touch'], dir: 'in' },
    });

    const intimate = await sealTalk(a, 'p', toB, { type: 'record', record: 'intimate', desire: 9, activity: 'touch', note: 'never sent' } as never);
    expect(intimate.message).toEqual(expect.not.objectContaining({ desire: expect.anything() }));
    const got = await receiveTalk(b, 'p', intimate.bytes);
    expect(JSON.stringify(got)).not.toContain('never sent');
    expect(got).toMatchObject({
      kind: 'talk',
      message: { type: 'record', record: 'intimate', desire: 5, activity: 'touch', dir: 'in' },
    });
    expect(unanswered(await listTalks(b, 'p'))).toEqual([]);
  });
});
