import { shareOut } from './share-out';
import type { Db } from '../data/db';
import { listEntries, saveEntry } from '../data/entries';
import type { Entry, Mood } from '../domain/entry';
import { hasFeature } from '../domain/profile';
import { earned, rewards, type BlendFind, type DayReward } from '../domain/rewards';
import { countFinerPicks, roster } from './profile-state.svelte';
import { session } from './session.svelte';

/** What one save earned, shown as a short liquid moment. */
export interface RewardMoment {
  day: DayReward | null;
  blends: BlendFind[];
  /** The entry belongs to a kids profile: the day reads as a sticker. */
  sticker: boolean;
  /** Logged by someone else for this profile (a parent for a child): whose reward it is. */
  for?: string;
}

export const reward = $state<{ current: RewardMoment | null }>({ current: null });

let timer = 0;
export const MOMENT_MS = 3600;

export function dismissReward(): void {
  clearTimeout(timer);
  reward.current = null;
}

/**
 * Saves an entry like `saveEntry`, then shows what the save earned: a new day's drop
 * and any blend found for the first time. A reward that cannot be computed never
 * fails the save.
 */
export async function saveRewarded(db: Db, entry: Entry, mood: Mood): Promise<void> {
  const list = await listEntries(db, entry.profileId).catch(() => null);
  await saveEntry(db, entry, mood);
  await countFinerPicks(entry);
  if (entry.shareLevel !== 'private') void shareOut({ talk: entry.talk === true });
  if (!list) return;
  const got = earned(rewards(list), rewards([...list, entry]));
  if (!got.day && !got.blends.length) return;
  const owner = roster.profiles.find((p) => p.id === entry.profileId) ?? session.profile;
  clearTimeout(timer);
  const other = entry.profileId !== session.profile.id;
  reward.current = { ...got, sticker: hasFeature(owner, 'faces'), ...(other ? { for: owner.name } : {}) };
  timer = window.setTimeout(dismissReward, MOMENT_MS);
}
