<script lang="ts">
  import { ICON } from './icons';
  import { featureOn } from './profile-state.svelte';
  import { Tune, maxQuestions, type DontKnow } from '../domain/tune';
  import { FILTER_GROUPS, filterConcepts, toggleFilter, type FilterId } from '../domain/filter';
  import type { Question } from '../domain/model';
  import { PHRASE_MAX, type PhraseRef } from '../domain/phrase-match';
  import { composer, mark, placeFound, placeNeed, type SearchMode } from './composer-state.svelte';
  import { PhraseSearch } from './phrase-search.svelte';
  import { conceptLabel } from './concept-label';
  import ChipGroup from './ChipGroup.svelte';
  import DropDot from './DropDot.svelte';
  import GlassBead from './GlassBead.svelte';
  import SearchPill from './SearchPill.svelte';
  import { t, type MessageKey } from './i18n.svelte';

  interface Props {
    /** The tab the panel opens on. */
    mode: SearchMode;
    /** Closes the panel; the found feelings stay on the arc. */
    onclose: () => void;
  }
  let { mode, onclose }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const audience = $derived(featureOn('simpleVocab') ? 'kid' : 'adult');

  // svelte-ignore state_referenced_locally
  let tab = $state<SearchMode>(mode);

  // ---- Questions: the Tune engine, one answer at a time.
  // svelte-ignore state_referenced_locally
  const tune = new Tune(audience);
  let question = $state<Question | null>(tune.next());
  let asked = $state(0);
  let compare = $state<DontKnow | null>(null);

  const pictureOf = (q: Question | null, i: 0 | 1): string => (q?.pictures ? msg(`picture.${q.pictures[i]}`) : '');

  /** The feelings the questions led to go on the arc, the leading one marked. */
  function show(ids: string[]): void {
    composer.filter = [];
    composer.found = ids;
    mark({ kind: 'concept', id: ids[0]! });
    onclose();
  }

  function answer(a: 'yes' | 'no' | 'maybe' | 'dont_know'): void {
    const dk = tune.answer(a);
    if (dk) {
      compare = dk;
      return;
    }
    asked = tune.asked;
    if (tune.done) show(tune.result().map((c) => c.concept.id));
    else question = tune.next();
  }

  function back(): void {
    if (compare) compare = null;
    else if (tune.back()) {
      asked = tune.asked;
      question = tune.next();
    }
  }

  // ---- Phrase: the person's own words, never stored.
  const words = new PhraseSearch();
  $effect(() => () => words.stop());

  const feelings = $derived(words.refs.filter((r) => r.kind === 'concept'));
  const needs = $derived(words.refs.filter((r) => r.kind !== 'concept'));
  const needLabel = (r: PhraseRef): string => msg(r.kind === 'need' ? `need.${r.id}` : `relneed.${r.id}`);

  function pickFeeling(id: string): void {
    placeFound([id, ...feelings.map((r) => r.id).filter((x) => x !== id)]);
    onclose();
  }

  function pickNeed(r: PhraseRef): void {
    placeNeed(r);
    onclose();
  }

  // ---- Filter: chips narrow the feelings on the arc live.
  function toggle(id: FilterId): void {
    composer.filter = toggleFilter(composer.filter, id);
    composer.found = filterConcepts(composer.filter, audience).map((c) => c.id);
    mark(null);
  }
</script>

