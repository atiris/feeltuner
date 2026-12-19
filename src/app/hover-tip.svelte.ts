/** The first tip waits for a longer rest on a bead; then the row stays warm a while. */
const TIP_DELAY = 500;
const TIP_COOL = 600;

/**
 * A bead's name over it on a mouse hover (`HoverTip.svelte` draws it): the first after a
 * short rest, then at once from bead to bead until the pointer leaves the row for a while.
 * Touch and pen never show it.
 */
export class BeadTip {
  tip = $state<{ text: string; x: number; y: number } | null>(null);
  #warm = false;
  #waiting = 0;
  #cooling = 0;

  hover(e: PointerEvent, text: string): void {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(this.#waiting);
    clearTimeout(this.#cooling);
    const bead = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const show = (): void => {
      this.#warm = true;
      this.tip = { text, x: bead.left + bead.width / 2, y: bead.top };
    };
    if (this.#warm) show();
    else this.#waiting = window.setTimeout(show, TIP_DELAY);
  }

  unhover(): void {
    clearTimeout(this.#waiting);
    this.tip = null;
    this.#cooling = window.setTimeout(() => (this.#warm = false), TIP_COOL);
  }

  stop(): void {
    clearTimeout(this.#waiting);
    clearTimeout(this.#cooling);
  }
}
