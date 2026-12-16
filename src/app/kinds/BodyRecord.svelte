<script lang="ts">
  import { BODY_STEPS, type BodyStep } from '../../domain/composer';
  import { SLEEP_HOURS_MAX } from '../../domain/entry';
  import { model } from '../../domain/model';
  import { composer } from '../composer-state.svelte';
  import DropScale from '../DropScale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';

  /** The body record's compact controls above Misty: one question at a time, the step beads to move between them. */
  interface Props {
    /** Opens the body figure overlay. */
    onmap: () => void;
  }
  let { onmap }: Props = $props();

  /** Where the sleep stepper starts when nothing is given yet. */
  const SLEEP_START = 7;

  const msg = (key: string): string => t(key as MessageKey);
  const log = $derived(composer.body);
  const at = $derived(BODY_STEPS.indexOf(composer.bodyStep));

  function done(step: BodyStep): boolean {
    if (step === 'energy') return log.energy > 0;
    if (step === 'sleep') return log.sleepHours !== null || log.sleepQuality > 0;
    if (step === 'map') return log.marks.length > 0;
    return log.states.length > 0;
  }

  function sleepBy(delta: number): void {
    const from = log.sleepHours ?? SLEEP_START - delta;
    composer.body.sleepHours = Math.min(SLEEP_HOURS_MAX, Math.max(0, from + delta));
  }

  function toggleState(id: string): void {
    composer.body.states = log.states.includes(id) ? log.states.filter((s) => s !== id) : [...log.states, id];
  }

  const next = (): void => {
    composer.bodyStep = BODY_STEPS[(at + 1) % BODY_STEPS.length]!;
  };
</script>

<div class="record" data-role="body-record">
  <div class="steps" role="tablist" aria-label={t('composer.body.steps')}>
    {#each BODY_STEPS as step (step)}
      <button
        type="button"
        role="tab"
        class="step"
        class:done={done(step)}
        data-step={step}
        aria-selected={composer.bodyStep === step}
        onclick={() => (composer.bodyStep = step)}
      >
        {msg(`composer.body.step.${step}`)}
      </button>
    {/each}
  </div>

  <div class="control" role="tabpanel">
    {#if composer.bodyStep === 'energy'}
      <DropScale bind:value={composer.body.energy} label={t('composer.body.energy')} scale="energy" />
    {:else if composer.bodyStep === 'sleep'}
      <div class="sleep" role="group" aria-label={t('composer.body.hours')}>
        <span class="name">{t('composer.body.hours')}</span>
        <div class="stepper">
          <button type="button" class="bead" data-role="sleep-less" aria-label={t('composer.body.hours.less')} disabled={log.sleepHours === 0} onclick={() => sleepBy(-0.5)}>−</button>
          <output data-role="sleep-hours">{log.sleepHours === null ? '–' : t('composer.body.hours.value').replace('{n}', String(log.sleepHours))}</output>
          <button type="button" class="bead" data-role="sleep-more" aria-label={t('composer.body.hours.more')} disabled={log.sleepHours === SLEEP_HOURS_MAX} onclick={() => sleepBy(0.5)}>+</button>
        </div>
      </div>
      <DropScale bind:value={composer.body.sleepQuality} label={t('composer.body.quality')} scale="sleep" />
    {:else if composer.bodyStep === 'map'}
      <button type="button" class="wide" data-role="body-map" onclick={onmap}>
        {log.marks.length ? t('composer.ctx.bodyCount').replace('{n}', String(log.marks.length)) : t('composer.body.map')}
      </button>
    {:else}
      <div class="states" role="group" aria-label={t('composer.body.step.states')}>
        {#each model.bodyStates as b (b.id)}
          <button type="button" class="chip" data-state={b.id} aria-pressed={log.states.includes(b.id)} onclick={() => toggleState(b.id)}>
            {msg(`body.${b.id}.label`)}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {#if at < BODY_STEPS.length - 1}
    <button type="button" class="next" data-role="body-next" onclick={next}>{t('composer.body.next')}</button>
  {/if}
</div>

<style>
  .record {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  .steps {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
  }
  .step,
  .chip,
  .wide,
  .next,
  .bead {
    min-height: 2.75rem;
    padding: 0 0.85rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 55%, transparent);
    cursor: pointer;
  }
  .step {
    min-height: 2.25rem;
    color: var(--text-dim);
  }
  .step.done {
    color: var(--text);
  }
  .step[aria-selected='true'],
  .chip[aria-pressed='true'] {
    color: var(--text);
    border-color: var(--c-calm);
    background: color-mix(in oklab, var(--c-calm) 22%, var(--ink-0));
  }
  .control {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem 1rem;
  }
  .sleep {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }
  .name {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .stepper {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .bead {
    width: 2.75rem;
    padding: 0;
    font-size: 1.2rem;
  }
  .bead:disabled {
    opacity: 0.35;
    cursor: default;
  }
  output {
    min-width: 4.5rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .states {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
  }
  .next {
    color: var(--c-calm);
    border-color: var(--c-calm);
  }
  button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
