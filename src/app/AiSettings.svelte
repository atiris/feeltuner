<script lang="ts">
  import { onMount } from 'svelte';
  import { ai, deleteModel, disableAi, enableAi, initAi } from './ai-state.svelte';
  import { currentLang, t } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';

  let confirming = $state(false);

  onMount(() => void initAi());

  const megabytes = $derived(
    ai.size === null ? '' : `${t('ai.about')} ${new Intl.NumberFormat(currentLang()).format(Math.round(ai.size / 1e6))} MB`,
  );
  const percent = $derived(Math.round(ai.progress * 100));

  function change(next: boolean): void {
    if (!next) {
      confirming = false;
      void disableAi();
    } else if (ai.installed) void enableAi();
    else confirming = true;
  }

  function download(): void {
    confirming = false;
    void enableAi();
  }
</script>

<section class="ai" data-testid="ai-settings" aria-labelledby="ai-title">
  <div class="row">
    <h3 id="ai-title">{t('ai.title')}</h3>
    <LiquidToggle
      checked={ai.enabled || confirming || ai.status === 'downloading'}
      label={t('ai.title')}
      disabled={!ai.runtime || ai.status === 'downloading'}
      onchange={change}
    />
  </div>
  <p class="muted">{t('ai.body')}</p>

  {#if !ai.ready}
    <p class="muted">{t('ai.checking')}</p>
  {:else if !ai.runtime}
    <p data-testid="ai-unavailable">{t('ai.unavailable')}</p>
  {:else}
    <dl>
      <dt>{t('ai.runtime')}</dt>
      <dd data-testid="ai-runtime">{t(ai.runtime === 'browser' ? 'ai.runtime.browser' : 'ai.runtime.local')}</dd>
      <dt>{t('ai.size')}</dt>
      <dd>{ai.runtime === 'browser' ? t('ai.size.browser') : megabytes}</dd>
    </dl>

    {#if confirming}
      <div class="confirm" role="group" aria-label={t('ai.download')}>
        <p>{t('ai.confirm')}{megabytes ? ` (${megabytes})` : ''}</p>
        <div class="actions">
          <button type="button" class="btn" onclick={download}>{t('ai.download')}</button>
          <button type="button" class="btn soft" onclick={() => (confirming = false)}>{t('ai.cancel')}</button>
        </div>
      </div>
    {/if}

    {#if ai.status === 'downloading'}
      <div class="progress" role="progressbar" aria-label={t('ai.downloading')} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <span style:width="{percent}%"></span>
      </div>
      <p class="muted">{t('ai.downloading')} {percent} %</p>
    {:else if ai.status === 'error'}
      <p role="alert">{t('ai.error')}</p>
    {/if}

    {#if ai.runtime === 'local' && ai.installed}
      <button type="button" class="btn soft" onclick={() => void deleteModel()}>{t('ai.delete')}</button>
    {:else if ai.runtime === 'browser'}
      <p class="muted">{t('ai.browserManaged')}</p>
    {/if}
  {/if}
</section>

<style>
  .ai {
    margin-top: 1rem;
    padding: 1rem;
    border-radius: 1.4rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: rgb(255 255 255 / 0.05);
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-width: 36rem;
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
  dl {
    margin: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.2rem 0.8rem;
    font-size: var(--fs-0);
  }
  dt {
    color: var(--text-dim);
  }
  dd {
    margin: 0;
  }
  .confirm {
    padding: 0.8rem 1rem;
    border-radius: 1.2rem;
    background: color-mix(in oklab, var(--c-calm) 16%, transparent);
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .btn {
    align-self: flex-start;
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
  .progress {
    height: 0.6rem;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.08);
    overflow: hidden;
  }
  .progress span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, color-mix(in oklab, var(--c-calm) 60%, white 10%), var(--c-calm));
    transition: width var(--dur-base) var(--ease-out);
  }
</style>
