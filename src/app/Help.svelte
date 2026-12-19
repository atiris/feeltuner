<script lang="ts">
  import { ICON } from './icons';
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
    how: ICON.how,
    system: ICON.system,
    mixed: ICON.mixed,
    city: ICON.city,
    what_now: ICON.future,
    body: ICON.body,
    questions: ICON.questions,
    kids: ICON.kids,
    profiles: ICON.profiles,
    sharing: ICON.sharing,
    data: ICON.lock,
    storage: ICON.storage,
    install: ICON.install,
    language: ICON.language,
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
