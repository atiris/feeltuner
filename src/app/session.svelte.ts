import { OWNER_ID, type Profile } from '../domain/profile';

/** The profile in use. Until storage answers (or when it is unavailable) an unsaved owner stands in. */
export const session = $state<{ profile: Profile }>({
  profile: { id: OWNER_ID, name: '', kind: 'owner', hue: 200, level: 'full', createdAt: 0 },
});

export const activeId = (): string => session.profile.id;
export const isGuest = (): boolean => session.profile.kind === 'guest';
