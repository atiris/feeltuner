<script lang="ts">
  import { onMount } from 'svelte';

  /** The scroll area this thumb measures; without one, the page between the header and the footer band. */
  let { target }: { target?: HTMLElement } = $props();

  /** Shortest thumb, CSS px, how long it stays shown after the area last moved, ms, and the inset of an inner track. */
  const MIN_THUMB = 36;
  const IDLE_MS = 900;
  const INSET = 4;

  /*
   * Native scrollbars are hidden (theme.css): the page's would run under the blurred header
   * and footer band, its gutter showing the flat root color beside the liquid. This thin
   * glass thumb lives only in the band between them (or inside an inner area's own
   * bounds), shows while the area moves or the track is hovered, and a mouse can drag it;
   * wheel, keys and touch scroll as before.
   */
  let track = $state({ top: 0, height: 0, right: 0 });
  let size = $state(0);
  let offset = $state(0);
  let active = $state(false);
  let dragging = $state(false);
  let idle = 0;
  let grab = 0;

  const scroller = (): { pos: number; view: number; total: number } =>
    target
      ? { pos: target.scrollTop, view: target.clientHeight, total: target.scrollHeight }
      : { pos: scrollY, view: innerHeight, total: document.documentElement.scrollHeight };

  /** The page's track runs from the header's lower edge to the footer band's top (the screen's bottom while there is none). */
  function bounds(): { top: number; bottom: number; right: number } {
    if (target) {
      const r = target.getBoundingClientRect();
      return { top: r.top + INSET, bottom: r.bottom - INSET, right: innerWidth - r.right };
    }
    const head = document.querySelector('[data-frame="head"]')?.getBoundingClientRect();
    const foot = document.querySelector('[data-frame="foot"]')?.getBoundingClientRect();
    return { top: head?.bottom ?? 0, bottom: foot?.top ?? innerHeight, right: 0 };
  }

  function measure(): void {
    const { pos, view, total } = scroller();
    const { top, bottom, right } = bounds();
    track = { top, height: Math.max(0, bottom - top), right };
    if (total <= view + 1 || track.height < MIN_THUMB * 2) {
      size = 0;
      return;
    }
    size = Math.max(MIN_THUMB, (track.height * view) / total);
    offset = (pos / (total - view)) * (track.height - size);
  }

  function wake(): void {
    measure();
    active = true;
    clearTimeout(idle);
    idle = window.setTimeout(() => (active = false), IDLE_MS);
  }

  function seek(clientY: number): void {
    const { view, total } = scroller();
    const travel = track.height - size;
    const to = (Math.min(Math.max(clientY - track.top - grab, 0), travel) / travel) * (total - view);
    (target ?? window).scrollTo({ top: to, behavior: 'instant' });
  }

  /** A press on the thumb grabs it where it was hit; one beside it centres the thumb there first. */
  function down(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    const at = e.clientY - track.top - offset;
    grab = at >= 0 && at <= size ? at : size / 2;
    seek(e.clientY);
  }

  function move(e: PointerEvent): void {
    if (dragging) seek(e.clientY);
  }

  function up(): void {
    dragging = false;
  }

  /** An inner thumb lives on the body: its fixed box must not follow a sliding sheet's transform. */
  function lift(node: HTMLElement): { destroy(): void } | void {
    if (!target) return;
    document.body.append(node);
    return { destroy: () => node.remove() };
  }

  onMount(() => {
    measure();
    const from: EventTarget = target ?? window;
    from.addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', measure);
    addEventListener('hashchange', measure);
    // Content loads and grows after the area opens or the route changes: its height moves the thumb too.
    const grow = new ResizeObserver(measure);
    // body and html keep the viewport's height; the app root grows with the page.
    grow.observe(target ?? document.getElementById('app') ?? document.body);
    if (target?.firstElementChild) grow.observe(target.firstElementChild);
    return () => {
      from.removeEventListener('scroll', wake);
      removeEventListener('resize', measure);
      removeEventListener('hashchange', measure);
      grow.disconnect();
      clearTimeout(idle);
    };
  });
</script>

{#if size > 0}
  <div
    class="track"
    class:inner={!!target}
    class:active={active || dragging}
    data-testid="scroll-thumb"
    style:top="{track.top}px"
    style:height="{track.height}px"
    style:right="{track.right}px"
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    use:lift
    aria-hidden="true"
  >
    <div class="thumb" style:height="{size}px" style:transform="translateY({offset}px)"></div>
  </div>
{/if}

<style>
  /* A 14 px invisible hover and drag strip at the right edge of the track, around a 5 px glass thumb. */
  .track {
    position: fixed;
    width: 14px;
    z-index: 6;
    touch-action: none;
    cursor: default;
  }
  /* Above an open sheet or panel and its raised layer, below the film grain. */
  .track.inner {
    z-index: 92;
  }
  .thumb {
    position: absolute;
    top: 0;
    right: 4px;
    width: 5px;
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill-hover);
    opacity: 0;
    transition:
      opacity var(--dur-base) var(--ease-out),
      width var(--dur-fast) var(--ease-out);
  }
  .track.active .thumb,
  .track:hover .thumb {
    opacity: 1;
  }
  .track:hover .thumb {
    width: 7px;
    background: var(--glass-strong-hover);
  }
  @media (hover: none) {
    .track {
      pointer-events: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .thumb {
      transition: none;
    }
  }
</style>
