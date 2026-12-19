<script lang="ts" module>
  /** One bead of the menu: an icon in a glass bead and its short label under it. */
  export interface MenuBead {
    id: string;
    label: string;
    icon: string;
    run: () => void;
  }
</script>

<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { backOut } from 'svelte/easing';
  import { REDUCED_MOTION } from '../gfx/tiers';
  import { dock } from './dock-state.svelte';
  import { dropSize } from './drop-grid';
  import OptionDrop from './OptionDrop.svelte';

  /**
   * The bead menu over Misty's row (`.specify/home-and-records.md`): round glass beads the
   * size of home's feelings, in the drop grid right above the row, budding out of it.
   * Misty's record kinds and the games bead's games both use it. It never scrolls.
   */
  interface Props {
    beads: readonly MenuBead[];
    /** Its accessible name. */
    label: string;
    /** Space from the bottom of the screen to the top of Misty's row. */
    above: number;
    testid: string;
    onclose: (refocus: boolean) => void;
  }
  let { beads, label, above, testid, onclose }: Props = $props();

  let list: HTMLElement | undefined = $state();
  let height = $state(0);
  let viewport = $state(innerWidth);
  const size = $derived(dropSize(viewport));

  // Home ends its area above the menu: it reads where the menu starts.
  $effect(() => {
    void height;
    void above;
    dock.belowTop = list?.getBoundingClientRect().top ?? null;
  });
  $effect(() => () => (dock.belowTop = null));

  function choose(bead: MenuBead): void {
    onclose(false);
    bead.run();
  }

  function keys(e: KeyboardEvent): void {
    const all = [...(list?.querySelectorAll<HTMLElement>('button') ?? [])];
    const at = all.indexOf(document.activeElement as HTMLElement);
    const cols = Number(getComputedStyle(list!).getPropertyValue('--cols'));
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (e.key === 'Escape') {
      e.stopPropagation();
      onclose(true);
    } else if (step !== undefined) {
      e.preventDefault();
      all[(((at + step) % all.length) + all.length) % all.length]?.focus();
    }
  }

  /** Beads bud out of Misty's row, the nearest first; opacity only with reduced motion. */
  function bud(_: Element, { i }: { i: number }) {
    if (matchMedia(REDUCED_MOTION).matches) return { duration: 160, css: (k: number) => `opacity: ${k}` };
    return {
      delay: (beads.length - 1 - i) * 40,
      duration: 340,
      easing: backOut,
      css: (k: number, u: number) => `opacity: ${Math.min(1, k * 1.6)}; transform: translateY(${u * 36}px) scale(${0.35 + 0.65 * k})`,
    };
  }

  onMount(() => {
    void tick().then(() => list?.querySelector<HTMLElement>('button')?.focus());
    // A toggle (Misty, the games bead) closes or switches the menu itself.
    const outside = (e: PointerEvent): void => {
      if (e.target instanceof Element && !e.target.closest(`[data-testid="${testid}"], [data-menu-toggle]`)) onclose(false);
    };
    const closeSilently = (): void => onclose(false);
    addEventListener('pointerdown', outside);
    addEventListener('hashchange', closeSilently);
    return () => {
      removeEventListener('pointerdown', outside);
      removeEventListener('hashchange', closeSilently);    };
  });
</script>

<svelte:window bind:innerWidth={viewport} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<ul class="menu drop-grid" data-testid={testid} aria-label={label} style:bottom="{above}px" bind:this={list} bind:clientHeight={height} onkeydown={keys}>
  {#each beads as bead, i (bead.id)}
    <li in:bud={{ i }}>
      <OptionDrop index={i} icon={bead.icon} label={bead.label} {size} kind={bead.id} onclick={() => choose(bead)} />
    </li>
  {/each}
</ul>

<style>
  /* The drop grid at home's width, fixed over Misty's row; the padding stays outside that width. */
  .menu {
    position: fixed;
    z-index: 5;
    left: 0;
    right: 0;
    width: auto;
    box-sizing: content-box;
    margin: 0 auto;
    padding: 0 calc(var(--space) + var(--safe-right)) 0 calc(var(--space) + var(--safe-left));
    pointer-events: none;
  }
</style>
