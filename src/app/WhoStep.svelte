<script lang="ts">
  import { t } from './i18n.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import LiquidToggle from './LiquidToggle.svelte';

  /**
   * How finely the owner wants to name feelings: simple or complex as two cards; complex adds the two
   * extensions as switches. Only the caller decides what the choice changes, when the welcome finishes.
   */
  let {
    simple = $bindable(false),
    partner = $bindable(true),
    anchors = $bindable(true),
  }: {
    simple?: boolean;
    partner?: boolean;
    anchors?: boolean;
  } = $props();
</script>

<h2>{t('firstrun.who.title')}</h2>
<div class="choices" data-testid="who-kind">
  {#each [false, true] as s (s)}
    <button type="button" class="chip choice" aria-pressed={simple === s} onclick={() => (simple = s)}>
      {#if s}<FaceDrop concept="joy" size={84} />{:else}<DropDot concepts={['calm']} size={84} />{/if}
      <strong>{t(s ? 'firstrun.vocab.simple' : 'firstrun.vocab.complex')}</strong>
      <span>{t(s ? 'firstrun.vocab.simple.hint' : 'firstrun.vocab.complex.hint')}</span>
    </button>
  {/each}
</div>
{#if !simple}
  <p class="caps">{t('firstrun.ext.title')}</p>
  <div class="row">
    <span>{t('firstrun.ext.partner')}</span>
    <LiquidToggle checked={partner} label={t('firstrun.ext.partner')} onchange={(v) => (partner = v)} />
  </div>
  <div class="row">
    <span>{t('firstrun.ext.anchors')}<small>{t('firstrun.ext.anchors.hint')}</small></span>
    <LiquidToggle checked={anchors} label={t('firstrun.ext.anchors')} onchange={(v) => (anchors = v)} />
  </div>
  <p class="more">{t('firstrun.ext.more').replace('{where}', t('me.tuning'))}</p>
{/if}

<style>
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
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
  .caps {
    margin: 0.4rem 0 0;
    font-size: var(--fs-label);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
  }
  .row small {
    display: block;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .more {
    margin: 0;
    font-size: 13px;
    color: var(--text-dim);
  }
</style>
