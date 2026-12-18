<script lang="ts">
  import { langSetting, t } from './i18n.svelte';
  import ChoicePanel from './ChoicePanel.svelte';
  import { languageOptions, languageSummary, pickLanguage } from './language-choice';
  import LiquidToggle from './LiquidToggle.svelte';
  import { featureOn } from './profile-state.svelte';
  import { session } from './session.svelte';
  import SoundSettings from './SoundSettings.svelte';
  import { chooseTier, gfx } from './stage.svelte';
  import { look, setContrast, setTheme } from './theme-state.svelte';

  const themes = ['light', 'auto', 'dark'] as const;
  const contrasts = ['standard', 'high'] as const;
  const reduced = $derived(gfx.setting === 'static');
  /** Only Auto lets the system raise the contrast above the switch. */
  const deviceHigh = $derived(look.contrastSetting === 'standard' && look.contrast === 'high');
</script>

<section class="block glass-card" data-testid="look-settings" aria-labelledby="look-title">
  <h3 id="look-title">{t('settings.look')}</h3>

  <ChoicePanel label={t('settings.language')} searchLabel={t('settings.language.filter')} options={languageOptions()} value={[langSetting()]} summary={languageSummary()} onconfirm={pickLanguage} testid="language-picker" />

  {#if session.profile.kind !== 'guest'}
    <div class="srow stack" data-testid="theme-row">
      <div>
        <p class="name" id="theme-name">{t('settings.theme')}</p>
        <p class="hint">{t('settings.theme.hint')}</p>
      </div>
      <div class="seg" role="group" aria-labelledby="theme-name">
        {#each themes as id (id)}
          <button type="button" aria-pressed={look.themeSetting === id} onclick={() => void setTheme(id)}>{t(`settings.theme.${id}`)}</button>
        {/each}
      </div>
    </div>

    <div class="srow stack" data-testid="contrast-row">
      <div>
        <p class="name" id="contrast-name">{t('settings.contrast')}</p>
        <p class="hint">{t('settings.contrast.hint')}{#if deviceHigh} {t('settings.contrast.device')}{/if}</p>
      </div>
      <div class="seg" role="group" aria-labelledby="contrast-name">
        {#each contrasts as id (id)}
          <button type="button" aria-pressed={look.contrastSetting === id} onclick={() => void setContrast(id)}>{t(`settings.contrast.${id}`)}</button>
        {/each}
      </div>
    </div>

    <div class="srow">
      <div>
        <p class="name">{t('settings.motion')}</p>
        <p class="hint">{t('settings.motion.hint')}</p>
      </div>
      <LiquidToggle checked={reduced} label={t('settings.motion')} onchange={(on) => void chooseTier(on ? 'static' : 'auto')} />
    </div>
  {/if}

  {#if session.profile.kind !== 'guest' && featureOn('sound')}<SoundSettings />{/if}
</section>

<style>
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    margin-top: 1.4rem;
  }
  .stack {
    flex-direction: column;
    align-items: stretch;
    gap: var(--s-2);
  }
</style>
