<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { FILTER_GROUPS, inGroupOrder, toggleFilter, type FilterId } from '../domain/filter';
  import { PHRASE_MAX } from '../domain/phrase-match';
  import { finder } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { finderWords } from './phrase-search.svelte';
  import { FILTER_ICONS } from './filter-icons';
  import { ICON } from './icons';
  import GlassBead from './GlassBead.svelte';
  import SearchPill from './SearchPill.svelte';

  /**
   * The floating sheet docked right above the bead row (design-rules sheet): the filter
   * toggles in dot-separated groups, the search field under them and the chosen filter as
   * a line. Words and toggles combine; they only narrow the drops above, nothing else opens.
   */
  interface Props {
    /** Distance from the screen bottom to the top of the bead row, CSS px. */
    above: number;
  }
  let { above }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);

  /** The on-screen keyboard height: the sheet rides above it. */
  let keyboard = $state(0);
  let field: HTMLInputElement | undefined = $state();
  let room: HTMLElement | undefined = $state();
  let sheet: HTMLElement | undefined = $state();
  let height = $state(0);

  // Home ends its area above the sheet: it reads the sheet's real top.
  $effect(() => {
    void height;
    void keyboard;
    void above;
    dock.belowTop = sheet?.getBoundingClientRect().top ?? null;
  });
  $effect(() => () => (dock.belowTop = null));

  function trackKeyboard(): void {
    const vv = window.visualViewport;
    keyboard = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
  }

  onMount(() => {
    trackKeyboard();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', trackKeyboard);
    vv?.addEventListener('scroll', trackKeyboard);
    const keys = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') finder.open = false;
    };
    // A tap outside the sheet, its bead and the drops it acts on closes it.
    const outside = (e: PointerEvent): void => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target?.closest('[data-finder], [data-bead], [data-finder-drop]')) finder.open = false;
    };
    addEventListener('keydown', keys);
    addEventListener('pointerdown', outside);
    return () => {
      vv?.removeEventListener('resize', trackKeyboard);
      vv?.removeEventListener('scroll', trackKeyboard);
      removeEventListener('keydown', keys);
      removeEventListener('pointerdown', outside);
      finderWords.clear();
    };
  });

  // The search bead opens the sheet with the focus in the field.
  onMount(() => void tick().then(() => field?.focus()));

  /**
   * A toggle's name over it on a mouse hover: the first after a short rest, then at once
   * from toggle to toggle until the pointer leaves the row for a while.
   */
  const TIP_DELAY = 500;
  const TIP_COOL = 600;
  let tip = $state<{ id: FilterId; x: number; y: number } | null>(null);
  let warm = false;
  let waiting = 0;
  let cooling = 0;

  function hover(e: PointerEvent, id: FilterId): void {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(waiting);
    clearTimeout(cooling);
    const bead = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const box = room!.getBoundingClientRect();
    const show = (): void => {
      warm = true;
      tip = { id, x: bead.left + bead.width / 2 - box.left, y: bead.top - box.top };
    };
    if (warm) show();
    else waiting = window.setTimeout(show, TIP_DELAY);
  }

  function unhover(): void {
    clearTimeout(waiting);
    tip = null;
    cooling = window.setTimeout(() => (warm = false), TIP_COOL);
  }
  $effect(() => () => {
    clearTimeout(waiting);
    clearTimeout(cooling);
  });

  const line = $derived(
    t('finder.filter').replace(
      '{list}',
      inGroupOrder(finder.filter)
        .map((o) => msg(`composer.filter.${o}`).toLowerCase())
        .join(' · '),
    ),
  );

  function toggle(id: FilterId): void {
    finder.filter = toggleFilter(finder.filter, id);
    finderWords.run();
  }

  function clear(): void {
    finder.filter = [];
    finderWords.run();
  }
</script>

