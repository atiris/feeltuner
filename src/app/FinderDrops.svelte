<script lang="ts">
  import { pathTo } from '../domain/drill';
  import { filterConcepts } from '../domain/filter';
  import { model } from '../domain/model';
  import type { PhraseRef } from '../domain/phrase-match';
  import { drillFound, finder, placeNeed, openComposer } from './composer-state.svelte';
  import { conceptLabel } from './concept-label';
  import { dock } from './dock-state.svelte';
  import DropDot from './DropDot.svelte';
  import { finderIds } from './finder-ids';
  import { t, type MessageKey } from './i18n.svelte';
  import { finderWords } from './phrase-search.svelte';

  /**
   * What the finder docked below acts on, right on home: without words or toggles the twelve
   * everyday feelings, with toggles the feelings that fit them (the general ones on top, the
   * finer under them, fading behind the sheet), with words the feelings and needs found among those. A tap marks
   * the feeling on the home drill, a second tap pours it.
   */
  const SIZE = 64;
  const audience = $derived(dock.kids ? 'kid' : 'adult');
  const typed = $derived(finderWords.phrase.trim() !== '');

  const feelings = $derived(
    typed
      ? finderWords.refs.filter((r) => r.kind === 'concept').map((r) => r.id)
      : finder.filter.length
        ? filterConcepts(finder.filter, audience, model, true).map((c) => c.id)
        : finderIds(audience),
  );
  const needs = $derived(typed ? finderWords.refs.filter((r) => r.kind !== 'concept') : []);

  const pick = (id: string): void => drillFound(pathTo(id, audience));
  const familyOf = (id: string): string =>
    t(`family.${model.concepts.find((c) => c.id === id)?.family}.name` as MessageKey);
  const needLabel = (r: PhraseRef): string => t((r.kind === 'need' ? `need.${r.id}` : `relneed.${r.id}`) as MessageKey);

  function pickNeed(r: PhraseRef): void {
    openComposer();
    placeNeed(r);
  }
</script>

<div class="found" data-testid="finder-found" aria-live="polite">
  {#if !feelings.length && !needs.length}
    <p class="hint">{t('composer.search.phrase.none')}</p>
  {/if}
  {#if feelings.length}
    <ul class="grid" aria-label={t('composer.search.phrase.feelings')}>
      {#each feelings as id (id)}
        <li>
          <button type="button" data-finder-drop={id} onclick={() => pick(id)}>
            <DropDot concepts={[id]} size={SIZE} rim />
            <span class="name">{conceptLabel(id)}</span>
            {#if typed || finder.filter.length}<span class="family">{familyOf(id)}</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  {#if needs.length}
    <div class="needs">
      {#each needs as r (`${r.kind}.${r.id}`)}
        <button type="button" class="chip" data-finder-drop="{r.kind}.{r.id}" onclick={() => pickNeed(r)}>{needLabel(r)}</button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .grid {
    list-style: none;
    margin: 1rem 0 0;
    padding: 0;
    display: grid;
    /* Four drops a row where there is room, three on a narrow phone. */
    grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
    gap: 0.4rem 0.2rem;
    width: 100%;
    max-width: 30rem;
    margin-inline: auto;
  }
  button[data-finder-drop]:not(.chip) {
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
  .name {
    font-size: var(--fs-meta);
    line-height: 1.2;
    text-align: center;
    hyphens: auto;
  }
  .family {
    font-size: var(--fs-label);
    line-height: 1.2;
    text-align: center;
    color: var(--text-dim);
  }
  .found {
    margin-top: 1rem;
    width: 100%;
    max-width: 30rem;
    margin-inline: auto;
  }
  .hint {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
    text-align: center;
  }
  .needs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.6rem;
  }
</style>
