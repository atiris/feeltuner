import { OWNER_ID, isChild, type Profile } from '../domain/profile';
import type { ShareLevel } from '../domain/share';

/** The profile in use. Until storage answers (or when it is unavailable) an unsaved owner stands in. */
export const session = $state<{ profile: Profile }>({
  profile: { id: OWNER_ID, name: '', kind: 'owner', hue: 200, mode: 'complex', createdAt: 0 },
});

export const activeId = (): string => session.profile.id;
export const isGuest = (): boolean => session.profile.kind === 'guest';
/** A child profile is in use: sharing, the relay, private records and adult views stay closed, whatever its switches say. */
export const isChildSession = (): boolean => isChild(session.profile);

/** The share level new entries start with; child and guest sessions never share. */
export const defaultShare = (): ShareLevel =>
  isGuest() || isChildSession() ? 'private' : (session.profile.shareDefault ?? 'private');
