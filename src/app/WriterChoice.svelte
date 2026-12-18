<script lang="ts">
  import type { ChildWriter } from '../domain/profile';
  import { t } from './i18n.svelte';

  /** Who writes a child's entries, two chips; `onpick` runs on a tap instead of binding the choice at once. */
  let { writer = $bindable('parent'), onpick }: { writer?: ChildWriter; onpick?: (writer: ChildWriter) => void } = $props();
  const id = $props.id();
  const WRITERS: readonly ChildWriter[] = ['child', 'parent'];
</script>

<p class="group-label" id={id}>{t('profiles.writer')}</p>
<div class="chips" role="radiogroup" aria-labelledby={id} data-testid="writer-choice">
  {#each WRITERS as w (w)}
    <button type="button" class="chip" role="radio" aria-checked={writer === w} data-writer={w} onclick={() => (onpick ? onpick(w) : (writer = w))}
      >{t(`profiles.writer.${w}`)}</button
    >
  {/each}
</div>

<style>
  p {
    margin: 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
</style>
