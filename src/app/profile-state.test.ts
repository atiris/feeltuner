import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';

// The lock and the language touch the page; neither has a say in the mode.
vi.mock('./lock-state.svelte', () => ({ settleLock: () => {} }));
vi.mock('./i18n.svelte', () => ({ applyLangSetting: async () => {}, t: (key: string) => key }));
import { getDb } from '../data/db';
import { getProfile } from '../data/profiles';
import { OWNER_ID, shownMode } from '../domain/profile';
import { addChild, chooseFeature, chooseMode, featureOn, initProfiles, switchProfile } from './profile-state.svelte';
import { session } from './session.svelte';

describe('a mode belongs to its own profile', () => {
  it('adding a child and visiting them leaves my complex mode as it was', async () => {
    await initProfiles();
    expect(featureOn('faces')).toBe(false);
    const mia = (await addChild('Mia', 'parent', 120))!;
    expect(session.profile.id).toBe(OWNER_ID);
    await switchProfile(mia.id);
    expect(featureOn('faces')).toBe(true);
    expect(featureOn('diary')).toBe(false);
    await switchProfile(OWNER_ID);
    expect(featureOn('faces')).toBe(false);
    expect((await getProfile(await getDb(), OWNER_ID))?.mode).toBe('complex');
  });

  it('simple mode writes its preset, a switch changed afterwards holds and the vocabulary growth restarts', async () => {
    await initProfiles();
    await chooseMode('simple');
    const since = session.profile.simpleSince;
    expect(since).toBeTypeOf('number');
    expect(featureOn('partner')).toBe(false);
    await chooseFeature('partner', true);
    await chooseFeature('faces', false);
    const stored = (await getProfile(await getDb(), OWNER_ID))!;
    expect(stored.mode).toBe('simple');
    expect(shownMode(stored)).toBe('simple');
    await initProfiles();
    expect(featureOn('partner')).toBe(true);
    expect(featureOn('faces')).toBe(false);
    expect(featureOn('simpleVocab')).toBe(true);
    expect(session.profile.simpleSince).toBe(since);
  });
});
