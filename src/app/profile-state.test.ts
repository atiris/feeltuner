import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';

// The lock and the language touch the page; neither has a say in the mode.
vi.mock('./lock-state.svelte', () => ({ settleLock: () => {} }));
vi.mock('./i18n.svelte', () => ({ applyLangSetting: async () => {}, t: (key: string) => key }));
import { getDb } from '../data/db';
import { getProfile } from '../data/profiles';
import { OWNER_ID } from '../domain/profile';
import { dock } from './dock-state.svelte';
import { addProfile, initProfiles, switchProfile } from './profile-state.svelte';
import { session } from './session.svelte';

describe('a mode belongs to its own profile', () => {
  it('adding a child and visiting them leaves my adult mode as it was', async () => {
    await initProfiles();
    expect(dock.kids).toBe(false);
    const mia = await addProfile('Mia', 'child', 120);
    expect(session.profile.id).toBe(OWNER_ID);
    expect(dock.kids).toBe(false);
    await switchProfile(mia.id);
    expect(dock.kids).toBe(true);
    await switchProfile(OWNER_ID);
    expect(dock.kids).toBe(false);
    expect((await getProfile(await getDb(), OWNER_ID))?.level).toBe('full');
  });
});
