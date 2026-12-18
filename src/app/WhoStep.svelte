<script lang="ts">
  import { t } from './i18n.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import NamePill from './NamePill.svelte';

  /**
   * How finely the owner wants to name feelings: simple or complex as two cards, then the required name pill with its check bead.
   * Only the caller decides what the choice changes, on confirm; a tap on a card changes nothing yet.
   */
  let {
    simple = $bindable(false),
    name = $bindable(''),
    onconfirm,
  }: {
    simple?: boolean;
    name?: string;
    onconfirm: () => void;
  } = $props();
</script>

<h2>{t('firstrun.who.title')}</h2>
<div class="choices" data-testid="who-kind">
  {#each [true, false] as s (s)}
    <button type="button" class="chip choice" aria-pressed={simple === s} onclick={() => (simple = s)}>
      {#if s}<FaceDrop concept="joy" size={84} />{:else}<DropDot concepts={['calm']} size={84} />{/if}
      <strong>{t(s ? 'firstrun.vocab.simple' : 'firstrun.vocab.complex')}</strong>
      <span>{t(s ? 'firstrun.vocab.simple.hint' : 'firstrun.vocab.complex.hint')}</span>
    </button>
  {/each}
</div>
<div class="name"><NamePill bind:value={name} label={t('firstrun.who.name')} ready={name.trim() !== ''} {onconfirm} /></div>

<style>
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
  }
  .name {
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
