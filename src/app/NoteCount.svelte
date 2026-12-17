<script lang="ts">
  import { NOTE_MAX } from '../domain/entry';

  let { text }: { text: string } = $props();
</script>

{#if text.length >= NOTE_MAX * 0.9}
  <span class="count" class:full={text.length >= NOTE_MAX} aria-live="polite">{text.length} / {NOTE_MAX}</span>
{/if}

<style>
  .count {
    align-self: flex-end;
    font-size: var(--fs-meta);
    color: var(--text-dim);
    font-variant-numeric: tabular-nums;
  }
  .full {
    color: var(--c-threat);
  }
</style>
