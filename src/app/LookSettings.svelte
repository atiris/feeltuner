<script lang="ts">
  import DropDot from './DropDot.svelte';
  import { langSetting, t } from './i18n.svelte';
  import ChoicePanel from './ChoicePanel.svelte';
  import { languageOptions, languageSummary, pickLanguage } from './language-choice';
  import LiquidToggle from './LiquidToggle.svelte';
  import { featureOn } from './profile-state.svelte';
  import { session } from './session.svelte';
  import SoundSettings from './SoundSettings.svelte';
  import { chooseTier, gfx } from './stage.svelte';

  const reduced = $derived(gfx.setting === 'static');
</script>

<section class="block glass-card" data-testid="look-settings" aria-labelledby="look-title">
  <h3 id="look-title"><DropDot concepts={['joy']} size={16} />{t('settings.look')}</h3>

  <ChoicePanel label={t('settings.language')} searchLabel={t('settings.language.filter')} options={languageOptions()} value={[langSetting()]} summary={languageSummary()} onconfirm={pickLanguage} testid="language-picker" />

  {#if session.profile.kind !== 'guest'}
    <div class="row">
      <div>
        <h4>{t('settings.motion')}</h4>
        <p class="muted">{t('settings.motion.hint')}</p>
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
  h4 {
    margin: 0;
    font-size: var(--fs-0);
    font-weight: 600;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
</style>
