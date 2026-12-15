<script lang="ts">
  import { SHARE_LEVELS, type ShareLevel } from '../domain/share';
  import { t, type MessageKey } from './i18n.svelte';

  interface Props {
    level: ShareLevel;
    /** The "let's talk about this" flag; offered at level full only. Omit to hide it. */
    talk?: boolean;
    /** Called after the person chose a level. */
    onchange?: () => void;
  }
  let { level = $bindable(), talk = $bindable(), onchange }: Props = $props();
</script>

<div class="picker">
  <div class="group" role="radiogroup" aria-label={t('share.level.title')} data-testid="share-level">
    {#each SHARE_LEVELS as l (l)}
      <button type="button" class="chip" role="radio" aria-checked={level === l} data-level={l} onclick={() => {
          level = l;
          onchange?.();
        }}>
        {t(`share.level.${l}` as MessageKey)}
      </button>
    {/each}
  </div>
  <p class="hint">{t(`share.hint.${level}` as MessageKey)}</p>
  {#if talk !== undefined && level === 'full'}
    <label class="talk">
      <input type="checkbox" bind:checked={talk} />
      {t('share.talk')}
    </label>
  {/if}
</div>

<style>
  .picker {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: none;
    cursor: pointer;
  }
  .chip[aria-checked='true'] {
    background: rgb(255 255 255 / 0.16);
    border-color: var(--c-calm);
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .talk {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
  }
  .talk input {
    width: 1.3rem;
    height: 1.3rem;
  }
</style>
