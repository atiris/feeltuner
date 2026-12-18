<script lang="ts">
  import { INTIMATE_ACTIVITIES } from '../../domain/intimate';
  import { composer } from '../composer-state.svelte';
  import Scale from '../Scale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';

  /** The intimate record's compact controls above Misty: desire, what happened, satisfaction; all optional. */
  const msg = (key: string): string => t(key as MessageKey);
  const levels = (key: string): string[] => [1, 2, 3, 4, 5].map((n) => msg(`${key}.${n}`));
  const log = $derived(composer.intimate);
</script>

<div class="record" data-role="intimate-record">
  <Scale bind:value={() => log.desire, (v) => (composer.intimate.desire = v)} label={t('intimate.desire')} levels={levels('intimate.desire')} scale="desire" />
  <div class="beads" role="radiogroup" aria-label={t('intimate.activity')}>
    {#each INTIMATE_ACTIVITIES as a (a)}
      <button
        type="button"
        class="chip"
        role="radio"
        data-activity={a}
        aria-checked={log.activity === a}
        onclick={() => (composer.intimate.activity = log.activity === a ? null : a)}
      >
        {msg(`intimate.activity.${a}`)}
      </button>
    {/each}
  </div>
  <Scale bind:value={() => log.satisfaction, (v) => (composer.intimate.satisfaction = v)} label={t('intimate.satisfaction')} levels={levels('intimate.satisfaction')} scale="satisfaction" />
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
  .beads {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
  }
  button:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 2px;
  }
</style>
