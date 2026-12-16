<script lang="ts">
  import { HELP_TOPICS, isHelpTopic, searchHelp, titleOf, type HelpTopic } from '../domain/help';
  import { helpHref, routeHref } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentTopic } from './router.svelte';
  import DropDot from './DropDot.svelte';
  import Markdown from './Markdown.svelte';

  /** One family-colored drop per topic, in turn. */
  const DOTS = ['calm', 'joy', 'curiosity', 'affection', 'sadness', 'worry', 'pride', 'relief', 'awe'];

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
    <a class="back" href={routeHref('help')}>← {t('helpcenter.all')}</a>
    <article data-topic={topic}><Markdown source={pageOf(topic)} /></article>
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
      <ul class="list" data-testid="help-toc">
        {#each moreTopics ? HELP_TOPICS : HELP_TOPICS.slice(0, CORE_TOPICS) as k, i (k)}
          <li><a class="topic" href={helpHref(k)}><DropDot concepts={[DOTS[i % DOTS.length]!]} size={20} /><strong>{titleOf(pageOf(k))}</strong></a></li>
        {/each}
      </ul>
      {#if !moreTopics}
        <button type="button" class="link" onclick={() => (moreTopics = true)}>{t('helpcenter.more')}</button>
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
    max-width: 44rem;
  }
  h3 {
    margin: 0.4rem 0 0;
    font-size: var(--fs-1);
    color: var(--text-dim);
  }
  .search {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .search input {
    font: inherit;
    color: var(--text);
    padding: 0.7rem 0.9rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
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
    border-radius: 1rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: rgb(255 255 255 / 0.05);
    color: var(--text);
    text-decoration: none;
  }
  .list a.topic {
    flex-direction: row;
    justify-content: flex-start;
    align-items: center;
    gap: 0.7rem;
  }
  .list span {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .back {
    align-self: flex-start;
    min-height: 2.75rem;
    display: inline-flex;
    align-items: center;
    color: var(--text-dim);
  }
  .link {
    align-self: flex-start;
    font: inherit;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.18);
    background: none;
    cursor: pointer;
  }
  .none {
    margin: 0;
    color: var(--text-dim);
  }
</style>
