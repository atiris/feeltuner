<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { backOut } from 'svelte/easing';
  import { markedOf, shown, tap, up } from '../domain/drill';
  import { hasFiner, type Grown } from '../domain/growth';
  import type { Audience } from '../domain/model';
  import { featureOn } from './profile-state.svelte';
  import { session } from './session.svelte';
  import { REDUCED_MOTION } from '../gfx/tiers';
  import { conceptLabel } from './concept-label';
  import DropDot from './DropDot.svelte';
  import { dropSize } from './drop-grid';
  import FaceDrop from './FaceDrop.svelte';
  import { t } from './i18n.svelte';

  /**
   * The drill-down picker (`.specify/home-and-records.md`, Drill-down): a tap marks a
   * feeling and unfolds its children, a second tap on the marked feeling pours it. The
   * one picker for every place a feeling is picked; `home` is the drop grid of home,
   * `panel` the narrower sheet and column size.
   */
  interface Props {
    aud: Audience;
    size?: 'home' | 'panel';
    /** The second tap on the marked feeling; `from` is its drop, where the pour starts. */
    onpour: (id: string, from: Element) => void;
    /** The marked feeling's path from its basic feeling; empty shows the basic feelings. */
    path?: string[];
    /** The marked drop, for a pour that starts outside the picker (a tap on Misty). */
    markedEl?: Element | null;
    /** No taps: a poured feeling waits for its after-log. */
    locked?: boolean;
    /** Every level is a browser history entry: back goes up one level. */
    history?: boolean;
  }
  let { aud, size = 'home', onpour, path = $bindable([]), markedEl = $bindable(null), locked = false, history: withHistory = false }: Props = $props();

  let viewport = $state(innerWidth);
  /** Home's drops all have the one drop-grid size; in a panel the children are smaller. */
  const big = $derived(size === 'panel' ? 56 : dropSize(viewport));
  const small = $derived(size === 'panel' ? 48 : big);

  /** The simple vocabulary of the active profile: it grows (`growth.ts`). */
  const growing = $derived(aud === 'kid' && featureOn('simpleVocab'));
  /** Feelings whose finer words were asked for in this visit: shown this time only. */
  let revealed = $state<string[]>([]);
  $effect(() => {
    if (!path.length) revealed = [];
  });
  const grown = $derived.by((): Grown => {
    if (!growing) return [];
    const own = session.profile.grown ?? [];
    return own === 'all' ? 'all' : [...own, ...revealed];
  });

  const drill = $derived({ path });
  const marked = $derived(markedOf(drill));
  const drops = $derived(shown(drill, aud, grown));
  const finer = $derived(growing && marked !== null && hasFiner(marked, aud, grown));

  /** Finer words below a feeling, shown this time; a finer feeling recorded from them counts (`countFinerPicks`). */
  function showFiner(id: string): void {
    revealed = [...revealed, id];
    markedButton?.focus({ preventScroll: true });
  }
  const kid = $derived(aud === 'kid');

  let markedButton = $state<HTMLButtonElement | null>(null);
  $effect(() => {
    markedEl = markedButton;
  });

  /** A quick double tap on a feeling pours it, though its first tap moved it away from under the pointer. */
  const QUICK_MS = 400;
  const QUICK_PX = 24;
  let lastMark = { at: -Infinity, x: 0, y: 0 };

  async function press(id: string, e: MouseEvent & { currentTarget: Element }): Promise<void> {
    if (locked) return;
    const out = tap(drill, id, aud, grown);
    if (out.pour !== null) {
      onpour(out.pour, e.currentTarget);
      return;
    }
    if (out.state.path.length > path.length && e.detail > 0) lastMark = { at: performance.now(), x: e.clientX, y: e.clientY };
    await go([...out.state.path]);
  }

  /** The second click of a double tap, on the spot of the first, pours the feeling the first one marked. */
  function quick(e: MouseEvent): void {
    const near = Math.hypot(e.clientX - lastMark.x, e.clientY - lastMark.y) <= QUICK_PX;
    if (locked || marked === null || !markedButton || e.detail === 0 || !near || performance.now() - lastMark.at >= QUICK_MS) return;
    lastMark.at = -Infinity;
    e.stopPropagation();
    e.preventDefault();
    onpour(marked, markedButton);
  }

  /** Moves to a path and keeps the focus on the marked drop, so Escape and Enter keep working. */
  async function go(next: string[]): Promise<void> {
    path = next;
    await tick();
    markedButton?.focus({ preventScroll: true });
  }

  function keys(e: KeyboardEvent): void {
    if (e.key !== 'Escape' || !path.length || locked) return;
    e.preventDefault();
    e.stopPropagation();
    void go([...up(drill).path]);
  }

  // Browser history: one entry per level, tagged by this picker so an older visit's entries mean the basic feelings.
  const owner = crypto.randomUUID();
  let pushed = 0;

  $effect(() => {
    const depth = path.length;
    if (!withHistory) return;
    untrack(() => {
      if (depth > pushed) {
        for (; pushed < depth; pushed++) window.history.pushState({ drill: pushed + 1, owner }, '');
      } else if (depth < pushed) {
        const back = pushed - depth;
        pushed = depth;
        window.history.go(-back);
      }
    });
  });

  onMount(() => {
    if (!withHistory) return;
    const pop = (e: PopStateEvent): void => {
      const s = e.state as { drill?: number; owner?: string } | null;
      const depth = s?.owner === owner ? (s.drill ?? 0) : 0;
      pushed = depth;
      if (depth < path.length) path = path.slice(0, depth);
    };
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  });

  /** Children bud out of the marked drop above them; opacity only with reduced motion. */
  function bud(_: Element, { i }: { i: number }) {
    if (matchMedia(REDUCED_MOTION).matches) return { duration: 160, css: (k: number) => `opacity: ${k}` };
    return {
      delay: i * 22,
      duration: 340,
      easing: backOut,
      css: (k: number, u: number) => `opacity: ${Math.min(1, k * 1.6)}; transform: translateY(${-u * 28}px) scale(${0.35 + 0.65 * k})`,
    };
  }
