<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import { countConcepts } from '../domain/journal';
  import { dock } from './dock-state.svelte';
  import HomeDrops from './HomeDrops.svelte';
  import { conceptLabel } from './concept-label';
  import { t } from './i18n.svelte';
  import PeopleNews from './PeopleNews.svelte';
  import Pond, { CLEAR_DROPS, type PondPool } from './Pond.svelte';
  import KidLog from './KidLog.svelte';
  import WhatNow from './WhatNow.svelte';
  import { roster, switcher } from './profile-state.svelte';
  import { activeId, isGuest, session } from './session.svelte';
  import { conceptLab } from './stage.svelte';
  import { OWNER_ID, type Profile } from '../domain/profile';

  /**
   * Home is a small playground: today's entries float as pools in their feelings' colors
   * (a few drops of clear water on an empty day), and the profile's usual feelings wait
   * above as drops that log with one tap.
   */

  const MAX_POOLS = 12;

  let today = $state<string[]>([]);
  let pools = $state<PondPool[] | null>(null);
  let alive = true;
  let logFor = $state<Profile | null>(null);
  const children = $derived(roster.profiles.filter((p) => p.kind === 'child'));

  const lead = (e: Entry): string =>
    e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a)).conceptId;

  /** Each child's latest feeling of today, for the parent's what-now. */
  let kidNow = $state<{ child: Profile; concept: string }[]>([]);
  let readFor = $state<string | null>(null);

  function load(): void {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    if (!dock.kids) {
      void getDb()
        .then((db) =>
          Promise.all(children.map(async (child) => ({ child, entries: await listEntries(db, child.id, { from: day.getTime() }) }))),
        )
        .catch(() => [])
        .then((rows) => {
          if (!alive) return;
          kidNow = rows.flatMap(({ child, entries }) => (entries[0] ? [{ child, concept: lead(entries[0]) }] : []));
        });
    }
    void getDb()
      .then((db) => listEntries(db, activeId(), { from: day.getTime() }))
      .catch(() => [] as Entry[])
      .then((entries) => {
        if (!alive) return;
        today = countConcepts(entries.map(lead)).map(
          ({ id, count }) => conceptLabel(id) + (count > 1 ? ` ×${count}` : ''),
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
{#if !isGuest() && roster.profiles.length > 1}
  <div class="who-row" data-testid="home-who">
    <button type="button" class="chip" data-testid="home-who-me" onclick={() => (switcher.open = true)}>
      <span class="drop" style:--hue={session.profile.hue}></span>
      <span>{session.profile.id === OWNER_ID && !session.profile.name ? t('profiles.me') : session.profile.name}</span>
    </button>
    {#if !dock.kids && children.length}
      <span class="for">{t('home.kids')}</span>
      {#each children as c (c.id)}
        <button type="button" class="chip" data-testid="home-kid" data-profile={c.id} onclick={() => (logFor = c)}>
          <span class="drop" style:--hue={c.hue}></span>
          <span>{c.name}</span>
        </button>
      {/each}
    {/if}
  </div>
  {#if !dock.kids && kidNow.length}
    <div class="who-row" data-testid="home-kid-now">
      {#each kidNow as k (k.child.id)}
        <button type="button" class="chip" data-profile={k.child.id} onclick={() => (readFor = k.concept)}>
          <span class="drop" style:--hue={k.child.hue}></span>
          <span>{k.child.name}: {conceptLabel(k.concept)} · {t('whatnow.open')}</span>
        </button>
      {/each}
    </div>
  {/if}
{/if}
<PeopleNews />
<HomeDrops onchange={load} />
{#if logFor}<KidLog child={logFor} onclose={() => ((logFor = null), load())} />{/if}
{#if readFor}<WhatNow concepts={[readFor]} aboutChild onclose={() => (readFor = null)} />{/if}
<div class="room"><Pond {pools} testid="home-pond" /></div>

<style>
  .prompt {
    margin: 0;
    font-size: var(--fs-1);
    color: var(--text);
  }
  .who-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.5rem;
  }
  .for {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .chip {
    min-height: 2.75rem;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0 0.9rem 0 0.6rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.18);
    background: rgb(255 255 255 / 0.06);
    cursor: pointer;
  }
  .drop {
    width: 1.3rem;
    height: 1.3rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 40%), hsl(var(--hue) 70% 62%);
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
