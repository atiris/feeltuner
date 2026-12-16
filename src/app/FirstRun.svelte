<script lang="ts">
  import { t, type MessageKey } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { closeFirstRun } from './first-run.svelte';
  import { addProfile, chooseKids, chooseSide, switchProfile } from './profile-state.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import Pond, { CLEAR_DROPS } from './Pond.svelte';

  const STEPS = ['hand', 'mode', 'drop'] as const;
  let step = $state(0);
  const last = $derived(step === STEPS.length - 1);
  /** The child's nickname; with one, finishing creates a child profile and leaves the owner an adult. */
  let kidName = $state('');
  /** At a desk the drop sits on a side of the window; no hand is involved. */
  const desk = matchMedia('(hover: hover) and (pointer: fine)').matches;

  async function finish(): Promise<void> {
    const name = kidName.trim();
    if (dock.kids && name) {
      try {
        const side = dock.side;
        await chooseKids(false);
        const child = await addProfile(name, 'child', 120, { handedness: side });
        await switchProfile(child.id);
      } catch {
        // Not stored: the owner stays in kid mode.
      }
    }
    closeFirstRun();
  }

  function next(): void {
    if (last) void finish();
    else step += 1;
  }
  function back(): void {
    if (step > 0) step -= 1;
  }

  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && closeFirstRun()} />

