<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb, listCompass } from '../data/db';
  import { compassDue, valuesMissing } from '../domain/compass';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import { countConcepts } from '../domain/journal';
  import { dock } from './dock-state.svelte';
  import { finder } from './composer-state.svelte';
  import FinderDrops from './FinderDrops.svelte';
  import HomeDrops from './HomeDrops.svelte';
  import { conceptLabel } from './concept-label';
  import { t } from './i18n.svelte';
  import PeopleNews from './PeopleNews.svelte';
  import KidLog from './KidLog.svelte';
  import WhatNow from './WhatNow.svelte';
  import { listParked } from '../data/parking';
  import { dueThoughts } from '../domain/parking';
  import { featureOn, roster, switcher } from './profile-state.svelte';
  import { notifyDueThoughts } from './reminder';
  import { parkHref, routeHref } from './routes';
  import { activeId, isGuest, session } from './session.svelte';
  import { OWNER_ID, type Profile } from '../domain/profile';

  /**
   * Home is the fastest path to an entry: the question, the five basic feelings as drops
   * that log with one tap, and the news and requests of close people above them.
   */

  let today = $state<string[]>([]);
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
      });
  }

  /** Parked thoughts whose time to come back has come; read again every 20 s (sealed: none while locked). */
  let waiting = $state(0);

  async function checkParked(): Promise<void> {
    if (dock.kids || isGuest() || !featureOn('parking')) return;
    try {
      const id = activeId();
      const due = dueThoughts(await listParked(await getDb(), id), Date.now());
      if (!alive) return;
      waiting = due.length;
      await notifyDueThoughts(id, due);
    } catch {
      waiting = 0;
    }
  }

  /** The weekly compass bead: on the chosen weekday when no record was made in the last 7 days; gone at midnight. */
  let compassSoft = $state(false);

  async function checkCompass(): Promise<void> {
    if (dock.kids || isGuest() || !featureOn('compass') || valuesMissing(session.profile.values)) {
      compassSoft = false;
      return;
    }
    try {
      const records = await listCompass(await getDb(), activeId());
      if (alive) compassSoft = compassDue(records, session.profile.compassDay, Date.now());
    } catch {
      compassSoft = false;
    }
  }

  const checkSoft = (): void => {
    void checkParked();
    void checkCompass();
  };

  onMount(() => {
    load();
    checkSoft();
    const timer = setInterval(checkSoft, 20_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  });
</script>

{#if today.length}<p class="sr-only">{t('home.today')} {today.join(', ')}</p>{/if}
<div class="stack">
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
{#if waiting}
  <a class="bead" data-testid="park-bead" href={parkHref(true)}>{t('park.bead')}</a>
{/if}
{#if compassSoft}
  <a class="bead" data-testid="compass-bead" href={routeHref('compass')}>{t('compass.bead')}</a>
{/if}
<PeopleNews />
{#if finder.mode}<div class="finder-room"><FinderDrops /></div>{/if}
<div class="basic-room" hidden={finder.mode !== null}><HomeDrops onchange={() => load()} /></div>
{#if session.profile.desired && !isGuest() && featureOn('desired') && finder.mode === null}
  <p class="hint" data-testid="home-desired">{t(`desired.toward.${session.profile.desired}`)}</p>
{/if}
</div>
{#if logFor}<KidLog child={logFor} onclose={() => ((logFor = null), load())} />{/if}
{#if readFor}<WhatNow concepts={[readFor]} aboutChild onclose={() => (readFor = null)} />{/if}

<style>
  /* One stack centred in the free area between the header band and Misty's row (main pads both). */
  .stack {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
  }
  .basic-room {
    width: 100%;
  }
  /* Room under the drops for the sheet docked above the beads. */
  .finder-room {
    width: 100%;
    padding-bottom: 14rem;
  }
  .hint {
    margin: var(--s-3) 0 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
    text-align: center;
  }
  .bead {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    margin-top: 0.5rem;
    padding: 0 1.1rem;
    font-size: var(--fs-body);
    color: var(--text);
    text-decoration: none;
    border-radius: 999px;
    border: 1px solid var(--c-calm);
    background:
      radial-gradient(circle at 20% 26%, rgb(255 255 255 / 0.3) 0 9%, transparent 30%),
      color-mix(in oklab, var(--ink-0) 55%, transparent);
    transition: box-shadow var(--dur-fast) var(--ease-out);
  }
  /* Hover (theme.css, Hover): the glass catches more light and rises in its shadow. */
  @media (hover: hover) and (pointer: fine) {
    .bead:hover {
      box-shadow:
        inset 0 0 0 100vmax rgb(255 255 255 / 0.08),
        var(--lift-hover);
    }
  }
  .who-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    margin-top: 0.5rem;
  }
  .for {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .chip {
    gap: var(--s-2);
  }
  .drop {
    width: 20px;
    height: 20px;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 40%), hsl(var(--hue) 70% 62%);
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
