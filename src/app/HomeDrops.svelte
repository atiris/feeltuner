<script lang="ts">
  import { INTENSITY_DEFAULT } from '../domain/entry';
  import { untrack } from 'svelte';
  import AfterLog from './AfterLog.svelte';
  import { homeDrill } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import FeelingDrill from './FeelingDrill.svelte';
  import { openRoute } from './router.svelte';
  import { t } from './i18n.svelte';
  import { logFeeling, type Logged } from './quick-log';

  /**
   * The feelings right on home as the drill-down: a tap unfolds a feeling's finer ones, a
   * second tap (or a tap on Misty) pours the marked one into Misty and saves it, then the
   * optional body and area steps open below. Undo or done brings the basic feelings back.
   */
  interface Props {
    /** The journal changed: an entry was logged or undone. */
    onchange: () => void;
  }
  let { onchange }: Props = $props();

  const kid = dock.kids;
  let path = $state<string[]>([]);
  let markedEl = $state<Element | null>(null);
  let pouring = $state(false);
  let after = $state<Logged | null>(null);
  let error = $state(false);

  function reset(): void {
    after = null;
    path = [];
  }

  async function pour(id: string, from: Element): Promise<void> {
    if (pouring || after) return;
    pouring = true;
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
      error = true;
    } finally {
      pouring = false;
    }
  }

  // A feeling found by the finder arrives as a path and is marked in place.
  $effect(() => {
    const found = homeDrill.path;
    if (!found) return;
    homeDrill.path = null;
    if (!untrack(() => after)) path = found;
  });

  // While a feeling is marked and not yet poured, a tap on Misty pours it.
  $effect(() => {
    const id = path.at(-1);
    const from = markedEl;
    dock.pour = id && from && !after ? () => void pour(id, from) : null;
    return () => {
      dock.pour = null;
    };
  });
</script>

<section class="home-drops" aria-label={t('log.basic')} data-testid="home-drops">
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <FeelingDrill aud={kid ? 'kid' : 'adult'} bind:path bind:markedEl locked={after !== null || pouring} history onpour={(id, from) => void pour(id, from)} />
  {#if after}
    <div class="after">
      {#key after.entry.id}
        <AfterLog entry={after.entry} {kid} undo={after.undo} ondone={reset} />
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
