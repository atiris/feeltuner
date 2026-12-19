<script lang="ts">
  import LiquidToggle from './LiquidToggle.svelte';

  interface Props {
    label: string;
    hint: string;
    category?: string;
    checked: boolean;
    onchange: (checked: boolean) => void;
  }
  let { label, hint, category, checked, onchange }: Props = $props();
  const hintId = $props.id();
</script>

<div class="srow" data-question-category={category}>
  <div class="copy">
    <p class="name">{label}</p>
    <p class="hint" id={hintId}>{hint}</p>
  </div>
  <LiquidToggle {label} {checked} {onchange} describedBy={hintId} />
</div>

<style>
  .srow {
    flex-direction: row-reverse;
    justify-content: flex-end;
    align-items: flex-start;
    gap: 12px;
  }
  .copy {
    gap: 2px;
    padding-top: 6px;
    overflow-wrap: anywhere;
  }
</style>
