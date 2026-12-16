<script lang="ts">
  import { onMount } from 'svelte';
  import { FILTER_GROUPS, filterConcepts, toggleFilter, type FilterId } from '../domain/filter';
  import { PHRASE_MAX } from '../domain/phrase-match';
  import { finder } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { finderWords } from './phrase-search.svelte';
  import { finderIds } from './finder-ids';

  /**
   * The floating sheet docked right above the bead row (design-rules sheet): the filter
   * chips or the search field. It only narrows the drops above it; nothing else opens.
   */
  interface Props {
    /** Distance from the screen bottom to the top of the bead row, CSS px. */
    above: number;
  }
  let { above }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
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
  role="group"
  aria-label={t(finder.mode === 'search' ? 'composer.search.label' : 'home.bead.filter')}
>
  {#if finder.mode === 'filter'}
    <p class="count" aria-live="polite" data-role="finder-count">
      {finder.filter.length
        ? t('finder.count').replace('{n}', String(count)).replace('{total}', String(shown.length))
        : t('composer.filter.hint')}
      {#if finder.filter.length}
        <button type="button" class="clear" data-role="finder-clear" onclick={() => (finder.filter = [])}>{t('finder.clear')}</button>
      {/if}
    </p>
    {#each FILTER_GROUPS as g (g.id)}
      <div class="chips" role="group" aria-label={msg(`composer.filter.${g.id}`)}>
        {#each g.options as o (o)}
          <button type="button" class="chip" data-filter={o} aria-pressed={finder.filter.includes(o)} onclick={() => toggle(o)}>
            {msg(`composer.filter.${o}`)}
          </button>
        {/each}
      </div>
    {/each}
  {:else}
    <input
      class="phrase"
      type="search"
      data-role="phrase"
      maxlength={PHRASE_MAX}
      autocomplete="off"
      spellcheck="false"
      aria-label={t('composer.search.phrase')}
      placeholder={t('composer.search.phrase')}
      bind:this={field}
      bind:value={finderWords.phrase}
      oninput={() => finderWords.run()}
    />
  {/if}
</div>

<style>
  .sheet {
    position: absolute;
    left: max(var(--safe-left), 0.6rem);
    right: max(var(--safe-right), 0.6rem);
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    max-height: 42dvh;
    overflow-y: auto;
    padding: 0.8rem;
    border: 1px solid var(--glass-line);
    border-radius: 1.4rem;
    background: color-mix(in oklab, var(--ink-0) 82%, transparent);
    backdrop-filter: blur(14px);
    box-shadow: 0 6px 22px rgb(0 0 0 / 0.35);
    pointer-events: auto;
    touch-action: auto;
  }
  /* The search is a single glass pill. */
  .sheet.field {
    padding: 0.35rem;
    border-radius: 999px;
  }
  .phrase {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border: 0;
    border-radius: 999px;
    background: transparent;
  }
  .phrase:focus-visible {
    outline: 2px solid var(--text);
  }
  .phrase::placeholder {
    color: var(--text);
    opacity: 0.6;
  }
  .count {
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    font-size: 0.85rem;
    color: var(--text-dim);
  }
  .clear {
    min-height: 2.5rem;
    padding: 0 0.6rem;
    font: inherit;
    color: var(--text);
    text-decoration: underline;
    background: none;
    border: 0;
    cursor: pointer;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip {
    min-height: 2.5rem;
    padding: 0 0.95rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
  }
  .chip[aria-pressed='true'] {
    color: var(--ink-0);
    background: var(--text);
  }
</style>
