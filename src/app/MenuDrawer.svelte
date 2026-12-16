<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fade } from 'svelte/transition';
  import { OWNER_ID } from '../domain/profile';
  import { t, type MessageKey } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { installedNow } from './install.svelte';
  import { news } from './people-news.svelte';
  import { boundaryUi } from './boundary-state.svelte';
  import { enterGuest, featureOn, ownerHasPin, roster, switcher } from './profile-state.svelte';
  import { currentRoute, openRoute } from './router.svelte';
  import { helpHref, journalHref, parkHref, routeHref, settingsHref, type SettingsSection } from './routes';
  import { openComposer, openSearch } from './composer-state.svelte';
  import { isGuest, session } from './session.svelte';

  interface Props {
    /** The menu drop's centre, from the screen's top and right edge: the drawer grows out of it. */
    origin: { top: number; right: number };
    /** `refocus`: hand the focus back to the menu drop (Escape, scrim, close button). */
    onclose: (refocus: boolean) => void;
    onwhatnow: () => void;
  }
  let { origin, onclose, onwhatnow }: Props = $props();

  interface Item {
    id: string;
    label: string;
    href?: string;
    run?: () => void;
    /** The letter that chooses it while the drawer is open (shown on a fine pointer). */
    letter?: string;
    badge?: number;
    current?: boolean;
  }
  interface Group {
    id: string;
    title: MessageKey;
    color: string;
    items: Item[];
  }

  const adult = $derived(!dock.kids);
  const guest = $derived(isGuest());
  const name = $derived(session.profile.id === OWNER_ID && !session.profile.name ? t('profiles.me') : session.profile.name);
  /** The avatar drop wears the latest mood, else the profile's own hue. */
  const hue = $derived(dock.mood?.hue ?? session.profile.hue);

  const setting = (section: SettingsSection, shown = true): Item[] =>
    shown ? [{ id: `settings-${section}`, label: t(`menu.settings.${section}` as MessageKey), href: settingsHref(section) }] : [];

  /**
   * The groups top to bottom, as journal apps order their menus. Rate the day (plan 53), Lock
   * (plan 55) and the family list (plan 54) join when those exist.
   */
  const groups = $derived.by((): Group[] => {
    const child = session.profile.kind === 'child';
    const all: Group[] = [
      {
        id: 'record',
        title: 'menu.group.record',
        color: 'var(--c-approach)',
        items: [
          { id: 'new', label: t('composer.label'), run: openComposer, letter: 'N' },
          ...(adult && !guest && featureOn('compass') ? [{ id: 'compass', label: t('nav.compass'), href: routeHref('compass'), current: currentRoute() === 'compass' }] : []),
        ],
      },
      {
        id: 'overview',
        title: 'menu.group.overview',
        color: 'var(--c-connection)',
        items: [
          { id: 'journal', label: t('nav.journal'), href: journalHref('entries'), letter: 'J', current: currentRoute() === 'journal' },
          ...(adult ? [{ id: 'patterns', label: t('journal.tab.stats'), href: journalHref('stats') }] : []),
          { id: 'city', label: t('menu.city'), href: journalHref('city') },
          ...(guest ? [] : [{ id: 'collection', label: t('nav.collection'), href: routeHref('collection'), current: currentRoute() === 'collection' }]),
        ],
      },
      {
        id: 'people',
        title: 'menu.group.people',
        color: 'var(--c-calm)',
        items:
          adult && !guest && featureOn('sharing')
            ? [
                { id: 'people', label: t('menu.people'), href: routeHref('people'), badge: news.open.length, current: currentRoute() === 'people' },
                ...(featureOn('boundaries') && news.peers ? [{ id: 'boundary', label: t('boundary.title'), run: () => (boundaryUi.open = true) }] : []),
              ]
            : [],
      },
      {
        id: 'help-me',
        title: 'menu.group.helpMe',
        color: 'var(--c-mixed)',
        items: adult
          ? [
              { id: 'find', label: t('composer.search.label'), run: () => openSearch('questions') },
              { id: 'what-now', label: t('whatnow.title'), run: onwhatnow },
              ...(!guest && featureOn('desired') ? [{ id: 'desired', label: t('desired.title'), href: `${routeHref('me')}/desired` }] : []),
              ...(!guest && featureOn('parking') ? [{ id: 'park', label: t('nav.park'), href: parkHref(), current: currentRoute() === 'park' }] : []),
              { id: 'sandbox', label: t('nav.sandbox'), href: routeHref('sandbox'), current: currentRoute() === 'sandbox' },
            ]
          : [],
      },
      {
        id: 'settings',
        title: 'menu.group.settings',
        color: 'var(--c-social)',
        items: adult
          ? [
              ...setting('look'),
              ...setting('language'),
              ...setting('reminders', !guest && !child && featureOn('reminders')),
              ...setting('sound', !guest && featureOn('sound')),
              ...setting('privacy', !guest && featureOn('sharing')),
              ...setting('data', !guest),
              ...setting('ai', !guest && !child),
              ...setting('install', !guest && !installedNow()),
            ]
          : [],
      },
      {
        id: 'about',
        title: 'menu.group.about',
        color: 'var(--c-loss)',
        items: [
          { id: 'help', label: t('nav.help'), href: routeHref('help'), current: currentRoute() === 'help' },
          ...(adult ? [{ id: 'about', label: t('menu.about'), href: settingsHref('about') }] : []),
        ],
      },
    ];
    return all.filter((g) => g.items.length);
  });

  let panel: HTMLElement | undefined = $state();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** The drop stretches into the drawer: a circle at the drop grows over the whole panel. */
  function stretch(node: HTMLElement): { duration: number; easing?: (t: number) => number; css: (t: number) => string } {
    if (reduced) return { duration: 160, css: (k) => `opacity: ${k}` };
    const { width, height } = node.getBoundingClientRect();
    const x = width - origin.right;
    const far = Math.hypot(x, height - origin.top);
    return {
      duration: 300,
      easing: cubicOut,
      css: (k) => `clip-path: circle(${22 + (far - 22) * k}px at ${x}px ${origin.top}px)`,
    };
  }

  function choose(e: MouseEvent, item: Item): void {
    if (item.href && (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return;
    onclose(false);
    item.run?.();
  }

  function switchProfile(): void {
    onclose(false);
    switcher.open = true;
  }

  async function startGuest(): Promise<void> {
    onclose(false);
    if (await enterGuest()) openRoute('');
  }

  const focusables = (): HTMLElement[] => [...(panel?.querySelectorAll<HTMLElement>('a[href], button') ?? [])];

  /** Tab stays inside the drawer, arrows walk the items, a letter chooses its item. */
  function keys(e: KeyboardEvent): void {
    const list = focusables();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const to = (i: number): void => {
      e.preventDefault();
      list[(i + list.length) % list.length]?.focus();
    };
    if (e.key === 'Escape') {
      e.preventDefault();
      onclose(true);
    } else if (e.key === 'Tab') to(at + (e.shiftKey ? -1 : 1));
    else if (e.key === 'ArrowDown') to(at + 1);
    else if (e.key === 'ArrowUp') to(at - 1);
    else if (e.key === 'Home') to(0);
    else if (e.key === 'End') to(list.length - 1);
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
      const letter = e.key.toUpperCase();
      if (letter === 'M') {
        e.preventDefault();
        onclose(false);
        openRoute('me');
        return;
      }
      const item = groups.flatMap((g) => g.items).find((i) => i.letter === letter);
      if (!item) return;
      e.preventDefault();
      onclose(false);
      if (item.href) location.hash = item.href;
      item.run?.();
    }
  }

  /** A finger swiping the drawer to the right carries it along; far enough, it closes. */
  let swipe: { x: number; y: number; id: number; on: boolean } | null = null;
  let shift = $state(0);

  function swipeStart(e: PointerEvent): void {
    if (e.pointerType === 'mouse') return;
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  }

  function swipeMove(e: PointerEvent): void {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (!swipe.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        swipe = null;
        return;
      }
      if (dx < 10 || dx < Math.abs(dy)) return;
      swipe.on = true;
      panel?.setPointerCapture(e.pointerId);
    }
    shift = Math.max(0, dx);
  }

  function swipeEnd(): void {
    const far = swipe?.on && shift > Math.min(90, (panel?.clientWidth ?? 300) / 4);
    swipe = null;
    if (far) onclose(true);
    else shift = 0;
  }

  onMount(() => {
    void tick().then(() => panel?.focus());
  });