</script>

<svelte:window bind:innerWidth={viewport} />

{#snippet drop(id: string, px: number)}
  {#if kid}<FaceDrop concept={id} size={px} rim />{:else}<DropDot concepts={[id]} size={px} rim />{/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
<div class="drill {size}" class:locked onkeydown={keys} onclickcapture={quick}>
  {#if marked !== null}
    <nav class="crumbs" aria-label={t('drill.path')}>
      <button type="button" class="chip crumb" data-crumb="" disabled={locked} onclick={() => void go([])}>{t('drill.all')}</button>
      {#each path.slice(0, -1) as id, i (id)}
        <button type="button" class="chip crumb" data-crumb={id} disabled={locked} onclick={() => void go(path.slice(0, i + 1))}>{conceptLabel(id, kid)}</button>
      {/each}
    </nav>
    <div class="head">
      <button
        bind:this={markedButton}
        type="button"
        class="pick marked"
        data-concept={marked}
        data-marked=""
        disabled={locked}
        aria-label="{conceptLabel(marked, kid)}, {t('drill.again')}"
        onclick={(e) => void press(marked, e)}
      >
        {@render drop(marked, big)}
        <span class="name">{conceptLabel(marked, kid)}</span>
      </button>
      {#if !locked}<p class="hint">{t('drill.hint')}</p>{/if}
      {#if finer && !locked}
        <button type="button" class="chip finer" data-testid="drill-finer" onclick={() => showFiner(marked)}>{t('drill.finer')}</button>
      {/if}
    </div>
  {/if}
  {#if drops.length}
    <ul class={size === 'home' ? 'drop-grid' : 'row'} class:basic={marked === null}>
      {#each drops as id, i (id)}
        <li in:bud={{ i }}>
          <button type="button" class="pick" data-concept={id} disabled={locked} onclick={(e) => void press(id, e)}>
            {@render drop(id, marked === null ? big : small)}
            <span class="name">{conceptLabel(id, kid)}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .drill {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
  }
  .crumbs {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  /* A crumb is a chip, its hit area 48 px high. */
  .crumb {
    --cap: 48px;
    min-height: 48px;
  }
  .head {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  /* Finer words: a quiet chip under the hint, its hit area 48 px high. */
  .finer {
    --cap: 48px;
    min-height: 48px;
    margin-top: 0.4rem;
    color: var(--text-dim);
  }
  .hint {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
    text-align: center;
  }
  /* A panel's narrow column: four in a row, centred; neighbouring hit areas at least 8 px apart. Home uses the drop grid. */
  .row {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    row-gap: 0.6rem;
    column-gap: 8px;
    width: 100%;
  }
  .row li {
    flex: 0 0 calc((100% - 3 * 8px) / 4);
    min-width: 0;
  }
  /* The basic feelings: room between the rows. */
  .home .basic {
    row-gap: clamp(1rem, 3vh, 2.2rem);
  }
  .pick {
    width: 100%;
    min-width: 48px;
    min-height: 48px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 0.35rem;
    padding: 0.3rem 0;
    font: inherit;
    color: var(--text);
    background: none;
    border: 0;
    border-radius: 1rem;
    cursor: pointer;
  }
  .pick.marked {
    width: auto;
    min-width: 7rem;
  }
  .pick:disabled {
    cursor: default;
  }
  /* Picked is a white ring, never a size change. */
  .marked :global(:is(.dot, .face)) {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .name {
    font-size: 13px;
    line-height: 1.2;
    text-align: center;
    letter-spacing: -0.015em;
    hyphens: auto;
    overflow-wrap: break-word;
  }
  .home :is(.basic, .head) .name {
    font-size: 14px;
  }
  .locked :is(.row, .drop-grid) {
    opacity: 0.55;
  }
</style>
