<script lang="ts">
  import { parseMarkdown, type Inline } from '../domain/help';
  import { articleOf, ensureArticles } from './articles.svelte';

  interface Props {
    source: string;
    /** The page names itself elsewhere (the header line): its first heading is left out. */
    skipTitle?: boolean;
  }
  let { source, skipTitle = false }: Props = $props();

  const blocks = $derived(parseMarkdown(source));
  $effect(() => {
    if (source.includes('[[article:')) ensureArticles();
  });
</script>

{#snippet inline(parts: Inline[])}
  {#each parts as p}
    {#if p.kind === 'bold'}<strong>{p.text}</strong>
    {:else if p.kind === 'italic'}<em>{p.text}</em>
    {:else if p.kind === 'link'}<a href={p.href} rel={p.href.startsWith('#') ? undefined : 'noopener noreferrer'}>{p.text}</a>
    {:else if p.kind === 'article'}<a href={`#/articles/${p.code}`} data-article={p.code}>{p.text || articleOf(p.code)?.title || p.code}</a>
    {:else}{p.text}{/if}
  {/each}
{/snippet}

<div class="md">
  {#each blocks as b, i}
    {#if b.kind === 'h1' && skipTitle && i === 0}
      <!-- named by the page header -->
    {:else if b.kind === 'h1'}<h3 class="title">{@render inline(b.inline)}</h3>
    {:else if b.kind === 'h2'}<h4>{@render inline(b.inline)}</h4>
    {:else if b.kind === 'h3'}<h5>{@render inline(b.inline)}</h5>
    {:else if b.kind === 'p'}<p>{@render inline(b.inline)}</p>
    {:else if b.kind === 'ul'}<ul>{#each b.items as item}<li>{@render inline(item)}</li>{/each}</ul>
    {:else if b.kind === 'ol'}<ol>{#each b.items as item}<li>{@render inline(item)}</li>{/each}</ol>
    {/if}
  {/each}
</div>

<style>
  .md :global(h3),
  .md :global(h4),
  .md :global(h5) {
    margin: 1.1rem 0 0.3rem;
    line-height: 1.25;
  }
  .md :global(h3) {
    margin-top: 0;
    font-size: var(--fs-2);
  }
  .md :global(h4) {
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .md :global(h5) {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .md :global(p),
  .md :global(li) {
    line-height: 1.5;
  }
  .md :global(p) {
    margin: 0.4rem 0;
  }
  .md :global(ul),
  .md :global(ol) {
    margin: 0.4rem 0;
    padding-left: 1.3rem;
  }
  .md :global(a) {
    color: var(--text);
  }
</style>
