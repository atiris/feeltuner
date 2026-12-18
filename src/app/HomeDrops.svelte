<script lang="ts">
  import { INTENSITY_DEFAULT } from '../domain/entry';
  import { basicIds } from '../domain/model';
  import AfterLog from './AfterLog.svelte';
  import { dock } from './dock-state.svelte';
  import { openRoute } from './router.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import { t } from './i18n.svelte';
  import { conceptLabel } from './concept-label';
  import { logFeeling, type Logged } from './quick-log';

  /**
   * The eight basic feelings as living drops right on home: a tap logs one (the quick
   * log's path), the others step aside and the optional body and area steps open below.
   * Undo or done brings the cluster back. Each basic feeling moves in its own very gentle way.
   */
  interface Props {
    /** The journal changed: an entry was logged or undone. */
    onchange: () => void;
  }
  let { onchange }: Props = $props();

  const kid = dock.kids;
  /** The eight basic feelings in a 4 + 4 cluster; a child sees surprise in place of "in between". */
  const BASIC = basicIds(kid ? 'kid' : 'adult');
  let viewport = $state(innerWidth);
  /** Drop diameter, px: four in a row still fit with their labels on the narrowest phones. */
  const size = $derived(viewport < 380 ? 68 : 76);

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
        noToast: true,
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

<svelte:window bind:innerWidth={viewport} />

<section class="home-drops" aria-label={t('log.basic')} data-testid="home-drops">
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <ul class="row" class:picked={chosen !== null}>
    {#each BASIC as id (id)}
      <li class:chosen={chosen === id} class:aside={chosen !== null && chosen !== id}>
        <button type="button" data-concept={id} disabled={chosen !== null} onclick={(e) => void pick(id, e.currentTarget)}>
          {#if kid}<FaceDrop concept={id} {size} rim />{:else}<DropDot concepts={[id]} {size} rim />{/if}
          <span class="name">{conceptLabel(id)}</span>
        </button>
      </li>
    {/each}
  </ul>
  {#if after}
    <div class="after">
      {#key after.entry.id}
        <AfterLog entry={after.entry} hue={after.hue} {kid} undo={after.undo} ondone={reset} />
      {/key}
    </div>
  {/if}
  {#if !after}
    <button type="button" class="btn body-pill" data-testid="home-body" onclick={() => openRoute('body')}>{t('home.body')}</button>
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
    max-width: 34rem;
  }

  /* Above Misty's row and out of the drop stack, so the stack centres in the room left without it. */
  .body-pill {
    position: fixed;
    z-index: 4;
    left: 50%;
    translate: -50% 0;
    bottom: calc(var(--dock-top) + 16px + var(--safe-bottom));
  }

  .error {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  /* Four drops on top, four below. */
  .row {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    row-gap: clamp(1rem, 3vh, 2.2rem);
    column-gap: clamp(0px, 12vw - 36px, 1rem);
    width: 100%;
  }
  li {
    min-width: 0;
    transition: opacity var(--dur-fast) linear;
  }
  /* Nothing resizes on a pick: the rest fade, the chosen drop gets a white ring. */
  .aside {
    opacity: 0.55;
  }
  .chosen :global(.dot) {
    outline: 2px solid var(--text);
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
    font-size: 14px;
    line-height: 1.2;
    text-align: center;
    letter-spacing: -0.015em;
    hyphens: auto;
  }
  .after {
    /* The sheet recipe, docked above Misty's row; the body figure flexes, the action stays visible. */
    position: fixed;
    z-index: 5;
    left: max(var(--safe-left), 0.6rem);
    right: max(var(--safe-right), 0.6rem);
    bottom: calc(var(--dock-top) + 8px + var(--safe-bottom));
    max-height: calc(100dvh - var(--header-h) - var(--safe-top) - var(--dock-top) - 8px - var(--safe-bottom));
    overflow-y: auto;
    padding: 0.8rem;
    border: 1px solid var(--sheet-line);
    border-radius: var(--r-sheet);
    background: var(--sheet-fill);
    backdrop-filter: blur(18px);
    box-shadow: 0 6px 22px rgb(var(--shade) / 0.35);
  }
  @media (min-width: 900px) {
    .after {
      box-sizing: border-box;
      width: 36rem;
      margin-inline: auto;
    }
  }
</style>
