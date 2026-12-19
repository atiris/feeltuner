<script lang="ts">
  import ColourMixer from './ColourMixer.svelte';
  import GlassBead from './GlassBead.svelte';

  /**
   * The round colour button and its mixer (`#/me`, `#/design`): confirming carries a drop of
   * the mix from the middle of the mixer back into the button, which then wears the new hue.
   */
  interface Props {
    hue: number;
    label: string;
    onpick: (hue: number) => void;
    testid?: string;
  }
  let { hue, label, onpick, testid }: Props = $props();

  let open = $state(false);
  let bead: HTMLElement | undefined = $state();
  let landed = $state(0);
  /** The hue the button keeps while the drop is still on its way. */
  let held = $state<number | null>(null);
  const shown = $derived(held ?? hue);

  function confirm(next: number, from: DOMRect): void {
    open = false;
    const to = bead?.getBoundingClientRect();
    const still = !to || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) held = hue;
    onpick(next);
    if (still) return;
    const drop = document.createElement('div');
    drop.className = 'hue-flight';
    drop.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;--hue:${next}`;
    document.body.append(drop);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const s = (to.width * 0.55) / from.width;
    drop
      .animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }], { duration: 420, easing: 'cubic-bezier(.5,0,.3,1)' })
      .finished.finally(() => {
        drop.remove();
        held = null;
        landed++;
      });
  }
</script>

<GlassBead {label} data-testid={testid} bind:el={bead} onclick={() => (open = true)}>
  {#key landed}<span class="drop" class:landed={landed > 0} style:--hue={shown} aria-hidden="true"></span>{/key}
</GlassBead>
{#if open}
  <ColourMixer {hue} onconfirm={confirm} oncancel={() => (open = false)} />
{/if}

<style>
  .drop {
    display: block;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), oklch(var(--family-l) var(--family-c) var(--hue));
  }
  .landed {
    animation: land 0.45s ease-out;
  }
  :global(.hue-flight) {
    position: fixed;
    z-index: 95;
    pointer-events: none;
    border-radius: 50%;
    transform-origin: center;
    background: radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.55), transparent 45%), oklch(var(--family-l) var(--family-c) var(--hue));
  }
  @keyframes land {
    0% { transform: scale(1.25, 0.8); }
    45% { transform: scale(0.9, 1.1); }
    100% { transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .drop { animation: none; }
  }
</style>
