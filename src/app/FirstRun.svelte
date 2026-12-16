<script lang="ts">
  import { t, type MessageKey } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { closeFirstRun } from './first-run.svelte';
  import { chooseKids, chooseSide } from './profile-state.svelte';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';

  const STEPS = ['hand', 'mode', 'drop'] as const;
  let step = $state(0);
  const last = $derived(step === STEPS.length - 1);

  function next(): void {
    if (last) closeFirstRun();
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
    <div class="body">
      {#if STEPS[step] === 'hand'}
        <h2>{t('firstrun.hand.title')}</h2>
        <p class="hint">{t('firstrun.hand.hint')}</p>
        <p class="side" data-testid="side">{t(`firstrun.hand.${dock.side}` as MessageKey)}</p>
      {:else if STEPS[step] === 'mode'}
        <h2>{t('firstrun.mode.title')}</h2>
        <div class="choices">
          {#each [false, true] as kid (kid)}
            <button class="choice" aria-pressed={dock.kids === kid} onclick={() => chooseKids(kid)}>
              <strong>{t(kid ? 'firstrun.mode.kid' : 'firstrun.mode.adult')}</strong>
              <span>{t(kid ? 'firstrun.mode.kid.hint' : 'firstrun.mode.adult.hint')}</span>
            </button>
          {/each}
        </div>
      {:else}
        <h2>{t('firstrun.drop.title')}</h2>
        <p class="hint">{t(dock.kids ? 'firstrun.drop.hint.kid' : 'firstrun.drop.hint')}</p>
        <button class="bigdrop" aria-label={t('firstrun.drop.title')} data-testid="firstrun-drop" onclick={closeFirstRun}>
          {#if dock.kids}<FaceDrop concept="joy" size={128} />{:else}<DropDot concepts={['calm']} size={128} />{/if}
        </button>
      {/if}
    </div>

    {#if STEPS[step] === 'hand'}
      <button class="corner left" aria-label={t('firstrun.hand.left')} aria-pressed={dock.side === 'left'} onclick={() => chooseSide('left')}>
        <DropDot concepts={['calm']} size={60} />
      </button>
      <button class="corner right" aria-label={t('firstrun.hand.right')} aria-pressed={dock.side === 'right'} onclick={() => chooseSide('right')}>
        <DropDot concepts={['calm']} size={60} />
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
    background: color-mix(in oklab, var(--ink-0) 94%, transparent);
    backdrop-filter: blur(18px);
  }
  .body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    max-width: 32rem;
    width: 100%;
    margin: 0 auto;
    padding-bottom: 1rem;
  }
  h2 {
    margin: 0;
    font-size: var(--fs-3);
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .choice {
    font: inherit;
    color: var(--text);
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    align-items: flex-start;
    text-align: left;
    text-wrap: balance;
    min-height: 3rem;
    padding: 0.7rem 1rem;
    border-radius: 1.1rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
    cursor: pointer;
  }
  .choice span {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .choice[aria-pressed='true'] {
    border-color: var(--c-calm);
    background: color-mix(in oklab, var(--c-calm) 22%, transparent);
  }
  .side {
    margin: 0.5rem 0;
    font-size: var(--fs-2);
    font-weight: 600;
  }
  .corner {
    position: absolute;
    bottom: calc(var(--safe-bottom) + 5.5rem);
    width: 4.75rem;
    height: 4.75rem;
    display: grid;
    place-items: center;
    padding: 0;
    border-radius: 50%;
    border: 2px solid transparent;
    background: none;
    cursor: pointer;
  }
  .corner.left {
    left: calc(var(--safe-left) + 0.75rem);
  }
  .corner.right {
    right: calc(var(--safe-right) + 0.75rem);
  }
  .corner[aria-pressed='true'] {
    border-color: var(--c-calm);
  }
  .bigdrop {
    align-self: center;
    margin-top: 1.5rem;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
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
  }
  nav {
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
