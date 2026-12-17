<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import { listReco, saveReco } from '../data/reco-log';
  import { matchArticles, type ArticleInput } from '../domain/articles';
  import { currentDistrict } from '../domain/districts';
  import type { Entry } from '../domain/entry';
  import { model } from '../domain/model';
  import { ARTICLE_PREFIX, isArticleOffer, type RecoEvent } from '../domain/reco-log';
  import { loadArticles } from '../content/articles';
  import type { Article } from '../domain/articles';
  import { currentLang } from './i18n.svelte';
  import { t } from './i18n.svelte';
  import { articleHref } from './routes';

  /**
   * Misty's once-only offer to read an article after a log: the best match of the entry and the
   * last 7 days, not offered lately. Nothing matches, nothing shows and the flow ends at once.
   */
  interface Props {
    entry: Entry;
    ondone: () => void;
  }
  let { entry, ondone }: Props = $props();

  const WEEK_MS = 7 * 86_400_000;
  let offered = $state.raw<{ article: Article; event: RecoEvent }>();

  // One write after another: saveReco reads the log before it writes it.
  let saving = Promise.resolve();
  const write = (event: RecoEvent): void => {
    saving = saving.then(async () => saveReco(await getDb(), event.profileId, [event])).catch(() => undefined);
  };

  onMount(() => {
    void (async () => {
      try {
        const now = Date.now();
        const db = await getDb();
        const [all, log, articles] = await Promise.all([listEntries(db, entry.profileId), listReco(db, entry.profileId), loadArticles(currentLang())]);
        const concepts = entry.feelings.map((f) => f.conceptId);
        const week = all.filter((e) => e.time > now - WEEK_MS && e.time <= now && e.id !== entry.id);
        const input: ArticleInput = {
          conceptIds: concepts,
          families: concepts.flatMap((id) => model.concepts.find((c) => c.id === id)?.family ?? []),
          areas: entry.areas ?? [],
          kind: entry.kind,
          district: currentDistrict(all, now),
          note: entry.note,
          weekAreas: [entry.areas ?? [], ...week.map((e) => e.areas ?? [])],
        };
        const trace = log.filter(isArticleOffer).map((e) => ({ code: e.scenarioId.slice(ARTICLE_PREFIX.length), time: e.time, dismissed: !!e.dismissed }));
        const code = matchArticles(input, articles, trace, now);
        const article = articles.find((a) => a.code === code);
        if (!article) return ondone();
        const event: RecoEvent = {
          id: crypto.randomUUID(),
          profileId: entry.profileId,
          time: now,
          scenarioId: `${ARTICLE_PREFIX}${article.code}`,
          variant: 'short',
          engine: 'rules',
          reasons: [],
          taken: false,
          districtBefore: input.district,
        };
        write(event);
        offered = { article, event };
      } catch {
        ondone();
      }
    })();
  });

  function answer(read: boolean): void {
    if (!offered) return;
    write(read ? { ...offered.event, taken: true } : { ...offered.event, dismissed: true });
    if (read) location.hash = articleHref(offered.article.code);
    ondone();
  }
</script>

{#if offered}
  <section class="offer" data-testid="article-offer">
    <p class="say">{t('articles.offer.say')}</p>
    <p class="title">{offered.article.title}</p>
    <div class="row">
      <button type="button" data-testid="article-offer-read" onclick={() => answer(true)}>{t('articles.offer.read')}</button>
      <button type="button" class="later" data-testid="article-offer-later" onclick={() => answer(false)}>{t('articles.offer.later')}</button>
    </div>
  </section>
{/if}

<style>
  .offer {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .say,
  .title {
    margin: 0;
  }
  .say {
    font-size: var(--fs-1);
    font-weight: 600;
  }
  .row {
    display: flex;
    gap: 0.6rem;
  }
  .later {
    opacity: 0.8;
  }
</style>
