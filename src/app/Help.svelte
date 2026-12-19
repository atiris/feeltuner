<script lang="ts">
  import { HELP_TOPICS, isHelpTopic, searchHelp, titleOf, type HelpTopic } from '../domain/help';
  import { helpHref } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentTopic } from './router.svelte';
  import { dropSize } from './drop-grid';
  import Markdown from './Markdown.svelte';
  import OptionDrop from './OptionDrop.svelte';
  import SearchPill from './SearchPill.svelte';

  const pageOf = (topic: HelpTopic): string => t(`help.${topic}` as MessageKey);

  /** One stroke icon per topic, in a 24 px box. */
  const ICONS: Record<HelpTopic, string> = {
    how: 'M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 19.5h5',
    system: 'M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11',
    mixed: 'M9 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
    city: 'M4 20V10h5v10M9 20V5h6v15M15 20v-8h5v8M3 20h18',
    what_now: 'M5 12h12M13 7l5 5-5 5',
    body: 'M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 10h12M12 8v6M9 20l3-6 3 6',
    questions: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01',
    kids: 'M12 5l1.8 3.7 4.2.6-3 2.9.7 4.1-3.7-2-3.7 2 .7-4.1-3-2.9 4.2-.6z',
    profiles: 'M12 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM5 19c0-3.5 3-5.5 7-5.5s7 2 7 5.5',
    sharing: 'M8 12l8-5M8 12l8 5M6 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    data: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z',
    storage: 'M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1A3.5 3.5 0 0 1 17 18z',
    install: 'M12 4v10M8 10l4 4 4-4M5 19h14',
    language: 'M4 6h9M8.5 4v2M6 6c.5 3 2.5 5.5 5.5 7M11 6c-.5 3-3 6-6.5 7.5M13 20l4-9 4 9M14.5 17h5',
  };

  let query = $state('');
  let viewport = $state(innerWidth);
  const topic = $derived.by(() => {
    const k = currentTopic();
    return isHelpTopic(k) ? k : null;
  });
  const pages = $derived(Object.fromEntries(HELP_TOPICS.map((k) => [k, pageOf(k)])) as Record<HelpTopic, string>);
  /** The search filters the drops live; they keep their order, so a topic keeps its colour. */
  const shown = $derived.by(() => {
    if (!query.trim()) return HELP_TOPICS.map((k, i) => ({ k, i }));
    const found = new Set(searchHelp(query, pages).map((h) => h.topic));
    return HELP_TOPICS.map((k, i) => ({ k, i })).filter(({ k }) => found.has(k));
  });
</script>

<svelte:window bind:innerWidth={viewport} />

<div class="help">
  {#if topic}
    <article data-topic={topic}><Markdown source={pageOf(topic)} skipTitle /></article>
  {:else}
    <SearchPill bind:value={query} label={t('helpcenter.search.label')} />
    {#if shown.length}
      <ul class="drop-grid" data-testid="help-toc">
        {#each shown as { k, i } (k)}
          <li><OptionDrop index={i} icon={ICONS[k]} label={titleOf(pageOf(k))} size={dropSize(viewport)} kind={k} onclick={() => (location.hash = helpHref(k))} /></li>
        {/each}
      </ul>
    {:else}
      <p class="none">{t('helpcenter.none')}</p>
    {/if}
  {/if}
</div>

<style>
  .help {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-top: 0.4rem;
  }
  article {
    max-width: 40rem;
  }
  .none {
    margin: 0;
    font-size: 13px;
    color: var(--text-dim);
  }
</style>
