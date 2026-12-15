<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import { loadSound, playTone, setSound, type SoundConfig } from './sound';

  let config = $state<SoundConfig | null>(null);

  onMount(() => void loadSound().then((c) => (config = c)));

  function toggle(enabled: boolean): void {
    if (!config) return;
    config.enabled = enabled;
    void setSound({ enabled });
    if (enabled) playTone('calm', 3);
  }

  function volume(v: number): void {
    if (!config) return;
    config.volume = v;
    void setSound({ volume: v });
  }
</script>

<section class="sound" data-testid="sound-settings" aria-labelledby="sound-title">
  <div class="row">
    <h3 id="sound-title">{t('sound.title')}</h3>
    <LiquidToggle checked={config?.enabled ?? false} label={t('sound.title')} disabled={!config} onchange={toggle} />
  </div>
  <p class="muted">{t('sound.body')}</p>
  {#if config?.enabled}
    <label class="volume">
      <span>{t('sound.volume')}</span>
      <input
        type="range"
        min="0.1"
        max="1"
        step="0.05"
        value={config.volume}
        onchange={() => playTone('calm', 3)}
        oninput={(e) => volume(Number(e.currentTarget.value))}
      />
    </label>
  {/if}
</section>

<style>
  .sound {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-top: 1.4rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-1);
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
  .volume {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .volume input {
    width: 100%;
    accent-color: var(--c-calm);
  }
</style>
