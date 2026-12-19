import type { FamilyId } from '../domain/model';
import { mouthPath } from './dock-math';

/** The parts of a kids face in a -20..20 box: eyes, optional brows, mouth. */
export interface Face {
  /** dot: plain; wide: big with a shine (fear, worry, surprise); closed: relaxed arcs (calm). */
  eyes: 'dot' | 'wide' | 'closed';
  /** Two strokes, or none: angry slants down to the nose, sad raises the inner ends. */
  brows: [string, string] | null;
  mouth: string;
  /** An open mouth is a filled shape, the others are strokes. */
  open: boolean;
}

const ANGRY: [string, string] = ['M -10 -11 L -3 -8', 'M 10 -11 L 3 -8'];
const SAD: [string, string] = ['M -10 -8.5 L -3.5 -11', 'M 10 -8.5 L 3.5 -11'];
const OPEN = 'M -3 5 a 3 3.8 0 1 0 6 0 a 3 3.8 0 1 0 -6 0 z';
const WAVY = 'M -8 4 q 2 -2.4 4 0 t 4 0 t 4 0 t 4 0';
/** One tilde whose frowning half outweighs its smiling half: low and off, not sad. */
const TILDE = 'M -8 5 C -4.5 1.5 -1.5 2 0 4 S 4.5 6 8 4.5';

/** Expression of a kids face by family; valence (-1..1) sets the mouth where the family does not. */
export function faceOf(family: FamilyId, valence: number): Face {
  const curve = { eyes: 'dot' as const, brows: null, mouth: mouthPath(valence), open: false };
  switch (family) {
    case 'threat':
      // Fear gapes, worry presses its lips under raised brows.
      return valence <= -1
        ? { eyes: 'wide', brows: SAD, mouth: OPEN, open: true }
        : { eyes: 'wide', brows: SAD, mouth: mouthPath(-0.35), open: false };
    case 'obstacle':
      return { ...curve, brows: ANGRY, mouth: mouthPath(Math.min(valence, -0.6)) };
    case 'rejection':
      return { ...curve, mouth: WAVY };
    case 'loss':
      // Sadness frowns; a milder low mood (out of sorts) wobbles in a single tilde.
      return { ...curve, brows: SAD, mouth: valence > -1 ? TILDE : mouthPath(-0.8) };
    case 'calm':
      return { ...curve, eyes: 'closed', mouth: mouthPath(Math.max(valence, 0.45)) };
    case 'mixed':
      return valence === 0 ? { eyes: 'wide', brows: null, mouth: OPEN, open: true } : curve;
    default:
      return curve;
  }
}