<div class="dock-room" bind:this={room} style:bottom="{Math.max(above, keyboard + 8)}px">
<div
  class="sheet"
  bind:this={sheet}
  bind:clientHeight={height}
  data-finder
  style:max-height="min(46dvh, calc(100dvh - {Math.max(above, keyboard + 8)}px - var(--header-h) - var(--safe-top)))"
  role="group"
  aria-label={t('composer.search.label')}
>
  <div class="toggles" role="group" aria-label={t('home.bead.filter')}>
    {#each FILTER_GROUPS as g, i (g.id)}
      {#if i}<span class="dot" aria-hidden="true"></span>{/if}
      <span class="group" role="group" aria-label={msg(`composer.filter.${g.id}`)} data-group={g.id}>
        {#each g.options as o (o)}
          <GlassBead
            small
            label={msg(`composer.filter.${o}`)}
            pressed={finder.filter.includes(o)}
            aria-pressed={finder.filter.includes(o)}
            data-filter={o}
            onclick={() => toggle(o)}
            onpointerenter={(e: PointerEvent) => hover(e, o)}
            onpointerleave={unhover}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={FILTER_ICONS[o]} /></svg>
          </GlassBead>
        {/each}
      </span>
    {/each}
  </div>
  <SearchPill
    data-role="phrase"
    maxlength={PHRASE_MAX}
    label={t('composer.search.phrase')}
    bind:el={field}
    bind:value={finderWords.phrase}
    oninput={() => finderWords.run()}
  />
  <p class="line" aria-live="polite">
    {#if finder.filter.length}
      <span data-role="finder-filter">{line}</span>
      <GlassBead small label={t('finder.clear')} data-role="finder-clear" onclick={clear}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
      </GlassBead>
    {:else}
      <span data-role="finder-hint">{t('finder.hint')}</span>
    {/if}
  </p>
</div>
{#if tip}
  <span class="tip" role="tooltip" data-role="finder-tip" style:left="{tip.x}px" style:top="{tip.y}px">{msg(`composer.filter.${tip.id}`)}</span>
{/if}
</div>

<style>
  /* A box fixed at the sheet's place while the page scrolls; the dock's layer, above the page, so the toggles take taps. */
  .dock-room {
    position: fixed;
    z-index: 5;
    left: 0;
    right: 0;
    pointer-events: none;
  }
  .sheet {
    position: relative;
    margin-inline: max(var(--safe-left), 0.6rem) max(var(--safe-right), 0.6rem);
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    overflow-y: auto;
    padding: 0.7rem;
    border: 1px solid var(--sheet-line);
    border-radius: var(--r-sheet);
    background: var(--sheet-fill);
    backdrop-filter: blur(18px);
    box-shadow: 0 6px 22px rgb(var(--shade) / 0.35);
    pointer-events: auto;
    touch-action: auto;
  }
  @media (min-width: 900px) {
    .sheet {
      width: 36rem;
      margin-inline: auto;
    }
  }
  /* The groups wrap as wholes; a small dot stands between two groups. */
  .toggles {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.6rem 0.35rem;
    padding: 0.2rem 0;
  }
  .group {
    display: flex;
    gap: 0.75rem;
  }
  .dot {
    width: 4px;
    height: 4px;
    margin-inline: 0.2rem;
    border-radius: 50%;
    background: var(--text-dim);
  }
  /* The hovered toggle's name, a small glass label right over it, outside the scrolling sheet so nothing clips it; it takes no pointer. */
  .tip {
    position: absolute;
    z-index: 1;
    transform: translate(-50%, calc(-100% - 6px));
    padding: 0.15rem 0.6rem;
    white-space: nowrap;
    font-size: var(--fs-label);
    color: var(--text);
    border: 1px solid var(--sheet-line);
    border-radius: 999px;
    background: var(--sheet-fill);
    pointer-events: none;
  }
  /* One fixed height for the hint and the chosen filter with its clear bead: the field above never jumps. */
  .line {
    margin: 0;
    height: 40px;
    line-height: 1.25;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
</style>
