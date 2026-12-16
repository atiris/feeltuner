<script lang="ts">
  import { onMount } from 'svelte';
  import { ANSWERS, HELP_ANSWERS, type TalkAnswer } from '../data/talks';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { answerNews, news, refreshNews, type OpenItem } from './people-news.svelte';

  /**
   * What a paired person sent that still waits for an answer (a help call, a talk request),
   * with its answers in place, plus the way to the people page once someone is paired.
   */

  let { link = true }: { link?: boolean } = $props();
  let failed = $state(false);

  onMount(() => void refreshNews().catch(() => undefined));

  const fill = (text: string, vars: Record<string, string>): string =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
  const msg = (key: string): string => t(key as MessageKey);

  function title(item: OpenItem): string {
    const name = item.peer.name;
    if (item.type === 'help') return fill(t('home.news.help'), { name });
    if (item.topic) return fill(t('home.news.askAbout'), { name, topic: item.topic });
    return fill(t('home.news.ask'), { name });
  }

  const clock = (ms: number): string => new Date(ms).toLocaleTimeString(currentLang(), { hour: '2-digit', minute: '2-digit' });
  /** The page re-reads every minute, so a boundary past its time is gone at the latest then. */
  const running = $derived(news.boundaries.filter((b) => b.until > Date.now()));

  async function answer(item: OpenItem, a: TalkAnswer): Promise<void> {
    failed = !(await answerNews(item, a));
  }
</script>

{#if running.length}
  <div class="news" data-testid="people-boundaries">
    {#each running as b (b.id)}
      <section class="card glass-card" data-kind="boundary">
        <p class="what">{fill(t('home.news.boundary'), { name: b.peer.name, time: clock(b.until) })}</p>
        {#if b.contactIf}<p class="if">{fill(t('home.news.boundary.if'), { text: b.contactIf })}</p>{/if}
      </section>
    {/each}
  </div>
{/if}
{#if news.open.length}
  <div class="news" data-testid="people-news">
    {#each news.open as item (item.id)}
      <section class="card glass-card" class:help={item.type === 'help'} data-kind={item.type}>
        <p class="what">{title(item)}</p>
        <div class="answers" role="group">
          {#each item.type === 'help' ? HELP_ANSWERS : ANSWERS as a (a)}
            <button type="button" data-answer={a} onclick={() => void answer(item, a)}>{msg(`people.answer.${a}`)}</button>
          {/each}
        </div>
      </section>
    {/each}
    {#if failed}<p class="failed" role="status">{t('people.failed')}</p>{/if}
  </div>
{/if}
{#if link && news.peers}
  <a class="link" href="#/people" data-testid="home-people">{t('home.people')}</a>
{/if}

<style>
  .news {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-top: 0.5rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.8rem 1rem;
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.08);
  }
  .card.help {
    border-color: color-mix(in oklab, var(--c-threat) 70%, transparent);
    background: color-mix(in oklab, var(--c-threat) 22%, transparent);
  }
  .what {
    margin: 0;
    font-weight: 600;
  }
  .if {
    margin: 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .answers {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  button {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: rgb(255 255 255 / 0.12);
    cursor: pointer;
  }
  .failed {
    margin: 0;
    font-size: var(--fs-0);
    color: var(--c-threat);
  }
  .link {
    align-self: flex-start;
    margin-top: 0.4rem;
    min-height: 2.75rem;
    display: inline-flex;
    align-items: center;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
</style>
