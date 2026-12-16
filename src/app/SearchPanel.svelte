<script lang="ts">
  import { Tune, maxQuestions, type DontKnow } from '../domain/tune';
  import { FILTER_GROUPS, filterConcepts, toggleFilter, type FilterId } from '../domain/filter';
  import type { Question } from '../domain/model';
  import { isCircle } from '../domain/people';
  import { matchPhrase, PHRASE_MAX, type PhraseKind, type PhraseOptions, type PhraseRef } from '../domain/phrase-match';
  import { RELATIONSHIP_NEEDS_MAX, type RelationshipNeed } from '../domain/share';
  import { modelAsk } from './ai-state.svelte';
  import { composer, kindsOffered, mark, type SearchMode } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import { conceptLabel } from './concept-label';
  import DropDot from './DropDot.svelte';
  import { t, type MessageKey } from './i18n.svelte';

  interface Props {
    /** The tab the panel opens on. */
    mode: SearchMode;
    /** Closes the panel; the found feelings stay on the arc. */
    onclose: () => void;
  }
  let { mode, onclose }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const audience = $derived(dock.kids ? 'kid' : 'adult');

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

  // ---- Phrase: the person's own words. The phrase lives only in this field: never stored, logged or saved.
  let phrase = $state('');
  let refs = $state<PhraseRef[]>([]);
  /** The model is asked once typing pauses; word matching answers at once. */
  const MODEL_PAUSE_MS = 600;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let asking: AbortController | null = null;

  /** The active language's text; undefined for a key it lacks, so a key is never matched as words. */
  const textOf = (key: string): string | undefined => {
    const v = msg(key);
    return v === key ? undefined : v;
  };
  const phraseOptions = (): PhraseOptions => {
    const offered = kindsOffered();
    const kinds: PhraseKind[] = ['concept'];
    if (offered.includes('family')) kinds.push('need');
    if (offered.includes('partner')) kinds.push('relneed');
    return { audience, kinds };
  };

  function search(): void {
    clearTimeout(timer);
    asking?.abort();
    asking = null;
    const opts = phraseOptions();
    refs = matchPhrase(phrase, textOf, opts).map(({ kind, id }) => ({ kind, id }));
    const ask = modelAsk();
    if (!ask || !phrase.trim()) return;
    const words = phrase;
    timer = setTimeout(async () => {
      const cancel = new AbortController();
      asking = cancel;
      // Loaded only when the model is on: the prompt module carries the English labels.
      const { findByPhrase } = await import('../ai/suggest');
      if (cancel.signal.aborted) return;
      const found = await findByPhrase(words, textOf, opts, ask, undefined, undefined, cancel.signal);
      if (!cancel.signal.aborted) refs = found.refs;
    }, MODEL_PAUSE_MS);
  }

  $effect(() => () => {
    clearTimeout(timer);
    asking?.abort();
  });

  const feelings = $derived(refs.filter((r) => r.kind === 'concept'));
  const needs = $derived(refs.filter((r) => r.kind !== 'concept'));
  const needLabel = (r: PhraseRef): string => msg(r.kind === 'need' ? `need.${r.id}` : `relneed.${r.id}`);

  /** A found feeling is marked in the picker, the other found feelings beside it. */
  function pickFeeling(id: string): void {
    if (composer.kind === 'partner') composer.partner.picking = true;
    else if (isCircle(composer.kind)) composer.circle.picking = true;
    else composer.kind = 'mind';
    composer.filter = [];
    composer.found = [id, ...feelings.map((r) => r.id).filter((x) => x !== id)];
    mark({ kind: 'concept', id });
    onclose();
  }

  /** A relationship need opens the partner record with it in "what I miss"; a general need opens the family record with it. */
  function pickNeed(r: PhraseRef): void {
    if (r.kind === 'relneed') {
      const id = r.id as RelationshipNeed;
      const miss = composer.partner.miss;
      Object.assign(composer.partner, {
        picking: false,
        step: 'miss',
        miss: miss.includes(id) || miss.length >= RELATIONSHIP_NEEDS_MAX ? miss : [...miss, id],
      });
      composer.kind = 'partner';
    } else {
      const needs = composer.circle.needs;
      Object.assign(composer.circle, { picking: false, step: 'needs', needs: needs.includes(r.id) ? needs : [...needs, r.id] });
      composer.kind = 'family';
    }
    mark(null);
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
  <input
    class="phrase"
    type="search"
    data-role="phrase"
    maxlength={PHRASE_MAX}
    autocomplete="off"
    spellcheck="false"
    aria-label={t('composer.search.phrase')}
    placeholder={t('composer.search.phrase')}
    bind:value={phrase}
    oninput={search}
  />
  {#if phrase.trim()}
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
              <span class="glass" aria-hidden="true"></span>{needLabel(r)}
            </button>
          {/each}
        </div>
      {/if}
      {#if !refs.length}<p class="hint">{t('composer.search.phrase.none')}</p>{/if}
    </div>
  {:else}
    <p class="hint">{t('composer.search.phrase.hint')}</p>
  {/if}
  <div class="tabs" role="tablist">
    <button type="button" role="tab" aria-selected={tab === 'questions'} onclick={() => (tab = 'questions')}>
      {t('composer.search.questions')}
    </button>
    <button type="button" role="tab" aria-selected={tab === 'filter'} onclick={() => (tab = 'filter')}>
      {t('composer.search.filter')}
    </button>
    <button type="button" class="close" data-role="panel-done" aria-label={t('composer.body.done')} onclick={onclose}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
    </button>
  </div>

  {#if tab === 'questions'}
    {#if compare}
      <p class="q">{audience === 'kid' ? t('tune.compare.hint.kid') : msg(compare.textKey)}</p>
      <div class="chips" role="group" aria-label={t('tune.compare.title')}>
        {#each compare.candidates as c (c.id)}
          <button type="button" class="chip" data-role="compare" onclick={() => show([c.id])}>{conceptLabel(c.id)}</button>
        {/each}
        <button type="button" class="chip soft" onclick={back}>{t('tune.answer.back')}</button>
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
        <button type="button" class="chip soft" onclick={() => answer('dont_know')}>{t('tune.answer.dont_know')}</button>
        <button type="button" class="chip soft" onclick={back} disabled={asked === 0}>{t('tune.answer.back')}</button>
      </div>
    {/if}
  {:else}
    <div class="groups">
      {#each FILTER_GROUPS as g (g.id)}
        <div class="chips" role="group" aria-label={msg(`composer.filter.${g.id}`)}>
          {#each g.options as o (o)}
            <button
              type="button"
              class="chip"
              data-filter={o}
              aria-pressed={composer.filter.includes(o)}
              onclick={() => toggle(o)}
            >
              {msg(`composer.filter.${o}`)}
            </button>
          {/each}
        </div>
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
    background: color-mix(in oklab, var(--ink-0) 88%, transparent);
    top: 0;
    left: 0;
    right: 0;
    flex-direction: column;
    gap: 0.5rem;
    max-height: 46dvh;
    overflow-y: auto;
    padding: calc(var(--safe-top) + 0.6rem) calc(var(--safe-right) + var(--space)) 0.8rem calc(var(--safe-left) + var(--space));
    border-radius: 0 0 1.4rem 1.4rem;
  }
  .phrase {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: rgb(255 255 255 / 0.06);
  }
  .phrase::placeholder {
    color: var(--text);
    opacity: 0.6;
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
  .glass {
    width: 1.1rem;
    height: 1.1rem;
    border-radius: 50%;
    background: radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.85), rgb(255 255 255 / 0.15) 60%);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.45);
  }
  .tabs {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .tabs [role='tab'] {
    min-height: 2.5rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.25);
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
  }
  .tabs [role='tab'][aria-selected='true'] {
    color: var(--ink-0);
    background: var(--text);
  }
  .close {
    margin-left: auto;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    color: var(--text);
    border: 0;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
  }
  .close svg {
    width: 1.4rem;
    height: 1.4rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .q {
    margin: 0;
    font-size: 1.05rem;
  }
  .hint {
    margin: 0;
    font-size: 0.8rem;
    opacity: 0.7;
  }
  .groups {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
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
  .chip.soft {
    opacity: 0.75;
  }
  .chip[aria-pressed='true'] {
    color: var(--ink-0);
    background: var(--text);
  }
  .chip:disabled {
    opacity: 0.35;
  }
</style>
