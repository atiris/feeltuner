export interface HintTarget {
  id: string;
  el: HTMLElement;
}

/** The feeling of a focused element (`?` on it opens the card). */
export function conceptOfFocus(focused: Element | null): HintTarget | null {
  const el = focused?.closest<HTMLElement>('[data-concept]') ?? focused?.querySelector<HTMLElement>('[data-concept]');
  return el?.dataset.concept ? { id: el.dataset.concept, el } : null;
}

/** "Choose this feeling": a tap on the target's enabled button. */
export function chooserOf(target: HintTarget): (() => void) | null {
  const el = target.el;
  return el instanceof HTMLButtonElement && !el.disabled ? () => el.click() : null;
}
