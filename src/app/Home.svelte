<script lang="ts">
  import { profileFill } from '../gfx/paint';
  import { onMount, tick, untrack } from 'svelte';
  import { REDUCED_MOTION } from '../gfx/tiers';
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
  import ScrollThumb from './ScrollThumb.svelte';
  import KidLog from './KidLog.svelte';
  import WhatNow from './WhatNow.svelte';
  import { listParked } from '../data/parking';
  import { dueThoughts } from '../domain/parking';
  import { featureOn, roster, switcher } from './profile-state.svelte';
  import { notifyDueThoughts } from './reminder';
  import { parkHref, routeHref } from './routes';
  import { activeId, isGuest, session, isChildSession } from './session.svelte';
  import { OWNER_ID, type Profile } from '../domain/profile';

  /**
   * Home is the fastest path to an entry: the question, the feelings as a drill-down
   * that pours with a second tap, and the news and requests of close people above them.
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
    if (!isChildSession()) {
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
    if (isGuest() || !featureOn('parking')) return;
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
    if (isGuest() || !featureOn('compass') || valuesMissing(session.profile.values)) {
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

  /**
   * Room for what opens over Misty's row (the bead menu, the finder sheet; design-rules.md,
   * Drop grid): home's area ends above it, the content moves up to the area's top and
   * scrolls there when it is taller; it never shrinks.
   */
  const GAP = 16;
  let stack: HTMLElement | undefined = $state();
  let shift: HTMLElement | undefined = $state();
  /** The area's height while something is open below, CSS px. */
  let bound = $state<number | null>(null);

  $effect(() => {
    const below = dock.belowTop;
    untrack(() => {
      if (!stack || !shift) return;
      const before = shift.getBoundingClientRect().top;
      if (below === null) bound = null;
      else {
        if (bound === null) scrollTo({ top: 0, behavior: 'instant' });
        bound = Math.max(0, below - GAP - stack.getBoundingClientRect().top);
      }
      void tick().then(() => glide(before));
    });
  });

  /** The content travels from where it was to its new place instead of jumping. */
  function glide(from: number): void {
    const by = from - (shift?.getBoundingClientRect().top ?? from);
    if (!shift || Math.abs(by) < 1 || matchMedia(REDUCED_MOTION).matches) return;
    shift.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], {
      duration: 360,
      easing: getComputedStyle(shift).getPropertyValue('--ease-spring'),
    });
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
<div class="stack" class:bound={bound !== null} style:height={bound === null ? undefined : `${bound}px`} data-own-thumb={bound !== null || undefined} bind:this={stack}>
<div class="shift" bind:this={shift}>
{#if !isGuest() && roster.profiles.length > 1}
  <div class="who-row" data-testid="home-who">
    <button type="button" class="chip" data-testid="home-who-me" onclick={() => (switcher.open = true)}>
      <span class="drop" style:--hue={session.profile.hue} style:--profile-fill={profileFill(session.profile.paint)}></span>
      <span>{session.profile.id === OWNER_ID && !session.profile.name ? t('profiles.me') : session.profile.name}</span>
    </button>
    {#if !isChildSession() && children.length}
      <span class="for">{t('home.kids')}</span>
      {#each children as c (c.id)}
        <button type="button" class="chip" data-testid="home-kid" data-profile={c.id} onclick={() => (logFor = c)}>
          <span class="drop" style:--hue={c.hue} style:--profile-fill={profileFill(c.paint)}></span>
          <span>{c.name}</span>
        </button>
      {/each}
    {/if}
  </div>
  {#if !isChildSession() && kidNow.length}
    <div class="who-row" data-testid="home-kid-now">
      {#each kidNow as k (k.child.id)}
        <button type="button" class="chip" data-profile={k.child.id} onclick={() => (readFor = k.concept)}>
          <span class="drop" style:--hue={k.child.hue} style:--profile-fill={profileFill(k.child.paint)}></span>
          <span>{k.child.name}: {conceptLabel(k.concept)} · {t('whatnow.open')}</span>
        </button>
      {/each}
    </div>
  {/if}
{/if}
{#if waiting}
  <a class="btn near" data-testid="park-bead" href={parkHref(true)}>{t('park.bead')}</a>
{/if}
{#if compassSoft}
  <a class="btn near" data-testid="compass-bead" href={routeHref('compass')}>{t('compass.bead')}</a>
{/if}
<PeopleNews />
{#if finder.open}<FinderDrops />{/if}
<div class="basic-room" hidden={finder.open}><HomeDrops onchange={() => load()} /></div>
{#if session.profile.desired && !isGuest() && featureOn('desired') && !finder.open}
  <p class="hint" data-testid="home-desired">{t(`desired.toward.${session.profile.desired}`)}</p>
{/if}
</div>
</div>
{#if bound !== null && stack}<ScrollThumb target={stack} />{/if}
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
  /* Something open over Misty's row: the area ends above it, the content at its top, the rest scrolls and fades out at the edge. */
  .stack.bound {
    flex: none;
    justify-content: flex-start;
    overflow-y: auto;
    overscroll-behavior: contain;
    mask-image: linear-gradient(to bottom, #000 calc(100% - 1.5rem), transparent);
  }
  /* The stack's content as one piece, which travels to the top of the area. */
  .shift {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
  }
  .basic-room {
    width: 100%;
  }
  .hint {
    margin: var(--s-3) 0 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
    text-align: center;
  }
  .near {
    margin-top: 0.5rem;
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
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), var(--profile-fill, oklch(var(--family-l) var(--family-c) var(--hue)));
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
