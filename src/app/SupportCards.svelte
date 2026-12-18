<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { model, scenarioStepKey, scenarioTitleKey, type Variant } from '../domain/model';
  import { ARTICLE_PREFIX, HELPED, type Helped, type RecoEvent } from '../domain/reco-log';
  import { askedTitle } from './asked-title';
  import type { Suggestion } from '../ai/suggest';
  import { t, type MessageKey } from './i18n.svelte';
  import { articleOf, ensureArticles } from './articles.svelte';

  $effect(() => {
    if (scenario?.article || ask?.scenarioId.startsWith(ARTICLE_PREFIX)) ensureArticles();
  });

  interface Props {
    result: Suggestion;
    /** The relationship need the `partner` reason names. */
    partnerNeed?: string;
    /** A card was opened. */
    onopen?: (id: string) => void;
    /** The answer to "did it help?" on the last step of an opened card. */
    onhelped?: (id: string, helped: Helped) => void;
    /** The cards leave the screen (a new tab, or the sheet closes) with the result last shown; read once, at mount. */
    onleave?: (result: Suggestion) => void;
    /** A scenario opened on an earlier what-now, asked about once more, softly. */
    ask?: RecoEvent;
    onanswer?: (helped: Helped) => void;
  }
  let { result, partnerNeed, onopen, onhelped, onleave, ask, onanswer }: Props = $props();
  // Read once and kept from the last render: when the cards leave, the props already describe what comes next.
  const leave = untrack(() => onleave);
  let shown = untrack(() => result);
  $effect(() => {
    shown = result;
  });
  onDestroy(() => leave?.(shown));

  const msg = (key: string): string => t(key as MessageKey);
  /** A `trend` names the district its scenario is about: a long stay there, or a drift toward it. */
  function trendKey(id: string): string {
    const intent = model.scenarios.find((s) => s.id === id)?.intent;
    if (intent?.longStay?.length === 1) return `support.reason.stay.${intent.longStay[0]}`;
    if (intent?.driftToward?.length === 1) return `support.reason.trend.${intent.driftToward[0]}`;
    return 'support.reason.trend';
  }
  const reason = (code: string, id: string): string =>
    code === 'trend'
      ? msg(trendKey(id))
      : msg(`support.reason.${code}`).replace('{need}', partnerNeed ? msg(`relneed.${partnerNeed}`).toLowerCase() : '');

  /** A communication scenario (one with an article) was offered: the question game is a way to practise it. */
  const talkOffered = $derived(result.scenarioIds.some((id) => model.scenarios.find((s) => s.id === id)?.article));

  let openId = $state<string | null>(null);
  let step = $state(1);

  const scenario = $derived(model.scenarios.find((s) => s.id === openId));
  /** The picked shade of a scenario's advice; the first listed once the shown answer no longer names the open card. */
  const variantOf = (id: string): Variant =>
    result.variants[result.scenarioIds.indexOf(id)] ?? model.scenarios.find((s) => s.id === id)!.variants[0]!;

  /** The answers given on this screen, per scenario id. */
  let answers = $state<Record<string, Helped>>({});

  function open(id: string): void {
    openId = id;
    step = 1;
    onopen?.(id);
  }
  function answer(id: string, h: Helped): void {
    answers[id] = h;
    onhelped?.(id, h);
  }
</script>

{#snippet beads(chosen: Helped | undefined, pick: (h: Helped) => void)}
  <div class="beads" role="group" aria-label={t('whatnow.didhelp')}>
    {#each HELPED as h (h)}
      <button type="button" class="chip" aria-pressed={chosen === h} data-helped={h} onclick={() => pick(h)}>
        {t(`reco.${h}`)}
      </button>
    {/each}
  </div>
{/snippet}

{#if ask && onanswer}
  <section class="card glass-card ask" data-testid="reco-ask">
    <p>{t('reco.ask').replace('{title}', askedTitle(ask, (code) => articleOf(code)?.title, (id, variant) => msg(scenarioTitleKey(id, variant))))}</p>
    {@render beads(undefined, onanswer)}
  </section>
{/if}

{#if result.scenarioIds.length}
  <section data-testid="support" data-engine={result.engine}>
    <h4>{t('support.title')}</h4>
    {#if result.engine === 'model'}<p class="muted" data-testid="ai-picked">{t('ai.picked')}</p>{/if}
    {#if scenario}
      <div class="card glass-card" data-testid="support-card" data-scenario={scenario.id}>
        <span class="goal">{msg(`whatnow.goal.${scenario.goal}`)}</span>
        <h3>{msg(scenarioTitleKey(scenario.id, variantOf(scenario.id)))}</h3>
        {#if scenario.pacer}
          <div class="pacer" role="img" aria-label={t('support.pacer')}><span class="drop"></span></div>
        {/if}
        <p class="muted">{t('support.step')} {step} / {scenario.steps.length}</p>
        <p data-testid="support-step">{msg(scenarioStepKey(scenario.id, variantOf(scenario.id), scenario.steps[step - 1]!))}</p>
        <div class="actions">
          <button type="button" class="btn" disabled={step === 1} onclick={() => (step -= 1)}>
            {t('support.back')}
          </button>
          {#if step < scenario.steps.length}
            <button type="button" class="btn" onclick={() => (step += 1)}>{t('support.next')}</button>
          {:else}
            <button type="button" class="btn" onclick={() => (openId = null)}>{t('support.done')}</button>
          {/if}
        </div>
        {#if scenario.article}
          <p><a class="btn" href={`#/articles/${scenario.article}`} data-testid="support-article">{t('support.read')}: {articleOf(scenario.article)?.title ?? scenario.article}</a></p>
        {/if}
        {#if step === scenario.steps.length}
          <p class="muted">{t('whatnow.didhelp')}</p>
          {@render beads(answers[scenario.id], (h) => answer(scenario.id, h))}
        {/if}
      </div>
    {:else}
      <ul class="list">
        {#each result.scenarioIds as id, i (id)}
          <li class="card glass-card">
            <h3>{msg(scenarioTitleKey(id, variantOf(id)))}</h3>
            <p class="muted" data-testid="support-reason">{reason(result.reasonCodes[i]!, id)}</p>
            <button type="button" class="btn" onclick={() => open(id)} data-scenario={id}>
              {t('support.start')}
            </button>
          </li>
        {/each}
      </ul>
      {#if talkOffered}
        <p><a class="card glass-card" href="#/talk" data-testid="support-talk">{t('talk.link')}</a></p>
      {/if}
    {/if}
  </section>
{/if}

<style>
  h4 {
    margin: 0.6rem 0 0.2rem;
    font-size: var(--fs-label);
    color: var(--text-dim);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-row);
    font-weight: 600;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted,
  .goal {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .list .btn {
    align-self: flex-start;
  }
  .beads {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .ask {
    margin-block: 0.6rem;
  }
  .pacer {
    display: grid;
    place-items: center;
    height: 6rem;
  }
  .drop {
    width: 3rem;
    height: 3rem;
    border-radius: 55% 45% 50% 50% / 60% 60% 40% 40%;
    background: color-mix(in oklab, var(--c-calm) 70%, rgb(var(--glint)));
    animation: breathe 16s ease-in-out infinite;
  }
  /* Box breathing: in 4 s, hold 4 s, out 4 s, hold 4 s. */
  @keyframes breathe {
    0%,
    100% {
      transform: scale(0.6);
    }
    25%,
    50% {
      transform: scale(1.6);
    }
    75% {
      transform: scale(0.6);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .drop {
      animation: none;
      transform: scale(1.1);
    }
  }
</style>
