<script lang="ts">
  import { filterConcepts } from '../domain/filter';
  import { model } from '../domain/model';
  import type { PhraseRef } from '../domain/phrase-match';
  import { finder, placeNeed, showFound, openComposer } from './composer-state.svelte';
  import { conceptLabel } from './concept-label';
  import { dock } from './dock-state.svelte';
  import DropDot from './DropDot.svelte';
  import { finderIds } from './finder-ids';
  import { t, type MessageKey } from './i18n.svelte';
  import { finderWords } from './phrase-search.svelte';

  /**
   * What the finder docked below acts on, right on home: the filter fades the feelings that do
   * not fit, the search shows the feelings found. A tap opens the composer with the feeling marked.
   */
  const SIZE = 64;
  const audience = $derived(dock.kids ? 'kid' : 'adult');
  const shown = $derived(finderIds(audience));
  const fitting = $derived(new Set(filterConcepts(finder.filter, audience).map((c) => c.id)));
  const fits = (id: string): boolean => !finder.filter.length || fitting.has(id);

  function pickFiltered(id: string): void {
    showFound([id, ...shown.filter((x) => x !== id && finder.filter.length && fitting.has(x))]);
  }

  const feelings = $derived(finderWords.refs.filter((r) => r.kind === 'concept'));
  const needs = $derived(finderWords.refs.filter((r) => r.kind !== 'concept'));
  const familyOf = (id: string): string =>
    t(`family.${model.concepts.find((c) => c.id === id)?.family}.name` as MessageKey);
  const needLabel = (r: PhraseRef): string => t((r.kind === 'need' ? `need.${r.id}` : `relneed.${r.id}`) as MessageKey);

  function pickFound(id: string): void {
    showFound([id, ...feelings.map((r) => r.id).filter((x) => x !== id)]);
  }

  function pickNeed(r: PhraseRef): void {
    openComposer();
    placeNeed(r);
  }
</script>

{#if finder.mode === 'filter'}
  <ul class="grid" data-testid="finder-drops" aria-label={t('home.bead.filter')}>
    {#each shown as id (id)}
      <li class:off={!fits(id)}>
        <button
          type="button"
          data-finder-drop={id}
          data-fits={fits(id)}
          disabled={!fits(id)}
          onclick={() => pickFiltered(id)}
        >
          <DropDot concepts={[id]} size={SIZE} rim />
          <span class="name">{conceptLabel(id)}</span>
        </button>
      </li>
    {/each}
  </ul>
{:else if finder.mode === 'search'}
  <div class="found" data-testid="finder-found" aria-live="polite">
    {#if finderWords.phrase.trim() && !finderWords.refs.length}
      <p class="hint">{t('composer.search.phrase.none')}</p>
    {:else if !finderWords.phrase.trim()}
      <p class="hint">{t('composer.search.phrase.hint')}</p>
    {/if}
    {#if feelings.length}
      <ul class="grid">
        {#each feelings as r (r.id)}
          <li>
            <button type="button" data-finder-drop={r.id} onclick={() => pickFound(r.id)}>
              <DropDot concepts={[r.id]} size={SIZE} rim />
              <span class="name">{conceptLabel(r.id)}</span>
              <span class="family">{familyOf(r.id)}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if needs.length}
      <div class="needs">
        {#each needs as r (`${r.kind}.${r.id}`)}
          <button type="button" class="need" data-finder-drop="{r.kind}.{r.id}" onclick={() => pickNeed(r)}>{needLabel(r)}</button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .grid {
    list-style: none;
    margin: 1rem 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.4rem 0.2rem;
    max-width: 30rem;
  }
  li {
    transition:
      opacity 300ms var(--ease-out),
      scale 300ms var(--ease-out);
  }
  /* A drop that does not fit steps back, live. */
  li.off {
    opacity: 0.28;
    scale: 0.82;
  }
  button[data-finder-drop]:not(.need) {
    width: 100%;
    min-height: 5.6rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 0.25rem;
    padding: 0.3rem 0;
    font: inherit;
    color: var(--text);
    background: none;
    border: 0;
    border-radius: 1rem;
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
  }
  .name {
    font-size: 0.8125rem;
    line-height: 1.2;
    text-align: center;
    hyphens: auto;
  }
  .family {
    font-size: 0.6875rem;
    line-height: 1.2;
    text-align: center;
    color: var(--text-dim);
  }
  .found {
    margin-top: 1rem;
    max-width: 30rem;
  }
  .hint {
    margin: 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .needs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.6rem;
  }
  .need {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
  }
  @media (prefers-reduced-motion: reduce) {
    li {
      transition: opacity 0.01s linear;
    }
    li.off {
      scale: none;
    }
  }
</style>
