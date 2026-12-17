<script lang="ts">
  import { INTENSITY_DEFAULT } from '../domain/entry';
  import AfterLog from './AfterLog.svelte';
  import { dock } from './dock-state.svelte';
  import { openRoute } from './router.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import { t } from './i18n.svelte';
  import { conceptLabel } from './concept-label';
  import { logFeeling, type Logged } from './quick-log';

  /**
   * The five basic feelings as living drops right on home: a tap logs one (the quick
   * log's path), the others step aside and the optional body and area steps open below.
   * Undo or done brings the row back. Each family moves in its own very gentle way.
   */
  interface Props {
    /** The journal changed: an entry was logged or undone. */
    onchange: () => void;
  }
  let { onchange }: Props = $props();

  /** Joy, sadness, fear, anger, disgust: a 3 + 2 cluster. */
  const BASIC = ['joy', 'sadness', 'fear', 'anger', 'disgust'] as const;
  const kid = dock.kids;
  /** Drop diameter, px. */
  const SIZE = 76;

  let chosen = $state<string | null>(null);
  let after = $state<Logged | null>(null);
  let error = $state(false);

  function reset(): void {
    chosen = null;
    after = null;
  }

  async function pick(id: string, from: Element): Promise<void> {
    if (chosen) return;
    chosen = id;
    error = false;
    try {
      after = await logFeeling(id, INTENSITY_DEFAULT, from, {
        // A body mark written after the undo would bring the entry back.
        undoing: (entry) => {
          if (after?.entry.id === entry.id) reset();
        },
        undone: onchange,
      });
      onchange();
    } catch {
      chosen = null;
      error = true;
    }
  }
</script>

<section class="home-drops" aria-label={t('log.basic')} data-testid="home-drops">
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <ul class="row" class:picked={chosen !== null}>
    {#each BASIC as id (id)}
      <li class:chosen={chosen === id} class:aside={chosen !== null && chosen !== id}>
        <button type="button" data-concept={id} disabled={chosen !== null} onclick={(e) => void pick(id, e.currentTarget)}>
          {#if kid}<FaceDrop concept={id} size={SIZE} rim />{:else}<DropDot concepts={[id]} size={SIZE} rim />{/if}
          <span class="name">{conceptLabel(id)}</span>
        </button>
      </li>
    {/each}
  </ul>
  {#if after}
    <div class="after">
      {#key after.entry.id}
        <AfterLog entry={after.entry} hue={after.hue} {kid} ondone={reset} />
      {/key}
    </div>
  {:else}
    <button type="button" class="btn" data-testid="home-body" onclick={() => openRoute('body')}>{t('home.body')}</button>
  {/if}
</section>

<style>
  .home-drops {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    margin: 1.4rem auto 0;
    max-width: 30rem;
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  /* Three drops on top, two below, the pair centred between them. */
  .row {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.9rem 0;
    width: 100%;
  }
  li {
    grid-column: span 2;
    transition: opacity var(--dur-fast) linear;
  }
  li:nth-child(4) {
    grid-column: 2 / span 2;
  }
  li:nth-child(5) {
    grid-column: 4 / span 2;
  }
  /* Nothing resizes on a pick: the rest fade, the chosen drop gets a white ring. */
  .aside {
    opacity: 0.55;
  }
  .chosen :global(.dot) {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }
  button[data-concept] {
    width: 100%;
    min-height: 7.6rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    padding: 0.3rem 0;
    font: inherit;
    color: var(--text);
    background: none;
    border: 0;
    border-radius: 1rem;
    cursor: pointer;
  }
  button:disabled {
    cursor: default;
  }
  .name {
    font-size: var(--fs-meta);
    line-height: 1.2;
    text-align: center;
    letter-spacing: -0.015em;
    hyphens: auto;
  }
  .after {
    margin-top: 0.4rem;
    padding: 0.9rem;
    border-radius: 1.25rem;
    background: color-mix(in oklab, var(--ink-1) 70%, transparent);
    backdrop-filter: blur(10px);
  }
</style>
