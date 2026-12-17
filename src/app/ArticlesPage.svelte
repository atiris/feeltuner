<script lang="ts">
  import { onMount } from 'svelte';
  import { articleHref } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentArticle } from './router.svelte';
  import { articleOf, articles, ensureArticles } from './articles.svelte';
  import Markdown from './Markdown.svelte';
  import SearchPill from './SearchPill.svelte';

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
      <article data-article={article.code}><Markdown source={article.body} skipTitle /></article>
    {:else}
      <p class="none">{t('articles.none')}</p>
    {/if}
  {:else}
    <SearchPill bind:value={query} label={t('articles.search.label')} />
    {#if tags.length}
      <div class="tags" role="radiogroup" aria-label={t('articles.search.label')}>
        <button type="button" class="chip" role="radio" aria-checked={tag === ''} onclick={() => (tag = '')}>{t('articles.tags.all')}</button>
        {#each tags as g (g)}
          <button type="button" class="chip" role="radio" aria-checked={tag === g} data-tag={g} onclick={() => (tag = g)}>{tagLabel(g)}</button>
        {/each}
      </div>
    {/if}
    {#if shown.length}
      <ul class="list glass-card" data-testid="article-list">
        {#each shown as a (a.code)}
          <li>
            <a href={articleHref(a.code)} data-article={a.code}>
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
  article {
    max-width: 40rem;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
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
  .list span,
  .none {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .none {
    margin: 0;
  }
</style>
