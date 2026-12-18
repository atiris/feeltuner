import { REDUCED_MOTION } from '../gfx/tiers';

/** Every button of the one glass (design-rules.md, States: Pressed) and anything opted in. */
export const PRESS_TARGETS = '.glass, .btn, .chip, .seg > *, [data-press]';

/**
 * Installs the one press for every button: on pointerdown the control gets the bead's
 * liquid wobble (`.wobble` in theme.css), cleared when it ends so each press wobbles again.
 * Nothing with reduced motion. Returns its teardown.
 */
export function installPress(): () => void {
  if (matchMedia(REDUCED_MOTION).matches) return () => {};
  const down = (e: PointerEvent): void => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(PRESS_TARGETS) : null;
    if (!el || el.matches(':disabled')) return;
    // A press during the wobble starts it again.
    el.classList.remove('wobble');
    void el.offsetWidth;
    el.classList.add('wobble');
  };
  const end = (e: AnimationEvent): void => {
    if (e.animationName === 'glass-wobble' && e.target instanceof Element) e.target.classList.remove('wobble');
  };
  document.addEventListener('pointerdown', down, { capture: true, passive: true });
  document.addEventListener('animationend', end);
  return () => {
    document.removeEventListener('pointerdown', down, { capture: true });
    document.removeEventListener('animationend', end);
  };
}
