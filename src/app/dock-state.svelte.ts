import type { Mood } from '../domain/entry';
import type { Side } from './dock-math';

/** State of the drop as navigation; the active profile decides hand, face and mood (see profile-state). */
export const dock = $state<{
  side: Side;
  open: boolean;
  /** Kid mode of the active profile: the drop gets a face. */
  kids: boolean;
  mood: Mood | null;
}>({ side: 'right', open: false, kids: false, mood: null });
