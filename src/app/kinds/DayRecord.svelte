<script lang="ts">
  import { tick } from 'svelte';
  import { DAY_NOTE_MAX, DAY_VALUE_MAX, dayKeyOf, shiftDay, type DayArea } from '../../domain/day';
  import { composer, openDay } from '../composer-state.svelte';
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
</div>

<style>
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
