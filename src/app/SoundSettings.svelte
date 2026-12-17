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

<section data-testid="sound-settings" aria-labelledby="sound-title">
  <div class="srow">
    <div>
      <p class="name" id="sound-title">{t('sound.title')}</p>
      <p class="hint">{t('sound.body')}</p>
    </div>
    <LiquidToggle checked={config?.enabled ?? false} label={t('sound.title')} disabled={!config} onchange={toggle} />
  </div>
  {#if config?.enabled}
    <label class="srow">
      <span class="name">{t('sound.volume')}</span>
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
  input {
    width: 45%;
    accent-color: var(--text);
  }
</style>
