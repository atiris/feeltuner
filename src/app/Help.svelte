<script lang="ts">
  import { HELP_TOPICS, isHelpTopic, searchHelp, titleOf, type HelpTopic } from '../domain/help';
  import { helpHref } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentTopic } from './router.svelte';
  import Markdown from './Markdown.svelte';
  import SearchPill from './SearchPill.svelte';

  const pageOf = (topic: HelpTopic): string => t(`help.${topic}` as MessageKey);

  /** The first topics are the core ones; the rest sit behind "More topics". */
  const CORE_TOPICS = 4;
  let moreTopics = $state(false);
  let query = $state('');
  const topic = $derived.by(() => {
    const k = currentTopic();
    return isHelpTopic(k) ? k : null;
  });
  const pages = $derived(Object.fromEntries(HELP_TOPICS.map((k) => [k, pageOf(k)])) as Record<HelpTopic, string>);
  const hits = $derived(searchHelp(query, pages));
</script>

<div class="help">
  {#if topic}
    <article data-topic={topic}><Markdown source={pageOf(topic)} skipTitle /></article>
  {:else}
    <SearchPill bind:value={query} label={t('helpcenter.search.label')} />
    {#if query.trim()}
      <h3>{t('helpcenter.results')}</h3>
      {#if hits.length}
        <ul class="list glass-card" data-testid="help-results">
          {#each hits as h (h.topic + h.heading)}
            <li>
              <a href={helpHref(h.topic)}>
                <strong>{titleOf(pageOf(h.topic))}{h.heading ? ` › ${h.heading}` : ''}</strong>
                <span>{h.snippet}</span>
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="none">{t('helpcenter.none')}</p>
      {/if}
    {:else}
      <h3>{t('helpcenter.toc')}</h3>
      <ul class="toc glass-card" data-testid="help-toc">
        {#each moreTopics ? HELP_TOPICS : HELP_TOPICS.slice(0, CORE_TOPICS) as k (k)}
          <li><a class="topic" href={helpHref(k)}>{titleOf(pageOf(k))}</a></li>
        {/each}
      </ul>
      {#if !moreTopics}
        <button type="button" class="btn more" onclick={() => (moreTopics = true)}>{t('helpcenter.more')}</button>
      {/if}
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
  .list {
    list-style: none;
    margin: 0;
    padding: 0 var(--s-4);
  }
  .list li + li {
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }
  .list a {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    justify-content: center;
    min-height: 56px;
    padding: 0.5rem 0;
    color: var(--text);
    text-decoration: none;
  }
  .list strong {
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .list span {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  /* The topic list is one card: rows of at least 56 px with hairlines. */
  .toc {
    list-style: none;
    margin: 0;
    padding: 0 var(--s-4);
  }
  .toc li + li {
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }
  .toc a {
    display: flex;
    align-items: center;
    min-height: 56px;
    padding: 0;
    color: var(--text);
    font-size: var(--fs-row);
    font-weight: 600;
    text-decoration: none;
  }
  .more {
    align-self: flex-start;
  }
  .none {
    margin: 0;
    color: var(--text-dim);
  }
</style>
