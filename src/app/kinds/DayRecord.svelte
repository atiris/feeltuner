<script lang="ts">
  import { tick } from 'svelte';
  import { DAY_NOTE_MAX, DAY_VALUE_MAX, dayKeyOf, shiftDay, type DayArea } from '../../domain/day';
  import { nextRow, rowsFor, type AnchorRow } from '../../domain/anchors';
  import { ANCHOR_ITEMS, ANCHOR_ITEM_MAX, ANCHOR_MAX } from '../../domain/entry';
  import { hasOverall } from '../../domain/day';
  import { ENV_CHIPS, toggleEnv } from '../../domain/compass';
  import SourceChips from '../SourceChips.svelte';
  import { composer, openDay } from '../composer-state.svelte';
  import { dock } from '../dock-state.svelte';
  import { featureOn } from '../profile-state.svelte';
  import { currentLang, t, type MessageKey } from '../i18n.svelte';

  /** The day record above Misty: a row of ten digits per area, a note bead each, and the date it rates. */
  interface Props {
    areas: readonly DayArea[];
  }
  let { areas }: Props = $props();

  const DIGITS = Array.from({ length: DAY_VALUE_MAX + 1 }, (_, i) => i);
  const msg = (key: string): string => t(key as MessageKey);
  const day = $derived(composer.day);
  const today = $derived(dayKeyOf(Date.now()));
  let root: HTMLElement | undefined = $state();

  const dateLabel = $derived.by(() => {
    if (day.key === today) return t('composer.day.today');
    if (day.key === shiftDay(today, -1)) return t('composer.day.yesterday');
    return new Date(`${day.key}T12:00`).toLocaleDateString(currentLang(), { weekday: 'short', day: 'numeric', month: 'long' });
  });

  const ratingOf = (area: DayArea) => day.ratings.find((r) => r.area === area);

  /** One tap sets the digit; tapping the set digit again clears the area. */
  function rate(area: DayArea, value: number): void {
    const rest = day.ratings.filter((r) => r.area !== area);
    const had = ratingOf(area);
    composer.day.ratings = had?.value === value ? rest : [...rest, { ...had, area, value }];
    if (had?.value === value && day.note === area) composer.day.note = null;
  }

  async function openNote(area: DayArea): Promise<void> {
    composer.day.note = day.note === area ? null : area;
    await tick();
    root?.querySelector<HTMLInputElement>('[data-role="day-note-input"]')?.focus();
  }

  function setNote(area: DayArea, note: string): void {
    composer.day.ratings = day.ratings.map((r) => (r.area === area ? { ...r, note } : r));
  }

  // ---- Anchor rows: one question at a time, each skippable with one tap.

  /** The rows this profile is asked; none while the feature is off. */
  const offered = $derived(featureOn('anchors') ? rowsFor(dock.kids) : []);
  /** The rows that are finished, skipped in this sitting or resting after repeated skips. */
  const settled = $derived<AnchorRow[]>([...day.done, ...day.skipped, ...day.resting]);
  /** Asked once the day has its overall digit, so the ratings stay the first thing. */
  const current = $derived(hasOverall(day.ratings) ? nextRow(offered, settled) : undefined);
  const kept = $derived(offered.filter((r) => textsOf(r).length > 0));
  let draft = $state('');

  const textsOf = (row: AnchorRow): string[] =>
    row === 'anchor' ? (day.anchor ? [day.anchor] : []) : row === 'wins' ? day.wins : day.gratitude;
  const maxOf = (row: AnchorRow): number => (row === 'anchor' ? ANCHOR_MAX : ANCHOR_ITEM_MAX);
  const questionOf = (row: AnchorRow): string => msg(`day.row.${row}${dock.kids ? '.kid' : ''}`);

  function setTexts(row: AnchorRow, texts: string[]): void {
    if (row === 'anchor') composer.day.anchor = texts[0] ?? '';
    else composer.day[row] = texts;
  }

  /** Keeps the draft as the row's text; the row is finished when it holds all it can. */
  function add(row: AnchorRow): void {
    const text = draft.trim();
    if (!text) return;
    const next = row === 'anchor' ? [text] : [...textsOf(row), text].slice(0, ANCHOR_ITEMS);
    setTexts(row, next);
    draft = '';
    if (row === 'anchor' || next.length >= ANCHOR_ITEMS) composer.day.done = [...day.done, row];
  }

  /** One tap: a row with texts is finished, an empty row counts as skipped. */
  function skip(row: AnchorRow): void {
    draft = '';
    if (textsOf(row).length) composer.day.done = [...day.done, row];
    else composer.day.skipped = [...day.skipped, row];
  }

  function remove(row: AnchorRow, at: number): void {
    setTexts(row, textsOf(row).filter((_, i) => i !== at));
    composer.day.done = day.done.filter((r) => r !== row);
  }
</script>

