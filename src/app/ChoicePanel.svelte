<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { orderChoices, type ChoiceOption } from './choice-order';
  import { currentLang, t } from './i18n.svelte';
  import GlassBead from './GlassBead.svelte';
  import ScrollThumb from './ScrollThumb.svelte';

  /**
   * The one choice from many (`.specify/design-rules.md`, Choice panel): a trigger pill and
   * the panel with a search pill and the list. `tap` confirms with a tap; `ring` marks the
   * row and confirms with the ring bead at its right end (several marks when `multiple`).
   */
  interface Props {
    label: string;
    options: readonly ChoiceOption[];
    /** The chosen ids; a single choice has one. */
    value: readonly string[];
    mode?: 'tap' | 'ring';
    multiple?: boolean;
    /** Shown in the trigger pill; without it the caller opens the panel with `open`. */
    summary?: string;
    searchLabel: string;
    onconfirm: (ids: string[]) => void;
    open?: boolean;
    /** Above the full-screen welcome. */
    raised?: boolean;
    testid?: string;
    /** Between the title and the search (a strength Scale). */
    before?: Snippet;
    /** A quiet action under the list that closes the panel ("Remove this place"). */
    secondary?: { label: string; onclick: () => void };
    /** The trigger shows only the value and the chevron; the label is its accessible name. */
    bare?: boolean;
  }
  let {
    label,
    options,
    value,
    mode = 'tap',
    multiple = false,
    summary,
    searchLabel,
    onconfirm,
    open = $bindable(false),
    raised = false,
    testid,
    before,
    secondary,
    bare = false,
  }: Props = $props();

  const ROW = 48;
  let query = $state('');
  let marked = $state<string[]>([]);
  /** The row the keyboard stands on and the row that carries the ring: `section:id`. */
  let active = $state('');
  let ringKey = $state('');
  let input: HTMLInputElement | undefined = $state();
  let list: HTMLElement | undefined = $state();
  let opener: HTMLElement | null = null;
  /** The visible area while the on-screen keyboard is up. */
  let view = $state({ top: 0, height: 0 });

  const rows = $derived(orderChoices(options, currentLang(), query));
  const flat = $derived([
    ...rows.preferred.map((o) => ({ key: `p:${o.id}`, o })),
    ...rows.all.map((o) => ({ key: `a:${o.id}`, o })),
  ]);

  const show = (): void => {
    open = true;
  };

  // The panel starts fresh each time it opens, by its trigger or by the caller setting `open`.
  let wasOpen = false;
  $effect(() => {
    if (open && !wasOpen) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      marked = [...untrack(() => value)];
      query = '';
      ringKey = '';
    }
    wasOpen = open;
  });

  function close(): void {
    open = false;
    if (opener?.isConnected) opener.focus();
  }

  function confirm(ids: string[]): void {
    close();
    onconfirm(ids);
  }

  function choose(key: string, id: string): void {
    active = key;
    if (mode === 'tap') return confirm([id]);
    if (multiple) marked = marked.includes(id) ? marked.filter((m) => m !== id) : [...marked, id];
    else marked = [id];
    ringKey = marked.includes(id) ? key : '';
  }

  function onkey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const at = flat.findIndex((r) => r.key === active);
      const next = Math.min(flat.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)));
      active = flat[next]?.key ?? '';
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const row = flat.find((r) => r.key === active);
      if (!row) return;
      if (mode === 'ring' && ringKey === row.key) confirm(marked);
      else choose(row.key, row.o.id);
    }
  }

  $effect(() => {
    // A new query puts the keyboard on its first row.
    void query;
    active = flat[0]?.key ?? '';
  });

  $effect(() => {
    if (!open) return;
    input?.focus();
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = (): void => {
      view = { top: vv.offsetTop, height: vv.height };
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => {
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
    };
  });

  $effect(() => {
    list?.querySelector(`[data-key="${CSS.escape(active)}"]`)?.scrollIntoView({ block: 'nearest' });
  });

  /** The panel lives on the body: the app root is a stacking context below the dock. */
  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && close()} />

