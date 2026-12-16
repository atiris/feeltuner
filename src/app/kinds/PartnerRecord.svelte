<script lang="ts">
  import { PARTNER_STEPS as STEPS, type PartnerStep as Step } from '../../domain/partner';
  import { RELATIONSHIP_NEEDS, RELATIONSHIP_NEEDS_MAX, type RelationshipNeed } from '../../domain/share';
  import { composer } from '../composer-state.svelte';
  import DropScale from '../DropScale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';

  /** The partner record's compact controls above Misty: what I miss, what I give, the air between us, feelings. */
  const msg = (key: string): string => t(key as MessageKey);

  const log = $derived(composer.partner);
  const step = $derived(composer.partner.step);
  const at = $derived(STEPS.indexOf(step));

  function done(s: Step): boolean {
    if (s === 'atmosphere') return log.atmosphere > 0;
    if (s === 'feelings') return composer.poured.length > 0;
    return log[s].length > 0;
  }

  /** Toggles a need of the row; a row holds a few, the newest tap past the limit is ignored. */
  function toggle(row: 'miss' | 'give', need: RelationshipNeed): void {
    const list = log[row];
    if (list.includes(need)) composer.partner[row] = list.filter((n) => n !== need);
    else if (list.length < RELATIONSHIP_NEEDS_MAX) composer.partner[row] = [...list, need];
  }
</script>

<div class="record" data-role="partner-record">
  <div class="steps" role="tablist" aria-label={t('circle.steps')}>
    {#each STEPS as s (s)}
      <button type="button" role="tab" class="step" class:done={done(s)} data-step={s} aria-selected={step === s} onclick={() => (composer.partner.step = s)}>
        {msg(`partner.step.${s}`)}
      </button>
    {/each}
  </div>

  <div class="control" role="tabpanel">
    {#if step === 'miss' || step === 'give'}
      <div class="beads" role="group" aria-label={msg(`composer.say.partner.${step}`)} data-row={step}>
        {#each RELATIONSHIP_NEEDS as need (need)}
          <button type="button" class="chip" data-need={need} title={msg(`relneed.${need}.gloss`)} aria-pressed={log[step].includes(need)} onclick={() => toggle(step, need)}>
            {msg(`relneed.${need}`)}
          </button>
        {/each}
      </div>
    {:else if step === 'atmosphere'}
      <div class="atm">
        <DropScale bind:value={() => log.atmosphere, (v) => (composer.partner.atmosphere = v)} label={t('partner.atmosphere')} scale="partner-atmosphere" />
        {#if log.atmosphere}
          <button type="button" class="clear" aria-label={`${t('partner.atmosphere')}: ×`} onclick={() => (composer.partner.atmosphere = 0)}>×</button>
        {/if}
      </div>
    {:else}
      <button type="button" class="chip" data-role="partner-feelings" onclick={() => (composer.partner.picking = true)}>
        {composer.poured.length ? t('circle.feelings.count').replace('{n}', String(composer.poured.length)) : t('circle.feelings.add')}
      </button>
    {/if}
  </div>

  {#if at < STEPS.length - 1}
    <button type="button" class="next" data-role="partner-next" onclick={() => (composer.partner.step = STEPS[at + 1]!)}>{t('circle.next')}</button>
  {/if}
</div>

<style>
  .record {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    max-height: 100%;
    overflow-y: auto;
  }
  .steps,
  .beads,
  .control {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem 0.8rem;
  }
  .beads {
    gap: 0.3rem;
  }
  .step,
  .chip,
  .next {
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
  .atm {
    display: flex;
    align-items: center;
  }
  .clear {
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    color: var(--text-dim);
    font-size: 1.1rem;
    border: 0;
    background: none;
    cursor: pointer;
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