</script>

<div class="scrim" transition:fade={{ duration: 200 }} onpointerdown={() => onclose(true)} aria-hidden="true"></div>
<div
  class="drawer"
  class:dragging={shift > 0}
  role="dialog"
  aria-modal="true"
  aria-label={t('menu.label')}
  id="menu-drawer"
  data-testid="menu-drawer"
  tabindex="-1"
  bind:this={panel}
  style:translate="{shift}px 0"
  transition:stretch
  onkeydown={keys}
  onpointerdown={swipeStart}
  onpointermove={swipeMove}
  onpointerup={swipeEnd}
  onpointercancel={swipeEnd}
>
  <header class="profile">
    <span class="avatar" style:--hue={hue} aria-hidden="true"></span>
    <div class="who">
      <a class="name" href={routeHref('me')} aria-current={currentRoute() === 'me' ? 'page' : undefined} onclick={(e) => choose(e, { id: 'me', label: name, href: routeHref('me') })}>
        {name}<kbd aria-hidden="true">M</kbd>
      </a>
      <div class="actions">
        {#if guest}
          <a class="chip" href={routeHref('me')} onclick={(e) => choose(e, { id: 'leave', label: '', href: routeHref('me') })}>{t('guest.exit')}</a>
        {:else}
          {#if roster.profiles.length > 1}
            <button type="button" class="chip" onclick={switchProfile}>{t('menu.switchProfile')}</button>
          {/if}
          {#if adult && featureOn('family') && ownerHasPin()}
            <button type="button" class="chip" onclick={() => void startGuest()}>{t('menu.guest')}</button>
          {/if}
        {/if}
      </div>
    </div>
    <button type="button" class="close" aria-label={t('menu.close')} onclick={() => onclose(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
    </button>
  </header>

  <nav aria-label={t('menu.label')}>
    {#each groups as g (g.id)}
      <section aria-labelledby="menu-{g.id}" style:--tint={g.color}>
        <h3 id="menu-{g.id}">{t(g.title)}</h3>
        <ul>
          {#each g.items as item (item.id)}
            <li>
              {#if item.href}
                <a class="item" href={item.href} data-item={item.id} aria-current={item.current ? 'page' : undefined} aria-keyshortcuts={item.letter} onclick={(e) => choose(e, item)}>
                  <span class="drop" aria-hidden="true"></span>
                  <span class="label">{item.label}</span>
                  {#if item.badge}<span class="badge">{item.badge}<span class="sr-only"> {t('menu.waiting')}</span></span>{/if}
                  {#if item.letter}<kbd aria-hidden="true">{item.letter}</kbd>{/if}
                </a>
              {:else}
                <button type="button" class="item" data-item={item.id} aria-keyshortcuts={item.letter} onclick={(e) => choose(e, item)}>
                  <span class="drop" aria-hidden="true"></span>
                  <span class="label">{item.label}</span>
                  {#if item.letter}<kbd aria-hidden="true">{item.letter}</kbd>{/if}
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </nav>
</div>

<style>
  .scrim {
    position: absolute;
    inset: 0;
    pointer-events: auto;
    background: oklch(0.1 0.02 265 / 0.45);
    backdrop-filter: blur(2px);
  }
  /* Frosted glass from the right edge, full height; it scrolls on its own. */
  .drawer {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(86vw, 360px);
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    touch-action: pan-y;
    padding: calc(var(--safe-top) + 0.9rem) calc(var(--safe-right) + 0.9rem) calc(var(--safe-bottom) + 1.5rem) 1.1rem;
    border-left: 1px solid rgb(255 255 255 / 0.18);
    border-radius: 1.6rem 0 0 1.6rem;
    background:
      radial-gradient(120% 40% at 100% 0%, rgb(255 255 255 / 0.12), transparent 60%),
      color-mix(in oklab, var(--ink-1) 80%, transparent);
    box-shadow:
      inset 1px 0 0 rgb(255 255 255 / 0.14),
      -12px 0 32px rgb(0 0 0 / 0.3);
    backdrop-filter: blur(22px) saturate(1.4);
    pointer-events: auto;
    outline: none;
    transition: translate var(--dur-base) var(--ease-spring);
  }
  .drawer.dragging {
    transition: none;
  }

  .profile {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding-bottom: 0.9rem;
    border-bottom: 1px solid rgb(255 255 255 / 0.12);
  }
  /* A drop in the profile's mood colour, with Misty's highlight. */
  .avatar {
    flex: none;
    width: 48px;
    height: 48px;
    border-radius: 52% 48% 50% 50% / 48% 50% 50% 52%;
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.75) 0 8%, transparent 20%),
      radial-gradient(circle at 50% 55%, transparent 55%, rgb(255 255 255 / 0.3) 100%),
      oklch(0.7 0.12 var(--hue));
    box-shadow:
      inset 0 -2px 4px rgb(0 0 0 / 0.25),
      0 3px 8px rgb(0 0 0 / 0.25);
  }
  .who {
    flex: 1;
    min-width: 0;
  }
  .name {
    display: flex;
    align-items: center;
    min-height: 44px;
    font-size: var(--fs-2);
    font-weight: 650;
    color: var(--text);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 0 0.8rem;
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
    background: rgb(255 255 255 / 0.06);
    color: var(--text);
    font: inherit;
    font-size: var(--fs-0);
    text-decoration: none;
    cursor: pointer;
  }
  .close {
    flex: none;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.08);
    color: var(--text);
    cursor: pointer;
  }
  .close svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }

  section {
    margin-top: 1rem;
  }
  h3 {
    margin: 0 0 0.2rem 0.2rem;
    font-size: var(--fs-0);
    font-weight: 600;
    letter-spacing: 0.04em;
    color: var(--text-dim);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    min-height: 44px;
    padding: 0 0.6rem;
    border: 0;
    border-radius: 0.9rem;
    background: none;
    color: var(--text);
    font: inherit;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .item:hover,
  .item:focus-visible {
    background: rgb(255 255 255 / 0.08);
  }
  .item[aria-current='page'] {
    background: color-mix(in oklab, var(--tint) 22%, transparent);
  }
  /* A small drop tinted by its group. */
  .drop {
    flex: none;
    width: 16px;
    height: 16px;
    border-radius: 0 50% 50% 50%;
    transform: rotate(45deg);
    background:
      radial-gradient(circle at 35% 35%, rgb(255 255 255 / 0.7) 0 15%, transparent 35%),
      var(--tint);
  }
  .label {
    flex: 1;
  }
  .badge {
    min-width: 1.4rem;
    padding: 0 0.4rem;
    border-radius: 999px;
    background: var(--c-approach);
    color: var(--ink-0);
    font-size: var(--fs-0);
    font-weight: 700;
    text-align: center;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* The letter shows only where a keyboard is likely. */
  kbd {
    display: none;
    margin-left: 0.5rem;
    padding: 0 0.35rem;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 0.35rem;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--text-dim);
  }
  @media (pointer: fine) {
    kbd {
      display: inline;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .drawer {
      transition: none;
    }
  }
</style>
