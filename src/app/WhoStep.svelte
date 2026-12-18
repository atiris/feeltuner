<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from './i18n.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import GlassBead from './GlassBead.svelte';

  /**
   * Who a person is: adult or child as two cards, then the name pill with its check bead.
   * Only the caller decides what the choice changes, on confirm; a tap on a card changes nothing yet.
   */
  let {
    kid = $bindable(false),
    name = $bindable(''),
    title,
    nameLabel,
    ready = true,
    onconfirm,
    children,
  }: {
    kid?: boolean;
    name?: string;
    title: string;
    nameLabel: string;
    /** Whether the check bead may confirm the name as it stands. */
    ready?: boolean;
    onconfirm: () => void;
    /** Hints under the name pill. */
    children?: Snippet;
  } = $props();

  function confirm(e: SubmitEvent): void {
    e.preventDefault();
    if (ready) onconfirm();
  }
</script>

<h2>{title}</h2>
<div class="choices" data-testid="who-kind">
  {#each [false, true] as k (k)}
    <button type="button" class="chip choice" aria-pressed={kid === k} onclick={() => (kid = k)}>
      {#if k}<FaceDrop concept="joy" size={84} />{:else}<DropDot concepts={['calm']} size={84} />{/if}
      <strong>{t(k ? 'firstrun.mode.kid' : 'firstrun.mode.adult')}</strong>
      <span>{t(k ? 'firstrun.mode.kid.hint' : 'firstrun.mode.adult.hint')}</span>
    </button>
  {/each}
</div>
<!-- One pill: the name and its drop; Enter or a tap confirms with the keyboard still open. -->
<form class="kidname" onsubmit={confirm}>
  <label for="who-name">{nameLabel}</label>
  <div class="pill">
    <input id="who-name" type="text" bind:value={name} maxlength="30" autocomplete="off" enterkeyhint="done" data-testid="firstrun-name" />
    <GlassBead
      label={t('firstrun.name.confirm')}
      type="submit"
      disabled={!ready}
      data-testid="firstrun-name-confirm"
      onpointerdown={(e) => e.preventDefault()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
    </GlassBead>
  </div>
</form>
{@render children?.()}

<style>
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
  }
  .kidname {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: 0.8rem;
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
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  /* A chip stretched to a card: the same glass, only the shape differs. */
  .choice {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    align-items: center;
    text-align: center;
    text-wrap: balance;
    padding: 0.9rem 0.6rem;
    border-radius: var(--r-card);
  }
  .choice :global(.face),
  .choice :global(.dot) {
    margin-bottom: 0.4rem;
  }
  .choice span {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .choice[aria-pressed='true'] span {
    color: inherit;
  }
</style>
