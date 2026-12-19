import { installLongPress } from './press';

/** The first tip waits for a longer rest on a bead; then the row stays warm a while. */
const TIP_DELAY = 500;
const TIP_COOL = 600;
/** A held tip stays this long after the finger lifts. */
const TIP_LINGER = 1000;

/**
 * A bead's name (its `data-tip`) over it (`HoverTip.svelte` draws it). A mouse rests on it:
 * the first after a short rest, then at once from bead to bead until the pointer leaves the
 * row for a while. A finger or pen holds it (`install`): shown while held, gone a moment
 * after the lift or at once when the finger moves; the click that ends the hold does nothing.
 */
export class BeadTip {
  tip = $state<{ text: string; x: number; y: number } | null>(null);
  #warm = false;
  #waiting = 0;
  #cooling = 0;
  #lingering = 0;

  #show(bead: HTMLElement): void {
    const box = bead.getBoundingClientRect();
    this.tip = { text: bead.dataset.tip ?? '', x: box.left + box.width / 2, y: box.top };
  }

  hover(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(this.#waiting);
    clearTimeout(this.#cooling);
    const bead = e.currentTarget as HTMLElement;
    const show = (): void => {
      this.#warm = true;
      this.#show(bead);
    };
    if (this.#warm) show();
    else this.#waiting = window.setTimeout(show, TIP_DELAY);
  }

  /** The mouse left the bead; a lifted finger leaves too, but its tip lingers on its own. */
  leave(e: PointerEvent): void {
    if (e.pointerType === 'mouse') this.hide();
  }

  hide(): void {
    clearTimeout(this.#waiting);
    clearTimeout(this.#lingering);
    this.tip = null;
    this.#cooling = window.setTimeout(() => (this.#warm = false), TIP_COOL);
  }

  /** The touch tips of the beads with a `data-tip` under `scope`. Returns its teardown. */
  install(scope: string): () => void {
    return installLongPress(
      `${scope} [data-tip]`,
      (bead) => {
        clearTimeout(this.#lingering);
        this.#show(bead);
      },
      {
        touchOnly: true,
        onend: (moved) => {
          if (moved) this.hide();
          else this.#lingering = window.setTimeout(() => this.hide(), TIP_LINGER);
        },
      },
    );
  }

  stop(): void {
    clearTimeout(this.#waiting);
    clearTimeout(this.#cooling);
    clearTimeout(this.#lingering);
  }
}
