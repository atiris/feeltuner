<script lang="ts">
  import { onMount } from 'svelte';

  /** Shortest thumb, CSS px, and how long it stays bright after the page last moved, ms. */
  const MIN_THUMB = 36;
  const IDLE_MS = 900;

  /*
   * The page's own scrollbar is hidden (theme.css): its gutter could only show the flat
   * root color beside the liquid, and it shifted the page as it came and went. This thin
   * thumb floats on the liquid instead, brightens while the page moves, and a mouse can
   * drag it; wheel, keys and touch scroll the page as before.
   */
  let size = $state(0);
  let top = $state(0);
  let active = $state(false);
  let dragging = $state(false);
  let idle = 0;
  let grab = 0;

  const span = (): number => document.documentElement.scrollHeight - innerHeight;

  function measure(): void {
    const total = document.documentElement.scrollHeight;
    const view = innerHeight;
    if (total <= view + 1) {
      size = 0;
      return;
    }
    size = Math.max(MIN_THUMB, (view * view) / total);
    top = (scrollY / span()) * (view - size);
  }

  function wake(): void {
    measure();
    active = true;
    clearTimeout(idle);
    idle = window.setTimeout(() => (active = false), IDLE_MS);
  }

  function down(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    grab = e.clientY - top;
  }

  function move(e: PointerEvent): void {
    if (!dragging) return;
    const travel = innerHeight - size;
    scrollTo({ top: (Math.min(Math.max(e.clientY - grab, 0), travel) / travel) * span(), behavior: 'instant' });
  }

  function up(): void {
    dragging = false;
  }

  onMount(() => {
    measure();
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', measure);
    // Views load and grow after the route changes: their height moves the thumb too.
    const grow = new ResizeObserver(measure);
    grow.observe(document.body);
    return () => {
      removeEventListener('scroll', wake);
      removeEventListener('resize', measure);
      grow.disconnect();
      clearTimeout(idle);
    };
  });
</script>

{#if size > 0}
  <div
    class="thumb"
    class:active={active || dragging}
    style:height="{size}px"
    style:transform="translateY({top}px)"
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    aria-hidden="true"
  ></div>
{/if}

<style>
  /* A wide invisible hit strip around a 6 px rounded thumb in the theme's ink. */
  .thumb {
    position: fixed;
    top: 0;
    right: 0;
    width: 14px;
    z-index: 4;
    touch-action: none;
    cursor: default;
  }
  .thumb::before {
    content: '';
    position: absolute;
    inset: 3px 4px 3px 4px;
    border-radius: 999px;
    background: color-mix(in oklab, var(--text) 28%, transparent);
    opacity: 0.45;
    transition:
      opacity var(--dur-base) var(--ease-out),
      inset var(--dur-fast) var(--ease-out);
  }
  .thumb.active::before,
  .thumb:hover::before {
    opacity: 1;
  }
  .thumb:hover::before {
    inset: 3px 3px 3px 3px;
  }
  @media (hover: none) {
    .thumb {
      pointer-events: none;
    }
    .thumb::before {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .thumb::before {
      transition: none;
    }
  }
</style>
