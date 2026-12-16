<script lang="ts">
  import { t } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { closeFirstRun } from './first-run.svelte';
  import { gfx } from './stage.svelte';
  import { addProfile, chooseKids, renameProfile, switchProfile } from './profile-state.svelte';
  import { ai, enableAi, initAi } from './ai-state.svelte';
  import { currentLang } from './i18n.svelte';
  import { session } from './session.svelte';
  import { MODEL_NAME } from '../ai/local-model';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import MistyIntro from './MistyIntro.svelte';
  import Pond, { CLEAR_DROPS } from './Pond.svelte';
  import { onMount } from 'svelte';

  /** Misty arrives and is dragged home first; the rest he asks from his corner. The AI question only when the device can run one. */
  const STEPS = ['home', 'who', 'drop', 'ai'] as const;
  let step = $state(0);
  onMount(() => void initAi());
  const askAi = $derived(ai.ready && ai.runtime !== null && !ai.enabled);
  const last = $derived(STEPS[step] === 'ai' || (STEPS[step] === 'drop' && !askAi));
  /** What the person wants to be called; a child's nickname makes a child profile, an adult's renames the owner. */
  let name = $state('');
  const megabytes = $derived(new Intl.NumberFormat(currentLang()).format(Math.round((ai.size ?? 0) / 1e6)));
  const aiBody = $derived(
    ai.runtime === 'browser'
      ? t('firstrun.ai.browser')
      : t('firstrun.ai.local').replace('{name}', MODEL_NAME).replace('{mb}', megabytes),
  );

  async function finish(download = false): Promise<void> {
    const called = name.trim();
    if (called) {
      try {
        if (dock.kids) {
          const side = dock.side;
          await chooseKids(false);
          const child = await addProfile(called, 'child', 120, { handedness: side });
          await switchProfile(child.id);
        } else {
          await renameProfile(session.profile.id, called);
        }
      } catch {
        // Not stored: the owner stays as is.
      }
    }
    // The download goes on in the background; Misty tells when it is done.
    if (download) void enableAi(true);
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
    <button class="skip" data-testid="firstrun-skip" onclick={closeFirstRun}>{t('firstrun.skip')}</button>

    <MistyIntro asking={STEPS[step] === 'home'} onhome={() => (step = 1)} />

    {#if STEPS[step] !== 'home'}
      <!-- The app shell is hidden while the welcome shows, so its pond floats on the bare canvas. -->
      <div class="pond"><Pond pools={CLEAR_DROPS} testid="firstrun-pond" /></div>

      <div class="body">
        <div class="card">
          {#if STEPS[step] === 'who'}
            <h2>{t('firstrun.who.title')}</h2>
            <div class="choices">
              {#each [false, true] as kid (kid)}
                <button class="choice" aria-pressed={dock.kids === kid} onclick={() => chooseKids(kid)}>
                  {#if kid}<FaceDrop concept="joy" size={84} />{:else}<DropDot concepts={['calm']} size={84} />{/if}
                  <strong>{t(kid ? 'firstrun.mode.kid' : 'firstrun.mode.adult')}</strong>
                  <span>{t(kid ? 'firstrun.mode.kid.hint' : 'firstrun.mode.adult.hint')}</span>
                </button>
              {/each}
            </div>
            <label class="kidname">
              {t(dock.kids ? 'firstrun.kid.name' : 'firstrun.who.name')}
              <input type="text" bind:value={name} maxlength="30" autocomplete="off" data-testid="firstrun-name" />
            </label>
            {#if dock.kids}<p class="hint">{t('firstrun.kid.hint')}</p>{/if}
          {:else if STEPS[step] === 'ai'}
            <h2>{t('firstrun.ai.title')}</h2>
            <p class="hint" data-testid="firstrun-ai-body">{aiBody}</p>
            <p class="hint">{t('firstrun.ai.later')}</p>
            <div class="actions">
              <button class="btn" data-testid="firstrun-ai-yes" onclick={() => void finish(true)}>
                {t(ai.runtime === 'browser' ? 'firstrun.ai.on' : 'firstrun.ai.download')}
              </button>
              <button class="btn soft" data-testid="firstrun-ai-no" onclick={() => void finish()}>{t('ai.cancel')}</button>
            </div>
          {:else}
            <h2>{t('firstrun.drop.title')}</h2>
            <p class="hint">{t(dock.kids ? 'firstrun.drop.hint.kid' : 'firstrun.drop.hint')}</p>
            <p class="hint">{t(dock.kids ? 'firstrun.city.kid' : 'firstrun.city')}</p>
            <button
              class="bigdrop"
              class:kid={dock.kids}
              aria-label={t('firstrun.drop.title')}
              data-testid="firstrun-drop"
              onclick={next}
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

      <!-- The buttons keep clear of Misty in his corner. -->
      <nav style:--misty="{gfx.params.radius * 2 + 16}px" data-side={dock.side}>
        <button class="btn soft" onclick={back}>{t('firstrun.back')}</button>
        <span class="spacer"></span>
        {#if STEPS[step] !== 'ai'}
          <button class="btn" onclick={next}>{last ? t('firstrun.done') : t('firstrun.next')}</button>
        {/if}
      </nav>
    {/if}
  </div>
</div>

<style>
  .firstrun {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + 3.5rem) calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + var(--space))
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
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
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
  /* Small and out of the way, for the whole welcome. */
  .skip {
    position: absolute;
    top: calc(var(--safe-top) + 0.5rem);
    right: calc(var(--safe-right) + 0.5rem);
    z-index: 3;
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text-dim);
    border: 0;
    background: none;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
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
  nav[data-side='left'] {
    padding-left: var(--misty);
  }
  nav[data-side='right'] {
    padding-right: var(--misty);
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
