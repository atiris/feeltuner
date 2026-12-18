<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from './i18n.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import NamePill from './NamePill.svelte';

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
<div class="kidname"><NamePill bind:value={name} label={nameLabel} {ready} {onconfirm} /></div>
{@render children?.()}

<style>
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
  }
  .kidname {
    margin-top: 0.8rem;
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
