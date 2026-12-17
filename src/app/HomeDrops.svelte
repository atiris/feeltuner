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

  /** Which way a drop steps aside: away from the chosen one. */
  const side = (id: string): number => {
    const at = BASIC.indexOf((chosen ?? '') as (typeof BASIC)[number]);
    return Math.sign(BASIC.indexOf(id as (typeof BASIC)[number]) - at);
  };
</script>

<section class="home-drops" aria-label={t('log.basic')} data-testid="home-drops">
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <ul class="row" class:picked={chosen !== null}>
    {#each BASIC as id (id)}
      <li class:chosen={chosen === id} class:aside={chosen !== null && chosen !== id} style:--side={side(id)}>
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
    <button type="button" class="body-entry" data-testid="home-body" onclick={() => openRoute('body')}>{t('home.body')}</button>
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
    transition:
      translate var(--dur-pour) var(--ease-spring),
      scale var(--dur-pour) var(--ease-spring),
      opacity var(--dur-fast) linear;
  }
  li:nth-child(4) {
    grid-column: 2 / span 2;
  }
  li:nth-child(5) {
    grid-column: 4 / span 2;
  }
  /* The rest make room for the chosen drop; it swells a little as it is poured. */
  .aside {
    translate: calc(var(--side) * 0.9rem) 0.4rem;
    scale: 0.72;
    opacity: 0.55;
  }
  .chosen {
    scale: 1.12;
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
  .body-entry {
    min-height: 2.75rem;
    padding: 0 1.1rem;
    font: inherit;
    font-size: 0.9375rem;
    color: #fff;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.5);
    background: transparent;
    cursor: pointer;
  }
  .after {
    margin-top: 0.4rem;
    padding: 0.9rem;
    border-radius: 1.25rem;
    background: color-mix(in oklab, var(--ink-1) 70%, transparent);
    backdrop-filter: blur(10px);
  }

  @media (prefers-reduced-motion: reduce) {
    li {
      transition: opacity var(--dur-fast) linear;
    }
    .aside {
      translate: none;
      scale: none;
    }
    .chosen {
      scale: none;
    }
  }
</style>