<div class="record" data-role="day-record" bind:this={root}>
  <div class="date">
    <button type="button" class="bead" data-role="day-back" aria-label={t('composer.day.earlier')} onclick={() => void openDay(shiftDay(day.key, -1))}>‹</button>
    <span data-role="day-date">{dateLabel}</span>
    <button type="button" class="bead" data-role="day-forward" aria-label={t('composer.day.later')} disabled={day.key >= today} onclick={() => void openDay(shiftDay(day.key, 1))}>›</button>
  </div>
  {#each areas as area (area)}
    {@const rating = ratingOf(area)}
    <div class="area" data-area={area}>
      <div class="head">
        <span class="name">{msg(`day.area.${area}`)}</span>
        <button
          type="button"
          class="note-bead"
          class:has={!!rating?.note}
          data-role="day-note"
          aria-label={`${t('composer.day.note')}: ${msg(`day.area.${area}`)}`}
          aria-expanded={day.note === area}
          disabled={!rating}
          onclick={() => void openNote(area)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18h4L19 8l-4-4L5 14v4z" /></svg>
        </button>
      </div>
      <div class="digits" role="radiogroup" aria-label={msg(`day.area.${area}`)}>
        {#each DIGITS as n (n)}
          <button
            type="button"
            role="radio"
            class="digit"
            aria-checked={rating?.value === n}
            aria-label={`${msg(`day.area.${area}`)} ${n}`}
            onclick={() => rate(area, n)}>{n}</button
          >
        {/each}
      </div>
      {#if day.note === area && rating}
        <input
          type="text"
          data-role="day-note-input"
          maxlength={DAY_NOTE_MAX}
          placeholder={t('composer.day.note.placeholder')}
          aria-label={`${t('composer.day.note')}: ${msg(`day.area.${area}`)}`}
          value={rating.note ?? ''}
          oninput={(e) => setNote(area, e.currentTarget.value)}
          onkeydown={(e) => e.key === 'Enter' && (composer.day.note = null)}
        />
      {/if}
    </div>
  {/each}
  {#if featureOn('sources')}<SourceChips bind:sources={composer.day.sources} />{/if}
  {#if featureOn('environment')}
    <div class="env" role="group" aria-label={t('env.title')} data-testid="env-chips">
      <span class="name">{t('env.title')}</span>
      <div class="env-row">
        {#each ENV_CHIPS as chip (chip)}
          {@const on = day.env.includes(chip)}
          <button
            type="button"
            class="env-chip"
            class:on
            aria-pressed={on}
            data-env={chip}
            onclick={() => (composer.day.env = toggleEnv(composer.day.env, chip))}>{msg(`env.${chip}`)}</button
          >
        {/each}
      </div>
    </div>
  {/if}
  {#if kept.length || current}
    <div class="anchors" data-role="day-anchors">
      {#each kept as row (row)}
        <div class="kept" data-row={row}>
          <span class="name">{msg(`day.row.${row}.name`)}</span>
          {#each textsOf(row) as text, i (i)}
            <span class="chip" data-role="anchor-text">
              {text}
              <button type="button" aria-label={`${t('day.row.remove')}: ${text}`} onclick={() => remove(row, i)}>×</button>
            </span>
          {/each}
        </div>
      {/each}
      {#if current}
        <label class="ask" data-row={current}>
          <span class="name" data-role="anchor-question">{questionOf(current)}</span>
          <input
            type="text"
            data-role="anchor-input"
            maxlength={maxOf(current)}
            bind:value={draft}
            onkeydown={(e) => e.key === 'Enter' && add(current)}
          />
        </label>
        <div class="buttons">
          <button type="button" class="pill" data-role="anchor-add" disabled={!draft.trim()} onclick={() => add(current)}>{t('day.row.add')}</button>
          <button type="button" class="pill" data-role="anchor-skip" onclick={() => skip(current)}>
            {t(textsOf(current).length ? 'day.row.done' : 'day.row.skip')}
          </button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .env {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    margin-top: 0.4rem;
  }
  .env .name {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .env-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .env-chip {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
    cursor: pointer;
  }
  .env-chip.on {
    color: var(--ink-0);
    background: var(--c-calm);
    border-color: transparent;
  }
  .env-chip:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .anchors {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-top: 0.4rem;
  }
  .kept,
  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }
  .ask {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.2rem 0.3rem 0.2rem 0.7rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: color-mix(in oklab, var(--ink-0) 55%, transparent);
  }
  .chip button {
    min-width: 2rem;
    min-height: 2rem;
    padding: 0;
    font: inherit;
    color: var(--text-dim);
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
  }
  .pill {
    min-height: 2.75rem;
    padding: 0 1.1rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 55%, transparent);
    cursor: pointer;
  }
  .pill:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .record {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    width: 100%;
    max-width: 26rem;
    margin-inline: auto;
  }
  .date {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
  }
  .date span {
    min-width: 9rem;
    text-align: center;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 1.3rem;
  }
  .name {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .digits {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 2px;
  }
  .bead,
  .digit,
  .note-bead {
    display: grid;
    place-items: center;
    padding: 0;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 50%;
    background: color-mix(in oklab, var(--ink-0) 55%, transparent);
    cursor: pointer;
  }
  .bead {
    width: 2.75rem;
    height: 2.75rem;
    font-size: 1.3rem;
  }
  .bead:disabled,
  .note-bead:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .digit {
    aspect-ratio: 1;
    min-height: 2rem;
    max-height: 2.6rem;
    margin-inline: auto;
    width: 100%;
    max-width: 2.6rem;
    font-variant-numeric: tabular-nums;
  }
  .digit[aria-checked='true'] {
    color: var(--ink-0);
    font-weight: 600;
    border-color: var(--c-calm);
    background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), var(--c-calm) 70%);
  }
  .note-bead {
    width: 2rem;
    height: 2rem;
    margin-block: -0.35rem;
    border-color: transparent;
    background: none;
    color: var(--text-dim);
  }
  .note-bead.has {
    color: var(--c-calm);
  }
  .note-bead svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linejoin: round;
  }
  input {
    min-height: 2.5rem;
    padding: 0 0.9rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 70%, transparent);
  }
  button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
