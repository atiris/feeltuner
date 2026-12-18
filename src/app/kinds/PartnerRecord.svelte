<script lang="ts">
  import { PARTNER_STEPS as STEPS } from '../../domain/partner';
  import { RELATIONSHIP_NEEDS, RELATIONSHIP_NEEDS_MAX, type RelationshipNeed } from '../../domain/share';
  import { composer } from '../composer-state.svelte';
  import Scale from '../Scale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';

  /** The partner record's compact controls above Misty: what I miss, what I give, the air between us, feelings. */
  const msg = (key: string): string => t(key as MessageKey);

  const log = $derived(composer.partner);
  const step = $derived(composer.partner.step);
  const at = $derived(STEPS.indexOf(step));

  /** Toggles a need of the row; a row holds a few, the newest tap past the limit is ignored. */
  function toggle(row: 'miss' | 'give', need: RelationshipNeed): void {
    const list = log[row];
    if (list.includes(need)) composer.partner[row] = list.filter((n) => n !== need);
    else if (list.length < RELATIONSHIP_NEEDS_MAX) composer.partner[row] = [...list, need];
  }
</script>

<div class="record" data-role="partner-record">
  <div class="seg" role="tablist" aria-label={t('peoplerec.steps')}>
    {#each STEPS as s (s)}
      <button type="button" role="tab" data-step={s} aria-selected={step === s} onclick={() => (composer.partner.step = s)}>
        {msg(`partner.step.${s}`)}
      </button>
    {/each}
  </div>

  <div class="control" role="tabpanel">
    {#if step === 'miss' || step === 'give'}
      <p class="head">{t('people.relNeeds')}</p>
      <div class="beads" role="group" aria-label={msg(`composer.say.partner.${step}`)} data-row={step}>
        {#each RELATIONSHIP_NEEDS as need (need)}
          <button type="button" class="chip" data-need={need} title={msg(`relneed.${need}.gloss`)} aria-pressed={log[step].includes(need)} onclick={() => toggle(step, need)}>
            {msg(`relneed.${need}`)}
          </button>
        {/each}
      </div>
    {:else if step === 'atmosphere'}
      <Scale bind:value={() => log.atmosphere, (v) => (composer.partner.atmosphere = v)} label={t('partner.atmosphere')} levels={[1, 2, 3, 4, 5].map((n) => msg('partner.atmosphere.' + n))} scale="partner-atmosphere" />
    {:else}
      <button type="button" class="chip" data-role="partner-feelings" onclick={() => (composer.partner.picking = true)}>
        {composer.poured.length ? t('peoplerec.feelings.count').replace('{n}', String(composer.poured.length)) : t('peoplerec.feelings.add')}
      </button>
    {/if}
  </div>

  {#if at < STEPS.length - 1}
    <button type="button" class="btn" data-role="partner-next" onclick={() => (composer.partner.step = STEPS[at + 1]!)}>{t('peoplerec.next')}</button>
  {/if}
</div>

<style>
  .record {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
    width: 100%;
    max-width: 26rem;
    margin-inline: auto;
    max-height: 100%;
    overflow-y: auto;
  }
  .seg {
    position: sticky;
    top: 0;
    z-index: 1;
  }
  .control {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 100%;
  }
  .beads {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
  }
  .head {
    margin: 0;
    text-align: center;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  button:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 2px;
  }
</style>
