import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { Assembler, type Assembled } from '../sync/qr';
import { openDb, type Db } from './db';
import { saveEntry } from './entries';
import { getIdentity, listPeers, listSnapshots, markPartner, pairingFrames, receive, savePeer, snapshotFrames } from './peers';
import { saveProfile, wipeProfile } from './profiles';

const assemble = (frames: string[]): Assembled => {
  const asm = new Assembler();
  let out: ReturnType<Assembler['add']> = null;
  for (const f of frames) out = asm.add(f);
  if (!out || !('kind' in out)) throw new Error('incomplete');
  return out;
};

async function pair(a: Db, b: Db): Promise<void> {
  for (const [from, to, name] of [[a, b, 'A'], [b, a, 'B']] as const) {
    const got = await receive(to, 'p', assemble(await pairingFrames(from, 'p', name, 100)));
    if (got.kind !== 'card') throw new Error(got.kind);
    await savePeer(to, 'p', got.card, got.card.name);
  }
}

describe('peers', () => {
  it('pairs two devices and delivers a snapshot that only the peer can read', async () => {
    const [a, b, c] = [await openDb('t-peer-a'), await openDb('t-peer-b'), await openDb('t-peer-c')];
    expect((await getIdentity(a, 'p')).id).toBe((await getIdentity(a, 'p')).id);
    expect(await receive(a, 'p', assemble(await pairingFrames(a, 'p', 'A', 1)))).toEqual({ kind: 'self' });
    await pair(a, b);
    const [peerB] = await listPeers(a, 'p');
    expect(peerB?.name).toBe('B');

    await saveEntry(
      a,
      {
        id: 'e1',
        profileId: 'p',
        time: Date.now() - 1000,
        kind: 'mind',
        feelings: [{ conceptId: 'calm', intensity: 4 }],
        bodyStates: [],
        body: [],
        tag: '',
        note: 'a walk helped',
        shareLevel: 'full',
        talk: true,
      },
      { hue: 1, valence: 0 },
    );
    const frames = await snapshotFrames(a, 'p', peerB!);
    expect(frames.join('')).not.toContain('walk');
    const got = await receive(b, 'p', assemble(frames));
    expect(got).toMatchObject({ kind: 'snapshot', stale: false, peer: { name: 'A' } });
    const [stored] = await listSnapshots(b, 'p');
    expect(stored?.snapshot.entries[0]).toMatchObject({ note: 'a walk helped', talk: true });
    // The same snapshot again changes nothing; a stranger cannot read it.
    expect(await receive(b, 'p', assemble(frames))).toMatchObject({ stale: true });
    expect(await receive(c, 'p', assemble(frames))).toEqual({ kind: 'foreign' });

    await wipeProfile(b, 'p');
    expect(await listPeers(b, 'p')).toEqual([]);
    expect(await listSnapshots(b, 'p')).toEqual([]);
  });

  it('sends the question limits only to the peer marked as partner, and only when they are set', async () => {
    const [a, b] = [await openDb('t-limits-a'), await openDb('t-limits-b')];
    await pair(a, b);
    const owner = { id: 'p', name: 'A', kind: 'owner' as const, hue: 1, mode: 'complex' as const, createdAt: 1 };
    await saveProfile(a, { ...owner, questionLimits: { spice: 2, trust: 3 } });
    let tick = 0;
    const sent = async () => {
      const [peerB] = await listPeers(a, 'p');
      await receive(b, 'p', assemble(await snapshotFrames(a, 'p', peerB!, Date.now() + ++tick * 1000)));
      return (await listSnapshots(b, 'p'))[0]?.snapshot.questionLimits;
    };
    expect(await sent()).toBeUndefined();
    await markPartner(a, 'p', (await listPeers(a, 'p'))[0]!.peerId);
    expect(await sent()).toEqual({ spice: 2, trust: 3 });
    await saveProfile(a, { ...owner, questionLimits: { spice: 2, trust: 3 }, off: ['partner'] });
    expect(await sent()).toBeUndefined();
    await saveProfile(a, owner);
    expect(await sent()).toBeUndefined();
    await markPartner(a, 'p', null);
    expect((await listPeers(a, 'p'))[0]?.partner).toBeUndefined();
  });
});
