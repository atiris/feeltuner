<script lang="ts">
  import DropDot from './DropDot.svelte';
  import { helpHref } from './routes';
  import { t } from './i18n.svelte';
  import { canPrompt, installedNow, isIos, promptInstall } from './install.svelte';
</script>

{#if !installedNow()}
  <section class="block glass-card" data-testid="install" aria-labelledby="install-title">
    <h3 id="install-title"><DropDot concepts={['hope']} size={16} />{t('install.title')}</h3>
    <p>{t('install.why')}</p>
    {#if canPrompt()}
      <button type="button" class="btn" data-testid="install-run" onclick={() => void promptInstall()}>{t('install.run')}</button>
    {:else if isIos()}
      <p data-testid="install-steps">{t('install.ios')}</p>
    {:else}
      <p data-testid="install-steps">{t('install.other')}</p>
    {/if}
    <p><a href={helpHref('install')}>{t('install.more')}</a></p>
  </section>
{/if}

<style>
  .block {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    margin-top: 1.4rem;
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    padding-top: 0.8rem;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
</style>
