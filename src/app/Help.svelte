<script lang="ts">
  import { HELP_TOPICS, isHelpTopic, searchHelp, titleOf, type HelpTopic } from '../domain/help';
  import { helpHref } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentTopic } from './router.svelte';
  import Markdown from './Markdown.svelte';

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
    <label class="search">
      <span>{t('helpcenter.search.label')}</span>
      <input type="search" bind:value={query} placeholder={t('helpcenter.search.placeholder')} autocomplete="off" />
    </label>
    {#if query.trim()}
      <h3>{t('helpcenter.results')}</h3>
      {#if hits.length}
        <ul class="list" data-testid="help-results">
          {#each hits as h (h.topic + h.heading)}
            <li>
              <a class="glass-card" href={helpHref(h.topic)}>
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
  .search {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .search input {
    font-size: var(--fs-body);
  }
  article {
    max-width: 40rem;
  }
  .search input::placeholder {
    color: var(--text-dim);
    opacity: 1;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .list a {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-height: 2.75rem;
    justify-content: center;
    padding: 0.6rem 0.9rem;
    color: var(--text);
    text-decoration: none;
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
