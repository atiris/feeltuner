<script lang="ts">
  import { model } from '../domain/model';
  import { faceOf } from './face';
  import { seedOf } from '../gfx/variation';
  import DropDot from './DropDot.svelte';
  import { motionOf } from './drop-style';
  import { gfx } from './stage.svelte';

  interface Props {
    concept: string;
    size: number;
    /** Its rim stretches toward a near mouse pointer (`rim.ts`). */
    rim?: boolean;
  }
  let { concept, size, rim = false }: Props = $props();

  const motion = $derived(gfx.tier !== 'static' ? motionOf(concept) : '');
  const face = $derived.by(() => {
    const c = model.concepts.find((x) => x.id === concept);
    return faceOf(c?.family ?? 'mixed', (c?.valence ?? 0) / 2);
  });
</script>

<span
  class="face {motion ? `mo mo-${motion}` : ''}"
  style:width="{size}px"
  style:height="{size}px"
  style:--u={size / 76}
  style:--delay="{-(seedOf(concept) % 5)}s"
>
  <DropDot concepts={[concept]} {size} {rim} alive={false} />
  <svg viewBox="-20 -20 40 40" aria-hidden="true">
    {#if face.eyes === 'closed'}
      <path class="line" d="M -9 -3.5 Q -6 -6.5 -3 -3.5 M 3 -3.5 Q 6 -6.5 9 -3.5" />
    {:else}
      {@const r = face.eyes === 'wide' ? 3.2 : 2.2}
      <circle cx="-6" cy="-4" {r} />
      <circle cx="6" cy="-4" {r} />
      {#if face.eyes === 'wide'}
        <circle class="shine" cx="-5" cy="-5.2" r="1" />
        <circle class="shine" cx="7" cy="-5.2" r="1" />
      {/if}
    {/if}
    {#if face.brows}
      <path class="line" d="{face.brows[0]} {face.brows[1]}" />
    {/if}
    {#if face.open}
      <path d={face.mouth} />
    {:else}
      <path class="line" d={face.mouth} />
    {/if}
  </svg>
</span>

<style>
  .face {
    position: relative;
    display: inline-grid;
    place-items: center;
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: color-mix(in oklab, var(--drop-ink) 80%, transparent);
  }
  .line {
    fill: none;
    stroke: color-mix(in oklab, var(--drop-ink) 80%, transparent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .shine {
    fill: rgb(var(--glint) / 0.9);
  }
</style>
