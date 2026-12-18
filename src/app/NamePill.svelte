<script lang="ts">
  import { t } from './i18n.svelte';
  import GlassBead from './GlassBead.svelte';

  /** A name in one pill with its check bead; Enter or a tap confirms with the keyboard still open. */
  let {
    value = $bindable(''),
    label,
    ready,
    onconfirm,
    testid = 'firstrun-name',
  }: {
    value?: string;
    label: string;
    /** Whether the check bead may confirm the name as it stands. */
    ready: boolean;
    onconfirm: () => void;
    /** The input's test id; the bead's is the same with `-confirm`. */
    testid?: string;
  } = $props();

  const id = $props.id();

  function confirm(e: SubmitEvent): void {
    e.preventDefault();
    if (ready) onconfirm();
  }
</script>

<form class="name" onsubmit={confirm}>
  <label for={id}>{label}</label>
  <div class="pill">
    <input {id} type="text" bind:value maxlength="30" autocomplete="off" enterkeyhint="done" data-testid={testid} />
    <GlassBead label={t('firstrun.name.confirm')} type="submit" disabled={!ready} data-testid={`${testid}-confirm`} onpointerdown={(e) => e.preventDefault()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
    </GlassBead>
  </div>
</form>

<style>
  .name {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .pill {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }
  .pill input {
    flex: 1;
  }
</style>
