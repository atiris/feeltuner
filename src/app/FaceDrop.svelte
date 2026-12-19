<script lang="ts">
  import { model } from '../domain/model';
  import { faceOf } from './face';
  import { seedOf } from '../gfx/variation';
  import DropDot from './DropDot.svelte';
  import { fidget, motionOf } from './drop-style';
  import { gfx } from './stage.svelte';

  interface Props {
    concept: string;
    size: number;
    /** Its rim stretches toward a near mouse pointer (`rim.ts`). */
    rim?: boolean;
    /** Every few seconds the face melts into a plus and back (the welcome's new-profile drop). */
    morph?: boolean;
  }
  let { concept, size, rim = false, morph = false }: Props = $props();

  const motion = $derived(gfx.tier !== 'static' ? motionOf(concept) : '');
  const melting = $derived(morph && gfx.tier !== 'static');
  /** Filter ids are page-global, so each face has its own. */
  const goo = `goo-${Math.random().toString(36).slice(2, 8)}`;
  const face = $derived.by(() => {
    const c = model.concepts.find((x) => x.id === concept);
    return faceOf(c?.family ?? 'mixed', (c?.valence ?? 0) / 2);
  });
</script>

<span
  class="face {motion ? `mo mo-${motion}` : ''}"
  class:melting
  style:width="{size}px"
  style:height="{size}px"
  {@attach motion === 'out_of_sorts' ? fidget : undefined} style:--u={size / 76}
  style:--delay="{-(seedOf(concept) % 5)}s"
>
  <DropDot concepts={[concept]} {size} {rim} alive={false} />
  <svg viewBox="-20 -20 40 40" aria-hidden="true">
    {#if melting}
      <!-- Blur then a hard alpha edge: parts that come close flow into one liquid shape. -->
      <filter id={goo} filterUnits="userSpaceOnUse" x="-20" y="-20" width="40" height="40">
        <feGaussianBlur in="SourceGraphic" stdDeviation="1.2" />
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -7" />
        <feComposite in="SourceGraphic" operator="atop" />
      </filter>
    {/if}
    <g class="ink" filter={melting ? `url(#${goo})` : undefined}>
      <g class="features">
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
      </g>
      {#if melting}
        <path class="line plus" d="M 0 -8 V 8 M -8 0 H 8" />
      {/if}
    </g>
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
    --ink: color-mix(in oklab, var(--drop-ink) 80%, transparent);
    fill: var(--ink);
  }
  .line {
    fill: none;
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .shine {
    fill: rgb(var(--glint) / 0.9);
  }
  /* The goo edge makes the ink opaque; the group takes back its softness. */
  .melting svg {
    --ink: var(--drop-ink);
  }
  .melting .ink {
    opacity: 0.8;
  }
  .plus {
    stroke-width: 3.2;
    opacity: 0;
  }
  .features,
  .plus {
    /* The view box starts at -20 -20, so its user-space origin is the drop's centre. */
    transform-box: view-box;
    transform-origin: 0 0;
  }
  /* About 5 s of face, 0.6 s melting into the plus, 1.2 s of plus, 0.6 s back. */
  @media (prefers-reduced-motion: no-preference) {
    .melting .features {
      animation: to-plus 7.4s ease-in-out infinite;
    }
    .melting .plus {
      animation: from-face 7.4s ease-in-out infinite;
    }
  }
  /* Halfway both are small and opaque, so the goo edge fuses them into one blob. */
  @keyframes to-plus {
    0%,
    67.6%,
    100% {
      transform: scale(1);
      opacity: 1;
    }
    71.6%,
    96% {
      transform: scale(0.42);
      opacity: 1;
    }
    75.7%,
    91.9% {
      transform: scale(0.25);
      opacity: 0;
    }
  }
  @keyframes from-face {
    0%,
    67.6%,
    100% {
      transform: scale(0.25);
      opacity: 0;
    }
    71.6%,
    96% {
      transform: scale(0.42);
      opacity: 1;
    }
    75.7%,
    91.9% {
      transform: scale(1);
      opacity: 1;
    }
  }
</style>
