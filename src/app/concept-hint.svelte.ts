import { getDb, getSetting, setSetting } from '../data/db';

/**
 * Misty as the hint: dragged onto a feeling he opens its card. A feeling is any element
 * with `data-concept`, or a drop a view paints on the field (the view registers it).
 */

export interface HintView {
  /** The concept drop painted on the field under the point, if any. */
  at?: (x: number, y: number) => string | null;
  /** How this view selects a concept; null when it cannot select that one now. */
  chooser?: (id: string) => (() => void) | null;
}

export interface HintTarget {
  id: string;
  /** The element that shows the concept; null for a drop on the field. */
  el: HTMLElement | null;
}

let view: HintView | null = null;

/** The open view registers its field drops and its way to select; returns the cleanup. */
export function useHintView(v: HintView): () => void {
  view = v;
  return () => {
    if (view === v) view = null;
  };
}

/** The concept under Misty while he is dragged (it glows), and the card he opened. */
export const hint = $state<{ over: string | null; card: HintTarget | null; tip: boolean }>({
  over: null,
  card: null,
  tip: false,
});

/** The feeling at a point: the topmost element apart from Misty, else a field drop. */
export function conceptAt(x: number, y: number, misty: Element): HintTarget | null {
  const top = document.elementsFromPoint(x, y).find((el) => !misty.contains(el));
  const el = top?.closest<HTMLElement>('[data-concept]');
  if (el?.dataset.concept) return { id: el.dataset.concept, el };
  const id = view?.at?.(x, y);
  return id ? { id, el: null } : null;
}

/** The feeling of a focused element (`?` on it opens the card). */
export function conceptOfFocus(focused: Element | null): HintTarget | null {
  const el = focused?.closest<HTMLElement>('[data-concept]') ?? focused?.querySelector<HTMLElement>('[data-concept]');
  return el?.dataset.concept ? { id: el.dataset.concept, el } : null;
}

/** "Choose this feeling": the view's own way, else a tap on the target's enabled button. */
export function chooserOf(target: HintTarget): (() => void) | null {
  if (view?.chooser) return view.chooser(target.id);
  const el = target.el;
  return el instanceof HTMLButtonElement && !el.disabled ? () => el.click() : null;
}

/** The first time Tune opens on this device Misty says he can explain feelings. */
export async function offerHintTip(): Promise<void> {
  try {
    const db = await getDb();
    if (await getSetting<boolean>(db, 'hintTipSeen')) return;
    hint.tip = true;
    await setSetting(db, 'hintTipSeen', true);
  } catch {
    // Not stored: the tip may show again.
  }
}
