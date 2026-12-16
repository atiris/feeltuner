<script lang="ts">
  import { INTIMATE_ACTIVITIES } from '../../domain/intimate';
  import { composer } from '../composer-state.svelte';
  import DropScale from '../DropScale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';

  /** The intimate record's compact controls above Misty: desire, what happened, satisfaction; all optional. */
  const msg = (key: string): string => t(key as MessageKey);
  const log = $derived(composer.intimate);
</script>

<div class="record" data-role="intimate-record">
  <DropScale bind:value={() => log.desire, (v) => (composer.intimate.desire = v)} label={t('intimate.desire')} scale="desire" />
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
  <DropScale bind:value={() => log.satisfaction, (v) => (composer.intimate.satisfaction = v)} label={t('intimate.satisfaction')} scale="satisfaction" />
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
  .beads {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
  }
  .chip {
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
  .chip[aria-checked='true'] {
    border-color: var(--c-calm);
    background: color-mix(in oklab, var(--c-calm) 22%, var(--ink-0));
  }
  button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
