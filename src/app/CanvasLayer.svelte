<script lang="ts">
  // Full-viewport render layer; the WebGL liquid arrives in later plans (src/gfx/).
</script>

<canvas aria-hidden="true"></canvas>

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
