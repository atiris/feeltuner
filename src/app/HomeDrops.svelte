<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import { INTENSITY_DEFAULT } from '../domain/entry';
  import { suggestConcepts } from '../domain/journal';
  import AfterLog from './AfterLog.svelte';
  import { dock } from './dock-state.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import { t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
  import { logFeeling, type Logged } from './quick-log';
  import { activeId } from './session.svelte';

  /**
   * A few feelings the profile usually logs, as drops right on home: a tap logs one
   * (the quick log's path), the others step aside and the optional body and area steps
   * open below. Undo or done brings the row back.
   */
  interface Props {
    /** The journal changed: an entry was logged or undone. */
    onchange: () => void;
  }
  let { onchange }: Props = $props();

  const COUNT = 5;
  const kid = dock.kids;
  const audience = kid ? 'kid' : 'adult';

  let usual = $state<string[]>([]);
  let hasHistory = $state(false);
  let chosen = $state<string | null>(null);
  let after = $state<Logged | null>(null);
  let error = $state(false);

  async function load(): Promise<void> {
    try {
      const entries = await listEntries(await getDb(), activeId());
      hasHistory = entries.length > 0;
      usual = suggestConcepts(entries, audience, COUNT);
    } catch {
      usual = suggestConcepts([], audience, COUNT);
    }
  }

  onMount(() => void load());

  function reset(): void {
    chosen = null;
    after = null;
    void load();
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
    const at = usual.indexOf(chosen ?? '');
    return Math.sign(usual.indexOf(id) - at);
  };
</script>

<section class="home-drops" aria-labelledby="home-drops-title" data-testid="home-drops">
  <h3 id="home-drops-title" class="title">{t(hasHistory ? 'log.usual' : 'log.start')}</h3>
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <ul class="row" class:picked={chosen !== null}>
    {#each usual as id (id)}
      <li class:chosen={chosen === id} class:aside={chosen !== null && chosen !== id} style:--side={side(id)}>
        <button type="button" data-concept={id} disabled={chosen !== null} onclick={(e) => void pick(id, e.currentTarget)}>
          {#if kid}<FaceDrop concept={id} size={50} />{:else}<DropDot concepts={[id]} size={44} />{/if}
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
  {/if}
</section>

<style>
  .home-drops {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-top: 0.9rem;
    max-width: 30rem;
  }
  .title {
    margin: 0;
    font-size: var(--fs-0);
    font-weight: 600;
    color: var(--text);
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  .row {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0.25rem;
  }
  li {
    transition:
      translate var(--dur-pour) var(--ease-spring),
      scale var(--dur-pour) var(--ease-spring),
      opacity var(--dur-fast) linear;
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
  button {
    width: 100%;
    min-height: 5.2rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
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
    font-size: 0.8rem;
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
