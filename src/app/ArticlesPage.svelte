<script lang="ts">
  import { onMount } from 'svelte';
  import { articleHref } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentArticle } from './router.svelte';
  import { articleOf, articles, ensureArticles } from './articles.svelte';
  import Markdown from './Markdown.svelte';

  onMount(ensureArticles);

  const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const tagLabel = (tag: string): string => t(`articles.tag.${tag}` as MessageKey);

  let query = $state('');
  let tag = $state('');
  const code = $derived(currentArticle());
  const article = $derived(code ? articleOf(code) : undefined);
  const tags = $derived([...new Set(articles().flatMap((a) => a.tags))].sort());
  const shown = $derived.by(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return articles().filter(
      (a) => (!tag || a.tags.includes(tag)) && words.every((w) => fold(`${a.title} ${a.summary} ${a.tags.map(tagLabel).join(' ')}`).includes(w)),
    );
  });
</script>

<div class="articles">
  {#if code}
    {#if article}
      <article data-article={article.code}><Markdown source={article.body} /></article>
    {:else}
      <p class="none">{t('articles.none')}</p>
    {/if}
  {:else}
    <label class="search">
      <span>{t('articles.search.label')}</span>
      <input type="search" bind:value={query} placeholder={t('articles.search.placeholder')} autocomplete="off" />
    </label>
    {#if tags.length}
      <div class="tags" role="radiogroup" aria-label={t('articles.search.label')}>
        <button type="button" class="chip" role="radio" aria-checked={tag === ''} onclick={() => (tag = '')}>{t('articles.tags.all')}</button>
        {#each tags as g (g)}
          <button type="button" class="chip" role="radio" aria-checked={tag === g} data-tag={g} onclick={() => (tag = g)}>{tagLabel(g)}</button>
        {/each}
      </div>
    {/if}
    {#if shown.length}
      <ul class="list" data-testid="article-list">
        {#each shown as a (a.code)}
          <li>
            <a class="glass-card" href={articleHref(a.code)} data-article={a.code}>
              <strong>{a.title}</strong>
              <span>{a.summary}</span>
            </a>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="none">{t('articles.none')}</p>
    {/if}
  {/if}
</div>

<style>
  .articles {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-top: 0.4rem;
  }
  .search {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .search input::placeholder {
    color: var(--text-dim);
    opacity: 1;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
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
  .list span,
  .none {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .none {
    margin: 0;
  }
</style>
