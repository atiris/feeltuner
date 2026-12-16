<script lang="ts">
  import { saveRewarded } from './reward-state.svelte';
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { activeId, defaultShare } from './session.svelte';
  import { listEntries, setEntryDeleted } from '../data/entries';
  import { INTENSITY_DEFAULT, clampIntensity, moodOf, type Entry } from '../domain/entry';
  import { searchConcepts, suggestConcepts } from '../domain/journal';
  import { model } from '../domain/model';
  import { dock } from './dock-state.svelte';
  import AreaAfter from './AreaAfter.svelte';
  import BodyAfter from './BodyAfter.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import Jar from './Jar.svelte';
  import { dotSize } from './drop-style';
  import DropDot from './DropDot.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { pourIntoDrop } from './stage.svelte';
  import { showToast } from './toast-state.svelte';

  /** Vertical finger travel per intensity step, and the travel before a press becomes a drag. */
  const STEP_PX = 22;
  const SLOP = 6;
  const SEARCH_LIMIT = 12;

  const msg = (key: string): string => t(key as MessageKey);
  const audience = dock.kids ? 'kid' : 'adult';

  /** Kid mode: the eight core faces instead of a search. */
  const faces = model.concepts.filter((c) => c.level === 'core').slice(0, 8);
  let saved = $state(0);
  let query = $state('');
  let searchEl: HTMLInputElement | undefined = $state();
  let usual = $state<string[]>([]);
  let error = $state(false);
  /** The entry just logged, waiting for its optional body marks. */
  let after = $state<{ entry: Entry; hue: number } | null>(null);
  /** The optional steps after a save: body marks, then life areas. */
  let step = $state<'body' | 'area'>('body');
  /** The tile under a finger and the strength it would be logged at. */
  let drag = $state<{ id: string; intensity: number } | null>(null);
  let press: { id: string; y: number; moved: boolean } | null = null;

  const shown = $derived(
    query.trim() ? searchConcepts(query, audience, (k) => msg(k)).slice(0, SEARCH_LIMIT) : usual,
  );

  /** Whether the profile has logged anything: "your usual" is only true then. */
  let hasHistory = $state(false);

  async function loadUsual(): Promise<void> {
    try {
      const entries = await listEntries(await getDb(), activeId());
      hasHistory = entries.length > 0;
      usual = suggestConcepts(entries, audience);
    } catch {
      usual = suggestConcepts([], audience);
    }
  }

  onMount(() => void loadUsual());

  function finishAfter(): void {
    after = null;
    void loadUsual();
  }

  async function log(conceptId: string, intensity: number, from: Element): Promise<void> {
    const at = from.getBoundingClientRect();
    const entry: Entry = {
      id: crypto.randomUUID(),
      profileId: activeId(),
      time: Date.now(),
      feelings: [{ conceptId, intensity }],
      bodyStates: [],
      body: [],
      tag: '',
      note: '',
      shareLevel: defaultShare(),
    };
    error = false;
    try {
      const mood = moodOf(entry.feelings)!;
      const db = await getDb();
      await saveRewarded(db, entry, mood);
      dock.mood = mood;
      pourIntoDrop(at, conceptId);
      saved += 1;
      step = 'body';
      after = { entry, hue: mood.hue };
      showToast({
        message: `${t('log.logged')}: ${msg(`concept.${conceptId}.label`)}`,
        undo: {
          label: t('toast.undo'),
          run: async () => {
            // A body mark written after the undo would bring the entry back.
            if (after?.entry.id === entry.id) after = null;
            dock.mood = await setEntryDeleted(db, entry.id, true);
            saved += 1;
          },
        },
      });
    } catch {
      error = true;
    }
  }

  function down(e: PointerEvent, id: string): void {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    press = { id, y: e.clientY, moved: false };
  }

  function move(e: PointerEvent): void {
    if (!press) return;
    const dy = press.y - e.clientY;
    if (!press.moved && Math.abs(dy) > SLOP) press.moved = true;
    if (press.moved) drag = { id: press.id, intensity: clampIntensity(INTENSITY_DEFAULT + dy / STEP_PX) };
  }

  function up(e: PointerEvent): void {
    if (!press) return;
    const id = press.id;
    const intensity = drag?.intensity ?? INTENSITY_DEFAULT;
    press = null;
    drag = null;
    // A finger lifted off the tile (a cancelled gesture) logs nothing.
    if (e.type === 'pointerup') void log(id, intensity, e.currentTarget as Element);
  }

  /** Keyboard activation; a pointer press is handled on release. */
  function key(e: MouseEvent, id: string): void {
    if (e.detail === 0) void log(id, INTENSITY_DEFAULT, e.currentTarget as Element);
  }
