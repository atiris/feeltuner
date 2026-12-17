<script lang="ts">
  import { LOCALES, type Lang } from '../content/locales';
  import { browserLangs, currentLang, langSetting, t, type LangSetting } from './i18n.svelte';
  import { chooseLanguage } from './profile-state.svelte';
  import Sheet from './Sheet.svelte';

  interface Props {
    /** Without the settings row: the caller opens the sheet, above the welcome. */
    sheetOnly?: boolean;
    open?: boolean;
  }
  let { sheetOnly = false, open = $bindable(false) }: Props = $props();

  const FILTER_FROM = 8;
  const nameOf = (code: Lang): string => LOCALES.find((l) => l.code === code)!.name;

  let query = $state('');

  const summary = $derived(
    langSetting() === 'auto' ? `${t('settings.language.auto')} (${nameOf(currentLang())})` : nameOf(langSetting() as Lang),
  );

  /** The browser's languages first, then the rest by endonym. */
  const rows = $derived.by(() => {
    const preferred = browserLangs(navigator.languages);
    const rest = LOCALES.map((l) => l.code)
      .filter((c) => !preferred.includes(c))
      .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
    const needle = query.trim().toLowerCase();
    return [...preferred, ...rest].filter((c) => !needle || nameOf(c).toLowerCase().includes(needle) || c.includes(needle));
  });

  function pick(setting: LangSetting): void {
    open = false;
    query = '';
    void chooseLanguage(setting);
  }
</script>

{#if !sheetOnly}
<button type="button" class="row" data-testid="language-picker" onclick={() => (open = true)}>
  <span class="label">{t('settings.language')}</span>
  <span class="value">{summary}</span>
</button>
{/if}

{#if open}
  <Sheet raised={sheetOnly} label={t('settings.language')} onclose={() => (open = false)}>
    <h3>{t('settings.language')}</h3>
    {#if LOCALES.length > FILTER_FROM}
      <input type="search" bind:value={query} placeholder={t('settings.language.filter')} aria-label={t('settings.language.filter')} />
    {/if}
    <ul>
      {#if !query.trim()}
        <li>
          <button type="button" aria-pressed={langSetting() === 'auto'} onclick={() => pick('auto')}>
            {t('settings.language.auto.browser')}
          </button>
        </li>
      {/if}
      {#each rows as code (code)}
        <li>
          <button type="button" lang={code} aria-pressed={langSetting() === code} onclick={() => pick(code)}>
            {nameOf(code)}
          </button>
        </li>
      {/each}
    </ul>
  </Sheet>
{/if}

<style>
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
    cursor: pointer;
  }
  .label {
    font-weight: 600;
  }
  .value {
    color: var(--text-dim);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  li button {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 1rem;
    text-align: left;
    font: inherit;
    color: var(--text);
    border-radius: 0.9rem;
    border: 1px solid transparent;
    background: transparent;
    cursor: pointer;
  }
  li button[aria-pressed='true'] {
    color: var(--glass-ink);
    background: var(--glass-strong);
  }
  .row:focus-visible,
  li button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