<div class="panel search" role="group" aria-label={t('composer.search.label')}>
  <SearchPill
    data-role="phrase"
    maxlength={PHRASE_MAX}
    label={t('composer.search.phrase')}
    bind:value={words.phrase}
    oninput={() => words.run()}
  />
  {#if words.phrase.trim()}
    <div class="found" aria-live="polite">
      {#if feelings.length}
        <div class="chips" role="group" aria-label={t('composer.search.phrase.feelings')}>
          {#each feelings as r (r.id)}
            <button type="button" class="chip drop" data-found={r.id} onclick={() => pickFeeling(r.id)}>
              <DropDot concepts={[r.id]} size={22} />{conceptLabel(r.id)}
            </button>
          {/each}
        </div>
      {/if}
      {#if needs.length}
        <div class="chips" role="group" aria-label={t('composer.search.phrase.needs')}>
          {#each needs as r (`${r.kind}.${r.id}`)}
            <button type="button" class="chip bead" data-found="{r.kind}.{r.id}" onclick={() => pickNeed(r)}>
              <span class="pearl" aria-hidden="true"></span>{needLabel(r)}
            </button>
          {/each}
        </div>
      {/if}
      {#if !words.refs.length}<p class="hint">{t('composer.search.phrase.none')}</p>{/if}
    </div>
  {:else}
    <p class="hint">{t('composer.search.phrase.hint')}</p>
  {/if}
  <div class="tabs">
    <div class="seg" role="tablist">
      <button type="button" role="tab" aria-selected={tab === 'questions'} onclick={() => (tab = 'questions')}>
        {t('composer.search.questions')}
      </button>
      <button type="button" role="tab" aria-selected={tab === 'filter'} onclick={() => (tab = 'filter')}>
        {t('composer.search.filter')}
      </button>
    </div>
    <span>
      <GlassBead label={t('composer.body.done')} data-role="panel-done" onclick={onclose}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
      </GlassBead>
    </span>
  </div>

  {#if tab === 'questions'}
    {#if compare}
      <p class="q">{audience === 'kid' ? t('tune.compare.hint.kid') : msg(compare.textKey)}</p>
      <div class="chips" role="group" aria-label={t('tune.compare.title')}>
        {#each compare.candidates as c (c.id)}
          <button type="button" class="chip" data-role="compare" onclick={() => show([c.id])}>{conceptLabel(c.id)}</button>
        {/each}
        <button type="button" class="chip" onclick={back}>{t('tune.answer.back')}</button>
      </div>
    {:else if question}
      <p class="q">{msg(`question.${question.id}.text`)}</p>
      <p class="hint">{t('tune.step').replace('{n}', String(asked + 1)).replace('{max}', String(maxQuestions(audience)))}</p>
      <div class="chips" role="group" aria-label={msg(`question.${question.id}.text`)}>
        <button type="button" class="chip" onclick={() => answer('yes')}>
          {audience === 'kid' ? pictureOf(question, 0) : t('tune.answer.yes')}
        </button>
        <button type="button" class="chip" onclick={() => answer('no')}>
          {audience === 'kid' ? pictureOf(question, 1) : t('tune.answer.no')}
        </button>
        <button type="button" class="chip" onclick={() => answer('maybe')}>
          {t(audience === 'kid' ? 'tune.answer.both' : 'tune.answer.maybe')}
        </button>
        <button type="button" class="chip" onclick={() => answer('dont_know')}>{t('tune.answer.dont_know')}</button>
        <button type="button" class="chip" onclick={back} disabled={asked === 0}>{t('tune.answer.back')}</button>
      </div>
    {/if}
  {:else}
    <div class="groups">
      {#each FILTER_GROUPS as g (g.id)}
        <ChipGroup
          id={g.id}
          options={g.options}
          chosen={composer.filter}
          ontoggle={toggle}
          hint={g.id === 'tone' ? 'filter.hint.several' : undefined}
        />
      {/each}
    </div>
    <p class="hint" aria-live="polite">
      {composer.filter.length ? t('composer.filter.count').replace('{n}', String(composer.found.length)) : t('composer.filter.hint')}
    </p>
  {/if}
</div>

<style>
  /* Over the picker's top rows and the search bead, below Misty's bubble. */
  .search {
    position: absolute;
    z-index: 2;
    display: flex;
    touch-action: auto;
    background: var(--panel-fill);
    top: 0;
    left: 0;
    right: 0;
    flex-direction: column;
    gap: 0.5rem;
    max-height: 46dvh;
    overflow-y: auto;
    padding: calc(var(--safe-top) + 0.6rem) calc(var(--safe-right) + var(--space)) 0.8rem calc(var(--safe-left) + var(--space));
    border-radius: 0 0 var(--r-sheet) var(--r-sheet);
  }
  .found {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .chip.drop,
  .chip.bead {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding-left: 0.55rem;
  }
  .pearl {
    width: 1.1rem;
    height: 1.1rem;
    border-radius: 50%;
    background: radial-gradient(circle at 32% 28%, rgb(var(--glint) / 0.85), rgb(var(--glint) / 0.15) 60%);
    box-shadow: inset 0 0 0 1px rgb(var(--glint) / 0.45);
  }
  .tabs {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .seg {
    flex: 1;
  }
  .q {
    margin: 0;
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .groups {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
</style>