</script>

<div class="quick">
  {#if after}
    {#key after.entry.id}
      {#if step === 'body'}
        <BodyAfter entry={after.entry} hue={after.hue} kid={dock.kids} onsaved={(e) => (after = after && { ...after, entry: e })} ondone={() => (step = 'area')} />
      {:else}
        <AreaAfter entry={after.entry} kid={dock.kids} onsaved={(e) => (after = after && { ...after, entry: e })} ondone={finishAfter} />
      {/if}
    {/key}
  {:else if dock.kids}
    <h3>{t('kid.ask')}</h3>
    {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
    <ul class="faces" data-testid="kid-faces">
      {#each faces as c (c.id)}
        <li>
          <button type="button" class="face" data-concept={c.id} onclick={(e) => log(c.id, INTENSITY_DEFAULT, e.currentTarget)}>
            <FaceDrop concept={c.id} size={72} />
            <span class="name">{msg(`concept.${c.id}.label`)}</span>
          </button>
        </li>
      {/each}
    </ul>
    <Jar version={saved} />
  {:else}
  <label class="search">
    <span>{t('log.search.label')}</span>
    <input type="search" bind:this={searchEl} bind:value={query} placeholder={t('log.search.placeholder')} autocomplete="off" />
  </label>
  <p class="hint">{t('log.hint')}</p>
  <h3>{query.trim() ? t('log.matches') : t(hasHistory ? 'log.usual' : 'log.start')}</h3>
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  {#if shown.length}
    <ul class="tiles">
      {#each shown as id (id)}
        {@const level = drag?.id === id ? drag.intensity : INTENSITY_DEFAULT}
        <li>
          <button
            type="button"
            class="tile"
            class:dragging={drag?.id === id}
            data-concept={id}
            onpointerdown={(e) => down(e, id)}
            onpointermove={move}
            onpointerup={up}
            onpointercancel={up}
            onclick={(e) => key(e, id)}
          >
            <span class="well"><DropDot concepts={[id]} size={dotSize(level, 34, 66)} /></span>
            <span class="name">{msg(`concept.${id}.label`)}</span>
            <span class="level" aria-hidden={drag?.id !== id}>{drag?.id === id ? `${level}/5` : ''}</span>
          </button>
        </li>
      {/each}
      {#if !query.trim()}
        <li>
          <button type="button" class="tile more" onclick={() => searchEl?.focus()}>
            <span class="well" aria-hidden="true">+</span>
            <span class="name">{t('log.more')}</span>
            <span class="level"></span>
          </button>
        </li>
      {/if}
    </ul>
  {:else}
    <p class="none">{t('log.none')}</p>
  {/if}
  {/if}
</div>

<style>
  .quick {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-width: 44rem;
  }
  .search {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  input {
    font: inherit;
    color: var(--text);
    padding: 0.7rem 0.9rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .hint,
  .none {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  h3 {
    margin: 0.4rem 0 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  .tiles {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5.6rem, 1fr));
    gap: 0.5rem;
  }
  .tile {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 0.5rem 0;
    font: inherit;
    color: var(--text);
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(255 255 255 / 0.05);
    cursor: pointer;
    touch-action: none;
    user-select: none;
  }
  .faces {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.6rem;
  }
  .face {
    width: 100%;
    min-height: 8.4rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    font: inherit;
    font-size: var(--fs-1);
    color: var(--text);
    border-radius: 1.6rem;
    border: 1px solid rgb(255 255 255 / 0.18);
    background: rgb(255 255 255 / 0.06);
    cursor: pointer;
  }
  .tile.dragging {
    border-color: rgb(255 255 255 / 0.4);
    background: rgb(255 255 255 / 0.1);
  }
  .more .well {
    font-size: var(--fs-3);
    color: var(--text-dim);
  }
  .well {
    display: grid;
    place-items: center;
    width: 4.2rem;
    height: 4.2rem;
  }
  .name {
    font-size: var(--fs-0);
    text-align: center;
    letter-spacing: -0.015em;
    hyphens: auto;
  }
  .level {
    min-height: 1.1em;
    font-size: var(--fs-0);
    color: var(--text-dim);
    font-variant-numeric: tabular-nums;
  }
</style>