{#if summary !== undefined}
  <button type="button" class="trigger" data-testid={testid} aria-haspopup="dialog" aria-label={bare ? `${label}: ${summary}` : undefined} onclick={show}>
    {#if !bare}<span class="name">{label}</span>{/if}
    <span class="value">{summary}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
  </button>
{/if}

{#if open}
  <div use:portal>
    <div class="scrim" class:raised onpointerdown={close} aria-hidden="true"></div>
    <div class="stage" class:raised style:top={view.height ? `${view.top}px` : undefined} style:height={view.height ? `${view.height}px` : undefined}>
      <div class="panel" role="dialog" aria-modal="true" aria-label={label} style:--row="{ROW}px">
        <div class="head">
          <h3>{label}</h3>
          <GlassBead label={t('choice.close')} onclick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </GlassBead>
        </div>
        {@render before?.()}
        <div class="search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
          <input
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls="choice-list"
            aria-activedescendant={active ? `choice-${active}` : undefined}
            aria-label={searchLabel}
            placeholder={searchLabel}
            autocomplete="off"
            bind:this={input}
            bind:value={query}
            onkeydown={onkey}
          />
          {#if query}
            <button type="button" class="clear" aria-label={t('choice.clear')} onclick={() => { query = ''; input?.focus(); }}>
              <span aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17" /></svg>
              </span>
            </button>
          {/if}
        </div>
        <ul id="choice-list" class="list" role="listbox" aria-label={label} aria-multiselectable={multiple} bind:this={list} data-own-thumb>
          {#if rows.preferred.length}
            <li role="presentation" class="caps">{t('choice.preferred')}</li>
          {/if}
          {#each flat as { key, o } (key)}
            {#if key === `a:${rows.all[0]?.id}` && rows.preferred.length && !o.group}
              <li role="presentation" class="caps">{t('choice.all')}</li>
            {/if}
            {#if o.group && key.startsWith('a:') && o.group !== rows.all[rows.all.indexOf(o) - 1]?.group}
              <li role="presentation" class="caps">{o.group}</li>
            {/if}
            <li role="presentation" class="item">
              <!-- The keyboard works on the search combobox (aria-activedescendant), not on the rows. -->
              <!-- svelte-ignore a11y_click_events_have_key_events -->
              <div
                id="choice-{key}"
                data-key={key}
                class="row"
                class:cursor={active === key}
                role="option"
                tabindex="-1"
                lang={o.lang}
                aria-selected={mode === 'tap' ? value.includes(o.id) : marked.includes(o.id)}
                onclick={() => choose(key, o.id)}
              >
                <span class="label">{o.label}</span>
                {#if o.hint}<span class="hint">{o.hint}</span>{/if}
              </div>
              {#if mode === 'ring' && ringKey === key}
                <span class="ring">
                  <GlassBead label={t('choice.confirm')} pressed data-testid="choice-ring" onclick={() => confirm(marked)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9" /></svg>
                  </GlassBead>
                </span>
              {/if}
            </li>
          {:else}
            <li role="presentation" class="empty">{t('choice.empty')}</li>
          {/each}
        </ul>
        {#if list}<ScrollThumb target={list} />{/if}
        {#if secondary}
          <button type="button" class="secondary" onclick={() => { close(); secondary.onclick(); }}>{secondary.label}</button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .trigger {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: var(--tap);
    padding: 0 var(--s-4);
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    cursor: pointer;
  }
  .name {
    font-weight: 600;
  }
  .value {
    margin-left: auto;
    color: var(--text-dim);
  }
  .trigger svg {
    width: 20px;
    height: 20px;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgb(0 0 0 / 0.45);
  }
  .scrim.raised {
    z-index: 90;
  }
  /* Follows the visual viewport (set inline while the keyboard is up); the panel sits at its bottom. */
  .stage {
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    height: 100dvh;
    z-index: 61;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    pointer-events: none;
  }
  .stage.raised {
    z-index: 91;
  }
  .panel {
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    width: 100%;
    height: min(88%, 560px);
    padding: var(--s-4) var(--space) calc(var(--s-4) + var(--safe-bottom));
    border-radius: var(--r-sheet) var(--r-sheet) 0 0;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: color-mix(in oklab, var(--ink-1) 88%, transparent);
    backdrop-filter: blur(18px) saturate(1.4);
    animation: rise var(--dur-base) var(--ease-out);
  }
  @keyframes rise {
    from {
      transform: translateY(2rem);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .panel {
      animation-name: fade;
    }
    @keyframes fade {
      from {
        opacity: 0;
      }
    }
  }
  @media (min-width: 900px) {
    .stage {
      align-items: center;
    }
    .panel {
      width: 32rem;
      height: min(88%, 520px);
      border-radius: var(--r-sheet);
    }
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h3 {
    margin: 0;
  }
  .search {
    position: relative;
    flex: none;
  }
  .search > svg {
    position: absolute;
    left: var(--s-4);
    top: 14px;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--text-dim);
    stroke-width: 2;
    stroke-linecap: round;
    pointer-events: none;
  }
  input {
    width: 100%;
    height: var(--tap);
    padding: 0 calc(var(--tap) - 4px) 0 calc(var(--s-4) + 28px);
    font: inherit;
    font-size: var(--fs-body);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    appearance: none;
  }
  input::placeholder {
    color: var(--text-dim);
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  .clear {
    position: absolute;
    right: 0;
    top: 0;
    width: var(--tap);
    height: var(--tap);
    padding: 0;
    display: grid;
    place-items: center;
    border: 0;
    background: none;
    color: var(--text);
    cursor: pointer;
  }
  .clear span {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
  }
  .clear svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    flex: 1;
    min-height: calc(var(--row) * 3);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .caps {
    padding: var(--s-2) var(--s-4) var(--s-1);
    font-size: var(--fs-meta);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .empty {
    padding: var(--s-4);
    color: var(--text-dim);
  }
  .item {
    position: relative;
  }
  .row {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: var(--row);
    padding: 0 var(--s-4);
    border-radius: 999px;
    color: var(--text);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .row .label {
    font-size: var(--fs-row);
  }
  .row .hint {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .row[aria-selected='true'] {
    color: var(--glass-ink);
    background: var(--glass-strong);
  }
  .row[aria-selected='true'] .hint {
    color: inherit;
    opacity: 0.7;
  }
  .row.cursor:not([aria-selected='true']) {
    background: var(--glass-fill-hover);
  }
  @media (hover: hover) and (pointer: fine) {
    .row:hover:not([aria-selected='true']) {
      background: var(--glass-fill-hover);
    }
  }
  /* The ring sits in the row's right end: a 48 px bead inside the 48 px row. */
  .ring {
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
  }
  .secondary {
    flex: none;
    min-height: var(--tap);
    padding: 0 var(--s-4);
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: none;
    cursor: pointer;
  }
  .trigger:focus-visible,
  .secondary:focus-visible,
  .clear:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
