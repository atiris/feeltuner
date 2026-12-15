<script lang="ts">
  import { model } from '../domain/model';
  import { mouthPath } from './dock-math';
  import DropDot from './DropDot.svelte';

  interface Props {
    concept: string;
    size: number;
  }
  let { concept, size }: Props = $props();

  const valence = $derived((model.concepts.find((c) => c.id === concept)?.valence ?? 0) / 2);
</script>

<span class="face" style:width="{size}px" style:height="{size}px">
  <DropDot concepts={[concept]} {size} />
  <svg viewBox="-20 -20 40 40" aria-hidden="true">
    <circle cx="-6" cy="-4" r="2.2" fill="rgb(20 20 40 / 0.8)" />
    <circle cx="6" cy="-4" r="2.2" fill="rgb(20 20 40 / 0.8)" />
    <path d={mouthPath(valence)} fill="none" stroke="rgb(20 20 40 / 0.8)" stroke-width="2" stroke-linecap="round" />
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
  }
</style>
