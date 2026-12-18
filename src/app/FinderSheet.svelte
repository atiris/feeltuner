<script lang="ts">
  import { onMount } from 'svelte';
  import { FILTER_GROUPS, filterConcepts, toggleFilter, type FilterId } from '../domain/filter';
  import { PHRASE_MAX } from '../domain/phrase-match';
  import { finder } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import { t } from './i18n.svelte';
  import { finderWords } from './phrase-search.svelte';
  import { finderIds } from './finder-ids';
  import ChipGroup from './ChipGroup.svelte';
  import SearchPill from './SearchPill.svelte';

  /**
   * The floating sheet docked right above the bead row (design-rules sheet): the filter
   * chips or the search field. It only narrows the drops above it; nothing else opens.
   */
  interface Props {
    /** Distance from the screen bottom to the top of the bead row, CSS px. */
    above: number;
  }
  let { above }: Props = $props();

  const audience = $derived(dock.kids ? 'kid' : 'adult');
  const shown = $derived(finderIds(audience));
  const fitting = $derived(new Set(filterConcepts(finder.filter, audience).map((c) => c.id)));
  const count = $derived(shown.filter((id) => fitting.has(id)).length);

  /** The on-screen keyboard height: the sheet rides above it. */
  let keyboard = $state(0);
  let field: HTMLInputElement | undefined = $state();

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
      if (e.key === 'Escape') finder.mode = null;
    };
    // A tap outside the sheet, its bead and the drops it acts on closes it.
    const outside = (e: PointerEvent): void => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target?.closest('[data-finder], [data-bead], [data-finder-drop]')) finder.mode = null;
    };
    addEventListener('keydown', keys);
    addEventListener('pointerdown', outside);
    if (finder.mode === 'search') field?.focus();
    return () => {
      vv?.removeEventListener('resize', trackKeyboard);
      vv?.removeEventListener('scroll', trackKeyboard);
      removeEventListener('keydown', keys);
      removeEventListener('pointerdown', outside);
      finderWords.clear();
    };
  });

  const toggle = (id: FilterId): void => {
    finder.filter = toggleFilter(finder.filter, id);
  };
</script>

<div
  class="sheet"
  class:field={finder.mode === 'search'}
  data-finder={finder.mode}
  style:bottom="{Math.max(above, keyboard + 8)}px"
  style:max-height="min(34dvh, calc(100dvh - {Math.max(above, keyboard + 8)}px - var(--header-h) - var(--safe-top)))"
  role="group"
  aria-label={t(finder.mode === 'search' ? 'composer.search.label' : 'home.bead.filter')}
>
  {#if finder.mode === 'filter'}
    <p class="count" aria-live="polite" data-role="finder-count">
      {finder.filter.length
        ? t('finder.count').replace('{n}', String(count)).replace('{total}', String(shown.length))
        : t('composer.filter.hint')}
      {#if finder.filter.length}
        <button type="button" class="chip" data-role="finder-clear" onclick={() => (finder.filter = [])}>{t('finder.clear')}</button>
      {/if}
    </p>
    {#each FILTER_GROUPS as g (g.id)}
      <ChipGroup
        id={g.id}
        options={g.options}
        chosen={finder.filter}
        ontoggle={toggle}
        hint={g.id === 'tone' ? 'filter.hint.several' : undefined}
      />
    {/each}
  {:else}
    <SearchPill
      data-role="phrase"
      maxlength={PHRASE_MAX}
      label={t('composer.search.phrase')}
      bind:el={field}
      bind:value={finderWords.phrase}
      oninput={() => finderWords.run()}
    />
  {/if}
</div>

<style>
  .sheet {
    position: absolute;
    /* The dock's layer: above the page (`.ui` is its own layer), so the chips take taps. */
    z-index: 5;
    left: max(var(--safe-left), 0.6rem);
    right: max(var(--safe-right), 0.6rem);
    display: flex;
    flex-direction: column;
    gap: 1rem;
    overflow-y: auto;
    padding: 0.8rem;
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
      left: 0;
      right: 0;
      width: 36rem;
      margin-inline: auto;
    }
  }
  /* The search is the manual's search pill alone, no sheet around it. */
  .sheet.field {
    display: block;
    padding: 0;
    border: 0;
    background: none;
    backdrop-filter: none;
    box-shadow: none;
    overflow: visible;
  }
  .count {
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
</style>
