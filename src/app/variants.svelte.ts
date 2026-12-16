import { LOOKS, type Look } from '../gfx/looks';

/** The areas whose look the owner picks on `#/variants`. */
export type Area = 'backdrop' | 'misty' | 'menu';
export const AREAS: readonly Area[] = ['backdrop', 'misty', 'menu'];

/** The browser key the choice lives under; its presence also unlocks the picker's link. */
export const VARIANTS_KEY = 'ft-variants';

function read(): Record<Area, Look> {
  const chosen: Record<Area, Look> = { backdrop: 'A', misty: 'A', menu: 'A' };
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(VARIANTS_KEY) ?? '{}');
    const stored = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    for (const area of AREAS) {
      const look = stored[area];
      if (LOOKS.includes(look as Look)) chosen[area] = look as Look;
    }
  } catch {
    // Unreadable: every area keeps look A.
  }
  return chosen;
}

/** The look of each area; A is the app's current look. */
export const variants = $state(read());

export function chooseVariant(area: Area, look: Look): void {
  variants[area] = look;
  try {
    localStorage.setItem(VARIANTS_KEY, JSON.stringify(variants));
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}
