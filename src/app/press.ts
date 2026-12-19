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

interface LongPressOptions {
  /** Only touch and pen: a mouse keeps its hover (the bead tips). */
  touchOnly?: boolean;
  /** The held press is over: lifted (`moved` false), or moved or taken by the system (true). */
  onend?: (moved: boolean) => void;
}

/**
 * A long press on an element matching `selector` (design-rules.md, Drop grid; Tips): held
 * still for HOLD_MS it calls `onhold`, and the click that ends it chooses nothing; a press
 * that moves or ends sooner stays a tap. Returns its teardown.
 */
export function installLongPress(selector: string, onhold: (el: HTMLElement) => void, { touchOnly = false, onend }: LongPressOptions = {}): () => void {
  let timer = 0;
  let start = { x: 0, y: 0 };
  /** The press became a long press: its click is swallowed. */
  let held = false;
  /** The held press is still down: its end is told once. */
  let holding = false;

  const end = (moved: boolean): void => {
    if (!holding) return;
    holding = false;
    onend?.(moved);
  };
  const cancel = (): void => {
    clearTimeout(timer);
    timer = 0;
  };
  const down = (e: PointerEvent): void => {
    cancel();
    end(true);
    held = false;
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(selector) : null;
    if (!el || e.button !== 0 || (touchOnly && e.pointerType === 'mouse')) return;
    start = { x: e.clientX, y: e.clientY };
    timer = window.setTimeout(() => {
      timer = 0;
      held = holding = true;
      onhold(el);
    }, HOLD_MS);
  };
  const move = (e: PointerEvent): void => {
    if ((timer || holding) && Math.hypot(e.clientX - start.x, e.clientY - start.y) > HOLD_SLOP) {
      cancel();
      end(true);
    }
  };
  const up = (): void => {
    cancel();
    end(false);
  };
  const lost = (): void => {
    cancel();
    end(true);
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
  document.addEventListener('pointerup', up, opts);
  document.addEventListener('pointercancel', lost, opts);
  document.addEventListener('click', click, opts);
  document.addEventListener('contextmenu', menu, opts);
  return () => {
    cancel();
    document.removeEventListener('pointerdown', down, opts);
    document.removeEventListener('pointermove', move, opts);
    document.removeEventListener('pointerup', up, opts);
    document.removeEventListener('pointercancel', lost, opts);
    document.removeEventListener('click', click, opts);
    document.removeEventListener('contextmenu', menu, opts);
  };
}
