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

/** How long a still press lasts before it is a long press, ms, and how far it may move, CSS px. */
const HOLD_MS = 500;
const HOLD_SLOP = 10;

/**
 * A long press on an element matching `selector` (design-rules.md, Drop grid): held still
 * for HOLD_MS it calls `onhold`, and the click that ends it chooses nothing; a press that
 * moves or ends sooner stays a tap. Returns its teardown.
 */
export function installLongPress(selector: string, onhold: (el: HTMLElement) => void): () => void {
  let timer = 0;
  let start = { x: 0, y: 0 };
  /** The press became a long press: its click is swallowed. */
  let held = false;

  const cancel = (): void => {
    clearTimeout(timer);
    timer = 0;
  };
  const down = (e: PointerEvent): void => {
    cancel();
    held = false;
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(selector) : null;
    if (!el || e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    timer = window.setTimeout(() => {
      timer = 0;
      held = true;
      onhold(el);
    }, HOLD_MS);
  };
  const move = (e: PointerEvent): void => {
    if (timer && Math.hypot(e.clientX - start.x, e.clientY - start.y) > HOLD_SLOP) cancel();
  };
  const click = (e: MouseEvent): void => {
    if (!held) return;
    held = false;
    e.preventDefault();
    e.stopPropagation();
  };
  // A touch held still brings the browser's own menu: the press is ours.
  const menu = (e: Event): void => {
    if (timer || held) e.preventDefault();
  };
  const opts = { capture: true } as const;
  document.addEventListener('pointerdown', down, opts);
  document.addEventListener('pointermove', move, opts);
  document.addEventListener('pointerup', cancel, opts);
  document.addEventListener('pointercancel', cancel, opts);
  document.addEventListener('click', click, opts);
  document.addEventListener('contextmenu', menu, opts);
  return () => {
    cancel();
    document.removeEventListener('pointerdown', down, opts);
    document.removeEventListener('pointermove', move, opts);
    document.removeEventListener('pointerup', cancel, opts);
    document.removeEventListener('pointercancel', cancel, opts);
    document.removeEventListener('click', click, opts);
    document.removeEventListener('contextmenu', menu, opts);
  };
}
