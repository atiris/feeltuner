<script lang="ts">
  import type { TierSetting } from '../gfx/tiers';
  import { dock } from './dock-state.svelte';
  import DropDot from './DropDot.svelte';
  import { langSetting, t, type LangSetting, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import { chooseKids, chooseLanguage, chooseSide } from './profile-state.svelte';
  import { session } from './session.svelte';
  import { chooseTier, gfx } from './stage.svelte';

  /** A child profile is always in kid mode, so only the others can switch it. */
  const modeChangeable = $derived(session.profile.kind !== 'child' && session.profile.kind !== 'guest');
  const reduced = $derived(gfx.setting === 'static');
  const LANGS: LangSetting[] = ['auto', 'en', 'sk'];
  const TIERS: TierSetting[] = ['auto', 'high', 'low'];
</script>

<section class="block glass-card" data-testid="look-settings" aria-labelledby="look-title">
  <h3 id="look-title"><DropDot concepts={['joy']} size={16} />{t('settings.look')}</h3>

  <div class="group" role="group" aria-label={t('settings.language')}>
    <h4>{t('settings.language')}</h4>
    <div class="choices">
      {#each LANGS as l (l)}
        <button type="button" class="choice" aria-pressed={langSetting() === l} onclick={() => void chooseLanguage(l)}>
          {t(`settings.language.${l}` as MessageKey)}
        </button>
      {/each}
    </div>
  </div>

  {#if session.profile.kind !== 'guest'}
    {#if modeChangeable}
      <div class="row">
        <div>
          <h4>{t('settings.mode')}</h4>
          <p class="muted">{t('settings.mode.hint')}</p>
        </div>
        <LiquidToggle checked={dock.kids} label={t('settings.mode')} onchange={(on) => void chooseKids(on)} />
      </div>
    {/if}

    <div class="group" role="group" aria-label={t('settings.hand')}>
      <h4>{t('settings.hand')}</h4>
      <div class="choices">
        {#each ['left', 'right'] as const as side (side)}
          <button type="button" class="choice" aria-pressed={dock.side === side} onclick={() => void chooseSide(side)}>
            {t(`firstrun.hand.${side}` as MessageKey)}
          </button>
        {/each}
      </div>
    </div>

    <div class="group" role="group" aria-label={t('settings.tier')}>
      <h4>{t('settings.tier')}</h4>
      <p class="muted">{t('settings.tier.hint')}</p>
      <div class="choices">
        {#each TIERS as tier (tier)}
          <button
            type="button"
            class="choice"
            disabled={reduced}
            aria-pressed={gfx.setting === tier}
            onclick={() => void chooseTier(tier)}
          >
            {t(`lab.tier.${tier}` as MessageKey)}
          </button>
        {/each}
      </div>
    </div>

    <div class="row">
      <div>
        <h4>{t('settings.motion')}</h4>
        <p class="muted">{t('settings.motion.hint')}</p>
      </div>
      <LiquidToggle checked={reduced} label={t('settings.motion')} onchange={(on) => void chooseTier(on ? 'static' : 'auto')} />
    </div>
  {/if}
</section>

<style>
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    margin-top: 1.4rem;
  }
  h3,
  h4 {
    margin: 0;
    font-weight: 600;
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-top: 0.8rem;
    font-size: var(--fs-1);
  }
  h4 {
    font-size: var(--fs-0);
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .choice {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
    cursor: pointer;
    transition:
      background var(--dur-base) var(--ease-out),
      border-color var(--dur-base) var(--ease-out);
  }
  .choice[aria-pressed='true'] {
    background: color-mix(in oklab, var(--c-calm) 38%, transparent);
    border-color: color-mix(in oklab, var(--c-calm) 70%, white 10%);
  }
  .choice:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .choice:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