<div use:portal>
  <div class="firstrun" role="dialog" aria-modal="true" aria-label={t('firstrun.label')} data-step={STEPS[step]}>
    <!-- The app shell is hidden while the welcome shows, so its pond floats on the bare canvas. -->
    <div class="pond"><Pond pools={CLEAR_DROPS} testid="firstrun-pond" /></div>

    <div class="body">
      <div class="card">
        {#if STEPS[step] === 'hand'}
          <h2>{t(desk ? 'firstrun.hand.title.desk' : 'firstrun.hand.title')}</h2>
          <p class="hint">{t(desk ? 'firstrun.hand.hint.desk' : 'firstrun.hand.hint')}</p>
          <p class="side" data-testid="side">{t(`firstrun.hand.${dock.side}` as MessageKey)}</p>
        {:else if STEPS[step] === 'mode'}
          <h2>{t('firstrun.mode.title')}</h2>
          <div class="choices">
            {#each [false, true] as kid (kid)}
              <button class="choice" aria-pressed={dock.kids === kid} onclick={() => chooseKids(kid)}>
                {#if kid}<FaceDrop concept="joy" size={84} />{:else}<DropDot concepts={['calm']} size={84} />{/if}
                <strong>{t(kid ? 'firstrun.mode.kid' : 'firstrun.mode.adult')}</strong>
                <span>{t(kid ? 'firstrun.mode.kid.hint' : 'firstrun.mode.adult.hint')}</span>
              </button>
            {/each}
          </div>
          {#if dock.kids}
            <label class="kidname">
              {t('firstrun.kid.name')}
              <input type="text" bind:value={kidName} maxlength="30" autocomplete="off" data-testid="firstrun-kid-name" />
            </label>
            <p class="hint">{t('firstrun.kid.hint')}</p>
          {/if}
        {:else}
          <h2>{t('firstrun.drop.title')}</h2>
          <p class="hint">{t(dock.kids ? 'firstrun.drop.hint.kid' : 'firstrun.drop.hint')}</p>
          <p class="hint">{t(dock.kids ? 'firstrun.city.kid' : 'firstrun.city')}</p>
          <button
            class="bigdrop"
            class:kid={dock.kids}
            aria-label={t('firstrun.drop.title')}
            data-testid="firstrun-drop"
            onclick={() => void finish()}
          >
            {#if dock.kids}
              <span class="ring" aria-hidden="true"></span>
              <FaceDrop concept="joy" size={128} />
            {:else}
              <DropDot concepts={['calm']} size={128} />
            {/if}
          </button>
        {/if}
      </div>
    </div>

    {#if STEPS[step] === 'hand'}
      <button class="corner left" aria-label={t('firstrun.hand.left')} aria-pressed={dock.side === 'left'} onclick={() => chooseSide('left')}>
        <DropDot concepts={['calm']} size={72} />
      </button>
      <button class="corner right" aria-label={t('firstrun.hand.right')} aria-pressed={dock.side === 'right'} onclick={() => chooseSide('right')}>
        <DropDot concepts={['calm']} size={72} />
      </button>
    {/if}

    <nav>
      <button class="btn soft" data-testid="firstrun-skip" onclick={closeFirstRun}>{t('firstrun.skip')}</button>
      <span class="spacer"></span>
      {#if step > 0}<button class="btn soft" onclick={back}>{t('firstrun.back')}</button>{/if}
      <button class="btn" onclick={next}>{last ? t('firstrun.done') : t('firstrun.next')}</button>
    </nav>
  </div>
</div>

<style>
  .firstrun {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + 1.5rem) calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + var(--space))
      calc(var(--safe-left) + var(--space));
  }
  /* The lower half is open water: the clear drops can be dragged and tapped there. */
  .pond {
    position: absolute;
    inset: 48% 0 calc(var(--safe-bottom) + 4.5rem);
    display: flex;
    flex-direction: column;
  }
  .body {
    position: relative;
    flex: 1;
    max-width: 32rem;
    width: 100%;
    margin: 0 auto;
    padding-bottom: 1rem;
    /* Only the card takes touches; the water around it stays the pond's. */
    pointer-events: none;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    padding: 1.2rem 1.1rem;
    border-radius: 1.6rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: color-mix(in oklab, var(--ink-1) 62%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 18px 40px -18px rgb(0 0 0 / 0.6);
    backdrop-filter: blur(14px);
    pointer-events: auto;
  }
  h2 {
    margin: 0;
    font-size: var(--fs-3);
  }
  .kidname {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: 0.8rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .kidname input {
    font: inherit;
    color: var(--text);
    padding: 0.7rem 0.9rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .choice {
    font: inherit;
    color: var(--text);
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    align-items: center;
    text-align: center;
    text-wrap: balance;
    padding: 0.9rem 0.6rem;
    border-radius: 1.3rem;
    border: 2px solid transparent;
    background: rgb(255 255 255 / 0.04);
    cursor: pointer;
  }
  .choice :global(.face),
  .choice :global(.dot) {
    margin-bottom: 0.4rem;
  }
  .choice span {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .choice[aria-pressed='true'] {
    border-color: var(--c-calm);
    background: color-mix(in oklab, var(--c-calm) 18%, transparent);
  }
  .side {
    margin: 0.5rem 0 0;
    font-size: var(--fs-2);
    font-weight: 600;
  }
  .corner {
    position: absolute;
    bottom: calc(var(--safe-bottom) + 5.5rem);
    width: 5.5rem;
    height: 5.5rem;
    display: grid;
    place-items: center;
    padding: 0;
    border-radius: 50%;
    border: 2px solid transparent;
    background: none;
    cursor: pointer;
  }
  .corner.left {
    left: calc(var(--safe-left) + 0.5rem);
  }
  .corner.right {
    right: calc(var(--safe-right) + 0.5rem);
  }
  .corner[aria-pressed='true'] {
    border-color: var(--c-calm);
  }
  .bigdrop {
    position: relative;
    align-self: center;
    display: grid;
    place-items: center;
    margin: 1.5rem 0 0.5rem;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .ring {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2px solid var(--c-approach);
    opacity: 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    .bigdrop {
      animation: pulse 2.4s ease-in-out infinite;
    }
    @keyframes pulse {
      50% {
        transform: scale(1.08);
      }
    }
    /* The kid's face drop bobs instead, and a ring ripples out of it. */
    .bigdrop.kid {
      animation: bob 2.6s ease-in-out infinite;
    }
    @keyframes bob {
      50% {
        transform: translateY(-10px);
      }
    }
    .ring {
      animation: ripple 2.6s ease-out infinite;
    }
    @keyframes ripple {
      from {
        transform: scale(0.9);
        opacity: 0.7;
      }
      to {
        transform: scale(1.7);
        opacity: 0;
      }
    }
  }
  nav {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    max-width: 32rem;
    width: 100%;
    margin: 0 auto;
  }
  .spacer {
    flex: 1;
  }
  .btn {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
  .btn.soft {
    background: transparent;
    font-weight: 500;
  }
</style>
