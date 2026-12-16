<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import { countConcepts } from '../domain/journal';
  import { dock } from './dock-state.svelte';
  import HomeDrops from './HomeDrops.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import PeopleNews from './PeopleNews.svelte';
  import Pond, { CLEAR_DROPS, type PondPool } from './Pond.svelte';
  import { activeId } from './session.svelte';
  import { conceptLab } from './stage.svelte';

  /**
   * Home is a small playground: today's entries float as pools in their feelings' colors
   * (a few drops of clear water on an empty day), and the profile's usual feelings wait
   * above as drops that log with one tap.
   */

  const MAX_POOLS = 12;

  let today = $state<string[]>([]);
  let pools = $state<PondPool[] | null>(null);
  let alive = true;

  const lead = (e: Entry): string =>
    e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a)).conceptId;

  function load(): void {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    void getDb()
      .then((db) => listEntries(db, activeId(), { from: day.getTime() }))
      .catch(() => [] as Entry[])
      .then((entries) => {
        if (!alive) return;
        today = countConcepts(entries.map(lead)).map(
          ({ id, count }) => t(`concept.${id}.label` as MessageKey) + (count > 1 ? ` ×${count}` : ''),
        );
        pools = entries.length
          ? entries.slice(0, MAX_POOLS).map((e) => {
              const strength = Math.max(...e.feelings.map((f) => f.intensity));
              return { lab: conceptLab(lead(e)), r: 18 + strength * 4 };
            })
          : CLEAR_DROPS;
      });
  }

  onMount(() => {
    load();
    return () => {
      alive = false;
    };
  });
</script>

<p class="prompt">{t(dock.kids ? 'home.prompt.kid' : 'home.prompt')}</p>
{#if today.length}<p class="sr-only">{t('home.today')} {today.join(', ')}</p>{/if}
<PeopleNews />
<HomeDrops onchange={load} />
<div class="room"><Pond {pools} testid="home-pond" /></div>

<style>
  .prompt {
    margin: 0;
    font-size: var(--fs-1);
    color: var(--text);
  }
  .room {
    flex: 1;
    display: flex;
    flex-direction: column;
    margin-top: 0.5rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
