import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { RECO_KEEP, type RecoEvent } from '../domain/reco-log';
import { collectBackup, mergeBackup } from './backup';
import { openDb } from './db';
import { OWNER_ID } from '../domain/profile';
import { listReco, saveReco } from './reco-log';

const ev = (id: string, profileId: string, time: number): RecoEvent => ({
  id,
  profileId,
  time,
  scenarioId: 'box_breathing',
  variant: 'short',
  engine: 'rules',
  reasons: ['feeling'],
  taken: false,
  districtBefore: null,
});

describe('recommendation log storage', () => {
  it('upserts by id per profile, keeps the newest and travels in the backup', async () => {
    const db = await openDb('t-reco-log');
    await saveReco(db, OWNER_ID, [ev('b', OWNER_ID, 2), ev('a', OWNER_ID, 1), ev('x', 'other', 1)]);
    await saveReco(db, OWNER_ID, [{ ...ev('a', OWNER_ID, 1), taken: true, helped: 'yes' }]);
    expect((await listReco(db, OWNER_ID)).map((e) => [e.id, e.helped])).toEqual([['a', 'yes'], ['b', undefined]]);
    expect(await listReco(db, 'other')).toEqual([]);

    await saveReco(db, OWNER_ID, Array.from({ length: RECO_KEEP }, (_, i) => ev(`n${i}`, OWNER_ID, 10 + i)));
    expect((await listReco(db, OWNER_ID)).length).toBe(RECO_KEEP);
    expect((await listReco(db, OWNER_ID)).some((e) => e.id === 'a')).toBe(false);

    const data = await collectBackup(db);
    expect(data.reco?.[OWNER_ID]?.length).toBe(RECO_KEEP);
    const fresh = await openDb('t-reco-log-restore');
    await mergeBackup(fresh, data);
    expect((await listReco(fresh, OWNER_ID)).length).toBe(RECO_KEEP);
    db.close();
    fresh.close();
  });
});
