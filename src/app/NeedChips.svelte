<script lang="ts">
  import { featureOn } from './profile-state.svelte';
  import { KID_NEEDS, NEEDS } from '../domain/share';
  import { t, type MessageKey } from './i18n.svelte';

  interface Props {
    needs: string[];
    label?: string;
    /** Called after a chip was toggled by the person. */
    onchange?: () => void;
  }
  let { needs = $bindable(), label = t('share.needs.title'), onchange }: Props = $props();

  const toggle = (id: string): void => {
    needs = needs.includes(id) ? needs.filter((n) => n !== id) : [...needs, id];
    onchange?.();
  };
</script>

<div class="group" role="group" aria-label={label} data-testid="need-chips">
  {#each featureOn('simpleVocab') ? KID_NEEDS : NEEDS as id (id)}
    <button type="button" class="chip" aria-pressed={needs.includes(id)} data-need={id} onclick={() => toggle(id)}>
      {t(`need.${id}` as MessageKey)}
    </button>
  {/each}
</div>

<style>
  .group {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
</style>
