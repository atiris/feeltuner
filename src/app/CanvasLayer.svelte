<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { currentStage, gfx, initTier, mountStage } from './stage.svelte';
  import { initTilt, setCalm } from './tilt.svelte';

  // A canvas holds either a WebGL2 or a 2D context for life, so a switch between the
  // two kinds needs a fresh element.
  const kind = $derived(gfx.tier === null ? 'pending' : gfx.tier === 'static' ? '2d' : 'gl');
  let canvas: HTMLCanvasElement | undefined = $state();

  onMount(() => {
    void initTier();
    initTilt();
  });

  $effect(() => setCalm(gfx.setting === 'static' || gfx.tier === 'static'));

  $effect(() => {
    if (!canvas || kind === 'pending' || canvas.dataset.kind !== kind) return;
    const c = canvas;
    return untrack(() => mountStage(c, gfx.tier!));
  });

  $effect(() => {
    const params = $state.snapshot(gfx.params);
    untrack(() => currentStage()?.setParams(params));
  });

  $effect(() => {
    const place = $state.snapshot(gfx.place);
    untrack(() => currentStage()?.place(place));
  });
</script>

{#key kind}
  <canvas bind:this={canvas} aria-hidden="true" data-kind={kind} data-tier={gfx.tier ?? 'pending'}></canvas>
{/key}

<style>
  canvas {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100dvh;
    z-index: 0;
    background: radial-gradient(120% 80% at 50% 0%, var(--ink-2), var(--ink-0) 70%);
    pointer-events: none;
  }
</style>
