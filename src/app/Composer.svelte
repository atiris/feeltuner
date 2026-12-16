<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { clampIntensity, moodOf, NOTE_MAX, type Entry } from '../domain/entry';
  import {
    canConfirm,
    entryParts,
    layerOf,
    parentDrop,
    pourable,
    type DropRef,
  } from '../domain/composer';
  import { arcSlots, LABEL_W } from './composer-math';
  import type { Point } from './dock-math';
  import {
    chooseArea,
    choosePlace,
    closeComposer,
    composer,
    composerGeometry,
    dropLab,
    mark,
    pourMarked,
  } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import { currentStage, field, gfx } from './stage.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { conceptLabel } from './concept-label';
  import { dotSize } from './drop-style';
  import { logEntry, type Logged } from './quick-log';
  import { blendCard } from '../domain/sandbox';
  import WhatNow from './WhatNow.svelte';
  import BodyMap from './BodyMap.svelte';
  import ShareAfter from './ShareAfter.svelte';
  import SearchPanel from './SearchPanel.svelte';
  import { news } from './people-news.svelte';
  import { REDUCED_MOTION } from '../gfx/tiers';

  /** Pool radii, CSS px: a family, a feeling, a faint correction; the marked one grows with its strength. */
  const R_SECTION = 19;
  const R_CHOICE = 16;
  const R_CORRECTION = 11;
  /** Vertical finger travel per strength step, and the travel before a press becomes a drag. */
  const STEP_PX = 22;
  const SLOP = 6;
  /** Most poured feelings that swirl inside Misty. */
  const STREAMS = 3;

  const audience = $derived(dock.kids ? 'kid' : 'adult');
  const geo = $derived(composerGeometry());
  /** Once a feeling is poured, the context drops join the ring. */
  const hasFeeling = $derived(canConfirm(composer.poured));
  const layer = $derived(
    layerOf(composer.marked, audience, undefined, {
      context: hasFeeling && !composer.sandbox,
      moreAreas: composer.moreAreas,
      found: composer.found,
    }),
  );

  interface Shown {
    ref: DropRef;
    faint: boolean;
    at: Point;
  }

  /** The arc: corrections at its two ends, the choices between; corrections give way when room runs out. */
  const shown = $derived.by((): Shown[] => {
    const { vw, vh, safe } = composer.screen;
    const half = Math.ceil(layer.corrections.length / 2);
    const choice = (ref: DropRef) => ({ ref, faint: false });
    const correction = (ref: DropRef) => ({ ref, faint: true });
    let list = [
      ...layer.corrections.slice(0, half).map(correction),
      ...layer.choices.map(choice),
      ...layer.corrections.slice(half).map(correction),
    ];
    let slots = arcSlots(list.length, geo, vw, vh, safe);
    if (slots.length < list.length) {
      list = layer.choices.map(choice);
      slots = arcSlots(list.length, geo, vw, vh, safe);
    }
    return list.slice(0, slots.length).map((d, i) => ({ ...d, at: slots[i]! }));
  });

  const keyOf = (ref: DropRef): string => `${ref.kind}:${ref.id}`;
  const msg = (key: string): string => t(key as MessageKey);
  const nameOf = (ref: DropRef): string => {
    switch (ref.kind) {
      case 'concept':
        return conceptLabel(ref.id);
      case 'body':
        return msg(`body.${ref.id}.label`);
      case 'context':
        return msg(`composer.ctx.${ref.id}`);
      case 'area':
        return msg(`area.${ref.id}`);
      case 'place':
        return msg(`composer.place.${ref.id}`);
      default:
        return msg(ref.id === 'body' ? 'ring.body.name' : `family.${ref.id}.name`);
    }
  };

  /** Whether a context drop already holds a choice: it is drawn with a ring. */
  function chosen(ref: DropRef): boolean {
    const c = composer.context;
    if (ref.kind === 'area') return c.areas.includes(ref.id);
    if (ref.kind === 'place') return c.place === ref.id;
    if (ref.kind === 'context') return (ref.id === 'body' && c.body.length > 0) || (ref.id === 'note' && !!c.note);
    return false;
  }

  /** The small chips under Misty: every choice made so far. */
  const chips = $derived.by((): string[] => {
    if (!hasFeeling || composer.after) return [];
    const c = composer.context;
    return [
      ...c.areas.map((a) => msg(`area.${a}`)),
      ...(c.place ? [msg(`composer.place.${c.place}`)] : []),
      ...(c.body.length ? [msg('composer.ctx.bodyCount').replace('{n}', String(c.body.length))] : []),
      ...(c.note ? [msg('composer.ctx.note')] : []),
    ];
  });
  const bodyHue = $derived(moodOf(entryParts(composer.poured).feelings)?.hue ?? 200);

  /** Sideways shift that keeps the label of a choice at `x` on the screen. */
  function labelShift(x: number): number {
    const { vw, safe } = composer.screen;
    const half = LABEL_W / 2;
    return Math.max(safe.left + 2 - (x - half), Math.min(0, vw - safe.right - 2 - (x + half)));
  }

  const markedR = $derived(dotSize(composer.intensity, 30, 60) / 2);
  const reduced = (): boolean => matchMedia(REDUCED_MOTION).matches;

  // ---- The pools: one field ball per shown drop, spilled from the marked drop, drained on change.

  /** Drop key -> field ball. */
  const balls = new Map<string, number>();
  /** Ball -> the radius it grows or drains to. */
  const radii = new Map<number, { r: number; drain: boolean }>();
  /** Poured drop key -> its small stream ball inside Misty. */
  const streams = new Map<string, number>();
  let raf = 0;
  let last = 0;

  function sync(): void {
    const want = new Map<string, { at: Point; r: number; faint: boolean; ref: DropRef }>();
    const marked = composer.after ? null : composer.marked;
    if (marked) want.set(keyOf(marked), { at: geo.marked, r: markedR, faint: false, ref: marked });
    if (!composer.after) {
      for (const s of shown)
        want.set(keyOf(s.ref), {
          at: s.at,
          r: s.faint ? R_CORRECTION : s.ref.kind === 'section' ? R_SECTION : R_CHOICE,
          faint: s.faint,
          ref: s.ref,
        });
    }
    // What leaves flows back into Misty as it drains.
    for (const [k, id] of balls) {
      if (want.has(k)) continue;
      balls.delete(k);
      field.setTarget(id, gfx.place.x, gfx.place.y);
      radii.set(id, { r: 0, drain: true });
    }
    const from = marked ? geo.marked : { x: gfx.place.x, y: gfx.place.y };
    for (const [k, w] of want) {
      let id = balls.get(k);
      if (id === undefined || !field.get(id)) {
        const added = field.add(from.x, from.y, 2, dropLab(w.ref), w.faint);
        if (added === null) continue;
        id = added;
        balls.set(k, id);
      }
      field.get(id)!.faint = w.faint;
      field.setTarget(id, w.at.x, w.at.y);
      radii.set(id, { r: w.r, drain: false });
    }
    syncStreams();
    wake();
  }

  /** The latest poured feelings swirl inside Misty as small pools. */
  function syncStreams(): void {
    const keep = composer.after ? [] : composer.poured.slice(-STREAMS);
    const keys = new Set(keep.map((p) => keyOf(p.ref)));
    for (const [k, id] of streams) {
      if (keys.has(k)) continue;
      streams.delete(k);
      field.remove(id);
    }
    for (const p of keep) {
      const k = keyOf(p.ref);
      if (streams.has(k)) continue;
      const id = field.add(gfx.place.x, gfx.place.y, geo.mistyR * 0.28, dropLab(p.ref));
      if (id !== null) streams.set(k, id);
    }
  }

  function placeStreams(now: number): void {
    const n = streams.size;
    const spin = reduced() ? 0 : now / 1400;
    let i = 0;
    for (const id of streams.values()) {
      const a = spin + (i++ * 2 * Math.PI) / n;
      const r = n > 1 ? geo.mistyR * 0.42 : 0;
      field.setTarget(id, gfx.place.x + r * Math.cos(a), gfx.place.y + r * Math.sin(a));
    }
  }

  function wake(): void {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function frame(now: number): void {
    raf = 0;
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    const k = 1 - Math.exp(-dt * 9);
    for (const [id, tw] of radii) {
      const b = field.get(id);
      if (!b) {
        radii.delete(id);
        continue;
      }
      b.r += (tw.r - b.r) * k;
      if (Math.abs(tw.r - b.r) < 0.25) {
        b.r = tw.r;
        radii.delete(id);
        if (tw.drain) field.remove(id);
      } else if (tw.drain && b.r < 1.5) {
        radii.delete(id);
        field.remove(id);
      }
    }
    placeStreams(now);
    currentStage()?.touchField();
    // The streams keep turning; otherwise the loop rests once every pool has its size.
    if (radii.size || (streams.size > 1 && !reduced())) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  $effect(() => {
    void [shown, composer.marked, markedR, composer.poured, composer.after, geo];
    untrack(sync);
  });

  onMount(() => {
    void focusFirst();
    window.visualViewport?.addEventListener('resize', trackKeyboard);
    return () => {
      window.visualViewport?.removeEventListener('resize', trackKeyboard);
      cancelAnimationFrame(raf);
      for (const id of [...balls.values(), ...streams.values(), ...radii.keys()]) field.remove(id);
      currentStage()?.touchField();
    };
  });

  // ---- Focus and keys.

  let root: HTMLElement | undefined = $state();

  /** The open panel first (the composer may open straight into search), else the marked drop or the first choice. */
  async function focusFirst(): Promise<void> {
    await tick();
    const panel = composer.panel ? root?.querySelector<HTMLElement>('.panel button') : null;
    (panel ?? root?.querySelector<HTMLElement>('[data-role="marked"], [data-role="choice"]'))?.focus();
  }

  function buttons(): HTMLButtonElement[] {
    return [...(root?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])].filter(
      (b) => !b.closest('.after'),
    );
  }

  function keys(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (composer.panel) closePanel();
      else closeComposer();
      return;
    }
    if (composer.after || composer.panel || !e.key.startsWith('Arrow')) return;
    const el = document.activeElement as HTMLElement | null;
    if (el?.dataset.role === 'marked' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      composer.intensity = clampIntensity(composer.intensity + (e.key === 'ArrowUp' ? 1 : -1));
      return;
    }
    const list = buttons();
    const at = list.indexOf(el as HTMLButtonElement);
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    e.preventDefault();
    list[(at + step + list.length) % list.length]?.focus();
  }

  // ---- Taps.

  function pick(ref: DropRef): void {
    if (ref.kind === 'area') chooseArea(ref.id);
    else if (ref.kind === 'place') choosePlace(ref.id);
    else if (ref.kind === 'context' && ref.id === 'more') composer.moreAreas = true;
    else if (ref.kind === 'context' && (ref.id === 'body' || ref.id === 'note')) {
      composer.panel = ref.id;
      void tick().then(() => root?.querySelector<HTMLElement>('.panel input, .panel button')?.focus());
      return;
    } else mark(ref);
    void focusFirst();
  }

  function closePanel(): void {
    composer.panel = null;
    void focusFirst();
  }

  /** Keeps the note bar above the on-screen keyboard. */
  let keyboard = $state(0);
  function trackKeyboard(): void {
    const vv = window.visualViewport;
    keyboard = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
  }

  function openSearch(): void {
    composer.search = composer.filter.length ? 'filter' : 'questions';
    composer.panel = 'search';
    void tick().then(() => root?.querySelector<HTMLElement>('.panel button')?.focus());
  }

  function back(): void {
    const marked = composer.marked;
    if (!marked) return;
    // A found feeling goes back to the found drops, not up to its family.
    mark(marked.kind === 'concept' && composer.found.includes(marked.id) ? null : parentDrop(marked, audience));
    void focusFirst();
  }

  /** Strength drag on the marked drop; a press that does not move is a tap and pours it. */
  let press: { y: number; from: number; moved: boolean } | null = null;
  let dragged = false;
  let dragging = $state(false);

  function down(e: PointerEvent): void {
    if (e.button !== 0 || !pourable(composer.marked)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    press = { y: e.clientY, from: composer.intensity, moved: false };
    dragged = false;
  }

  function move(e: PointerEvent): void {
    if (!press) return;
    const dy = press.y - e.clientY;
    if (!press.moved && Math.abs(dy) > SLOP) press.moved = dragging = true;
    if (press.moved) composer.intensity = clampIntensity(press.from + dy / STEP_PX);
  }

  function up(): void {
    if (!press) return;
    dragged = press.moved;
    press = null;
    dragging = false;
  }

  function tapMarked(): void {
    if (dragged) {
      dragged = false;
      return;
    }
    if (pourMarked()) void focusFirst();
  }

  /** A tap on bare water ripples it. */
  function water(e: PointerEvent): void {
    if (e.target === e.currentTarget) currentStage()?.spill(e.clientX, e.clientY);
  }

  // ---- Save.

  let confirmEl: HTMLButtonElement | undefined = $state();
  let saving = false;
  let error = $state(false);
  let logged = $state<Logged | null>(null);

  async function confirm(): Promise<void> {
    if (saving || !canConfirm(composer.poured) || !confirmEl) return;
    if (composer.sandbox) {
      composer.panel = 'meaning';
      void tick().then(() => root?.querySelector<HTMLElement>('.panel button')?.focus());
      return;
    }
    saving = true;
    error = false;
    const { feelings, bodyStates } = entryParts(composer.poured);
    const c = $state.snapshot(composer.context);
    const note = c.note.trim();
    try {
      logged = await logEntry(
        feelings,
        bodyStates,
        confirmEl,
        {
          undoing: (entry) => {
            if (logged?.entry.id === entry.id) closeComposer();
          },
        },
        { areas: c.areas, ...(c.place ? { place: c.place } : {}), body: c.body, ...(note ? { note } : {}) },
      );
      // Someone to share with: one last step; otherwise the entry is done.
      if (news.peers === 0 || dock.kids) {
        closeComposer();
        return;
      }
      composer.after = true;
      composer.marked = null;
      // The confirm button is gone: keep focus in the dialog so Escape still closes it.
      await tick();
      root?.focus();
    } catch {
      error = true;
    } finally {
      saving = false;
    }
  }

  const poured = $derived(composer.poured.map((p) => nameOf(p.ref)).join(', '));

  // ---- Sandbox: what the poured feelings mean; nothing is saved.

  const pouredConcepts = $derived([
    ...new Set(composer.poured.flatMap((p) => (p.ref.kind === 'concept' ? [p.ref.id] : []))),
  ]);
  const blends = $derived(blendCard(pouredConcepts).curated);
  let whatNow = $state(false);

  /** Starts the sandbox over with an empty Misty. */
  function empty(): void {
    composer.poured = [];
    composer.panel = null;
    mark(null);
    void focusFirst();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="composer"
  role="dialog"
  aria-modal="true"
  aria-label={t('composer.label')}
  aria-describedby="composer-hint"
  tabindex="-1"
  bind:this={root}
  onkeydown={keys}
  onpointerdown={water}
>
  <p class="sr-only" id="composer-hint">{t('composer.hint')}</p>

  {#if logged && composer.after}
    <div class="after">
      {#key logged.entry.id}
        <ShareAfter entry={logged.entry} onsaved={(e: Entry) => logged && (logged = { ...logged, entry: e })} ondone={closeComposer} />
      {/key}
    </div>
  {:else}
    {#each shown as s (keyOf(s.ref))}
      <button
        type="button"
        class="drop"
        class:faint={s.faint}
        class:chosen={chosen(s.ref)}
        aria-pressed={s.ref.kind === 'area' || s.ref.kind === 'place' ? chosen(s.ref) : undefined}
        data-role={s.faint ? 'correction' : 'choice'}
        data-drop={keyOf(s.ref)}
        style:--x="{s.at.x}px"
        style:--y="{s.at.y}px"
        style:--shift="{labelShift(s.at.x)}px"
        onclick={() => pick(s.ref)}
      >
        <span class="name">{nameOf(s.ref)}</span>
      </button>
    {/each}

    {#if composer.marked}
      <button
        type="button"
        class="drop marked"
        class:dragging
        data-role="marked"
        data-drop={keyOf(composer.marked)}
        aria-label={pourable(composer.marked)
          ? `${nameOf(composer.marked)}, ${t('composer.strength').replace('{n}', String(composer.intensity))}`
          : nameOf(composer.marked)}
        style:--x="{geo.marked.x}px"
        style:--y="{geo.marked.y}px"
        style:--r="{markedR}px"
        onpointerdown={down}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
        onclick={tapMarked}
      >
        <span class="name" aria-hidden="true">{nameOf(composer.marked)}{#if dragging}<b>{composer.intensity}/5</b>{/if}</span>
      </button>
    {/if}

    <button
      type="button"
      class="control"
      data-role="back"
      aria-label={t('composer.back')}
      disabled={!composer.marked}
      style:--x="{geo.back.x}px"
      style:--y="{geo.back.y}px"
      onclick={back}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6" /></svg>
    </button>
    <button
      type="button"
      class="control"
      data-role="cancel"
      aria-label={t('composer.cancel')}
      style:--x="{geo.cancel.x}px"
      style:--y="{geo.cancel.y}px"
      onclick={closeComposer}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
    </button>
    <button
      type="button"
      class="control confirm"
      data-role="confirm"
      aria-label={t(composer.sandbox ? 'composer.meaning.show' : 'composer.confirm')}
      disabled={!canConfirm(composer.poured)}
      bind:this={confirmEl}
      style:--x="{geo.confirm.x}px"
      style:--y="{geo.confirm.y}px"
      onclick={() => void confirm()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </button>

    <button
      type="button"
      class="control"
      data-role="search"
      aria-label={t('composer.search')}
      style:--x="{geo.search.x}px"
      style:--y="{geo.search.y}px"
      onclick={openSearch}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="M15 15l5 5" /></svg>
    </button>

    {#if chips.length}
      <ul
        class="chips"
        data-role="chips"
        style:--x="{Math.min(Math.max(geo.misty.x, composer.screen.safe.left + 80), composer.screen.vw - composer.screen.safe.right - 80)}px"
        style:--y="{geo.misty.y - geo.mistyR - 8}px"
      >
        {#each chips as chip (chip)}<li>{chip}</li>{/each}
      </ul>
    {/if}

    {#if composer.sandbox}<p class="tag" data-role="sandbox-tag">{t('composer.sandbox')}</p>{/if}

    {#if composer.panel === 'search'}
      <SearchPanel mode={composer.search} onclose={closePanel} />
    {:else if composer.panel === 'meaning'}
      <div class="panel meaning" role="group" aria-label={t('composer.meaning')} data-role="meaning">
        {#each pouredConcepts as id (id)}
          <p class="gloss"><b>{conceptLabel(id)}:</b> {msg(`concept.${id}.gloss`)}</p>
        {/each}
        {#each blends as b (b.id)}
          <div class="blend" data-role="blend">
            <h3>{msg(`blend.${b.id}.name`)}</h3>
            <p>{msg(`blend.${b.id}.meaning`)}</p>
          </div>
        {/each}
        {#if pouredConcepts.length > 1 && !blends.length}<p class="gloss">{t('composer.meaning.together')}</p>{/if}
        <div class="row">
          {#if pouredConcepts.length}
            <button type="button" class="done" data-role="what-now" onclick={() => (whatNow = true)}>{t('composer.meaning.whatnow')}</button>
          {/if}
          <button type="button" class="done" data-role="empty" onclick={empty}>{t('composer.meaning.empty')}</button>
          <button type="button" class="done" data-role="panel-done" onclick={closePanel}>{t('composer.meaning.back')}</button>
        </div>
      </div>
      {#if whatNow}<WhatNow concepts={pouredConcepts} onclose={() => (whatNow = false)} />{/if}
    {:else if composer.panel === 'body'}
      <div class="panel body" role="group" aria-label={t('composer.body.label')}>
        <BodyMap
          marks={composer.context.body}
          hue={bodyHue}
          kid={dock.kids}
          onchange={(m) => (composer.context.body = m)}
        />
        <button type="button" class="done" data-role="panel-done" onclick={closePanel}>{t('composer.body.done')}</button>
      </div>
    {:else if composer.panel === 'note'}
      <form
        class="panel note"
        style:--kb="{keyboard}px"
        onsubmit={(e) => {
          e.preventDefault();
          closePanel();
        }}
      >
        <input
          type="text"
          data-role="note-input"
          maxlength={NOTE_MAX}
          placeholder={t('composer.note.placeholder')}
          aria-label={t('composer.note.label')}
          bind:value={composer.context.note}
        />
        <button type="submit" class="control inline" data-role="note-done" aria-label={t('composer.note.done')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </button>
      </form>
    {/if}

    {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
    <p class="sr-only" aria-live="polite">{poured ? `${t('composer.poured')}: ${poured}` : ''}</p>
  {/if}
</div>

<style>
  .composer {
    position: fixed;
    inset: 0;
    z-index: 4;
    outline: none;
    touch-action: none;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* A clear 44 px target over its pool; the pool itself is drawn by the field. */
  .drop,
  .control {
    position: absolute;
    left: 0;
    top: 0;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text);
    font: inherit;
    transform: translate(calc(var(--x) - 22px), calc(var(--y) - 22px));
    transition: transform var(--dur-base) var(--ease-spring);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .drop:focus-visible,
  .control:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }
  .marked {
    touch-action: none;
    user-select: none;
  }
  .marked:focus-visible {
    outline-offset: calc(var(--r) - 18px);
  }
  .name {
    position: absolute;
    top: calc(100% + 1px);
    left: 50%;
    width: 84px;
    margin-left: calc(-42px + var(--shift, 0px));
    /* Capped: the arc geometry keeps two lines of this size in an 84 px label. */
    font-size: min(0.78rem, 12.5px);
    line-height: 1.15;
    text-align: center;
    letter-spacing: -0.01em;
    /* A dark halo keeps the label legible over any pool colour. */
    text-shadow:
      0 0 3px var(--ink-0),
      0 0 6px var(--ink-0),
      0 1px 2px var(--ink-0);
    hyphens: auto;
    pointer-events: none;
  }
  .faint .name {
    color: var(--text-dim);
  }
  .marked .name {
    top: calc(50% + var(--r) + 4px);
    width: 120px;
    margin-left: -60px;
    font-size: var(--fs-0);
    font-weight: 600;
  }
  .marked .name b {
    display: block;
    font-weight: 500;
    color: var(--text-dim);
    font-variant-numeric: tabular-nums;
  }
  /* The controls are glass beads: no color of their own. */
  .control {
    display: grid;
    place-items: center;
    border: 1px solid rgb(255 255 255 / 0.3);
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.35) 0 9%, transparent 24%),
      color-mix(in oklab, var(--ink-0) 55%, transparent);
  }
  .control:disabled {
    opacity: 0.35;
    cursor: default;
  }
  /* A chosen choice keeps a ring, so a toggled area or place can be told from the rest. */
  .chosen::before {
    content: '';
    position: absolute;
    inset: 3px;
    border-radius: 50%;
    border: 2px solid var(--text);
  }
  .chips {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem;
    width: 160px;
    margin: 0;
    padding: 0;
    list-style: none;
    transform: translate(calc(var(--x) - 80px), calc(var(--y) - 100%));
    pointer-events: none;
  }
  .chips li {
    padding: 0.1rem 0.5rem;
    font-size: 0.72rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 70%, transparent);
    border: 1px solid rgb(255 255 255 / 0.25);
  }
  .panel {
    position: absolute;
    z-index: 2;
    display: flex;
    touch-action: auto;
    background: color-mix(in oklab, var(--ink-0) 88%, transparent);
  }
  .panel.body {
    inset: 0;
    flex-direction: column;
    gap: 0.75rem;
    padding: calc(var(--safe-top) + var(--space)) calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + var(--space))
      calc(var(--safe-left) + var(--space));
    overflow-y: auto;
  }
  .done {
    align-self: center;
    min-height: 2.75rem;
    padding: 0 1.4rem;
    font: inherit;
    color: var(--ink-0);
    border: 0;
    border-radius: 999px;
    background: var(--text);
    cursor: pointer;
  }
  .tag {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--safe-top) + 0.5rem);
    margin: 0;
    font-size: var(--fs-0);
    text-align: center;
    color: var(--text-dim);
    pointer-events: none;
  }
  .panel.meaning {
    inset: 0;
    background: color-mix(in oklab, var(--ink-0) 97%, transparent);
    flex-direction: column;
    gap: 0.6rem;
    padding: calc(var(--safe-top) + 2.5rem) calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + var(--space))
      calc(var(--safe-left) + var(--space));
    overflow-y: auto;
  }
  .panel.meaning > :global(*) {
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
  }
  .panel.meaning p,
  .panel.meaning h3 {
    margin: 0;
  }
  .meaning .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    justify-content: center;
  }
  .panel.note {
    left: 0;
    right: 0;
    bottom: var(--kb, 0px);
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + 0.75rem) calc(var(--safe-left) + var(--space));
  }
  .panel input {
    flex: 1;
    min-width: 0;
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: transparent;
  }
  .control.inline {
    position: static;
    flex: none;
    transform: none;
    color: var(--c-calm);
    border-color: var(--c-calm);
  }
  .confirm:not(:disabled) {
    border-color: var(--c-calm);
    color: var(--c-calm);
  }
  .control svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .error {
    position: absolute;
    left: var(--space);
    right: var(--space);
    top: calc(var(--safe-top) + var(--space));
    margin: 0;
    color: var(--c-threat);
    text-align: center;
  }
  .after {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    padding: calc(var(--safe-top) + var(--space)) calc(var(--safe-right) + var(--space)) 9rem
      calc(var(--safe-left) + var(--space));
    background: color-mix(in oklab, var(--ink-0) 82%, transparent);
    touch-action: auto;
  }
  .after > :global(*) {
    max-width: 44rem;
    margin-inline: auto;
  }
  @media (prefers-reduced-motion: reduce) {
    .drop,
    .control {
      transition: none;
    }
  }
</style>
