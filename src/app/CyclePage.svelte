<script lang="ts">
  import { onMount } from 'svelte';
  import { listCycleDays } from '../data/cycle';
  import {
    CYCLE_SYMPTOMS,
    FLOWS,
    OVULATION_SIGNS,
    cycleDay,
    cycleDayNumber,
    dayPhase,
    doctorReasons,
    estimateCycle,
    periodRuns,
    type CycleDay,
    type CycleSymptom,
    type DayPhase,
    type Flow,
    type OvulationSign,
  } from '../domain/cycle';
  import { dayKeyOf, shiftDay } from '../domain/day';
  import { getDb } from '../data/db';
  import { t, currentLang, type MessageKey } from './i18n.svelte';
  import ChipGroup from './ChipGroup.svelte';
  import NoteField from './NoteField.svelte';
  import { logCycleDay } from './record-log';
  import { activeId, isGuest } from './session.svelte';
  import { featureOn } from './profile-state.svelte';

  /** The cycle log: a month of days with the estimate, one day to log, the doctor line and the "more detail" card. */
  const msg = (key: string): string => t(key as MessageKey);
  const fill = (key: string, vars: Record<string, string | number>): string =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), msg(key));

  const today = dayKeyOf(Date.now());
  const MONDAY = '2024-01-01';

  let logged = $state<CycleDay[]>([]);
  let month = $state(today.slice(0, 7));
  let picked = $state(today);
  let period = $state(false);
  let flow = $state<Flow[]>([]);
  let symptoms = $state<CycleSymptom[]>([]);
  let ovulation = $state<OvulationSign[]>([]);
  let note = $state('');
  let saving = $state(false);
  let failed = $state(false);
  let loaded = $state(false);

  const runs = $derived(periodRuns(logged));
  // A prediction already in the past (logging stopped) is not shown.
  const estimate = $derived.by(() => {
    const est = estimateCycle(logged);
    return est && est.nextStart >= today ? est : null;
  });
  const periodDays = $derived(new Set(logged.filter((d) => d.period).map((d) => d.day)));
  const reasons = $derived(doctorReasons(logged, today));
  const allowed = $derived(featureOn('cycle') && !isGuest());
  const number = $derived(cycleDayNumber(runs, picked));

  const fmt = (key: string, o: Intl.DateTimeFormatOptions): string => new Date(`${key}T12:00`).toLocaleDateString(currentLang(), o);
  const short = (key: string): string => fmt(key, { day: 'numeric', month: 'long' });
  const monthName = $derived(fmt(`${month}-01`, { month: 'long', year: 'numeric' }));
  const weekdays = $derived(Array.from({ length: 7 }, (_, i) => fmt(shiftDay(MONDAY, i), { weekday: 'narrow' })));

  /** The cells of the month, Monday first: empty cells before the first day, then every date. */
  const cells = $derived.by(() => {
    const [y = 0, m = 1] = month.split('-').map(Number);
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const count = new Date(y, m, 0).getDate();
    return [...Array<string>(lead).fill(''), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  });

  const phaseOf = (key: string): DayPhase | null => dayPhase(key, periodDays, estimate);
  const moveMonth = (by: number): void => {
    const [y = 0, m = 1] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + by, 1);
    month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  /** Fills the form from the logged day, or empty. */
  function pick(key: string): void {
    picked = key;
    const d = logged.find((x) => x.day === key);
    period = d?.period ?? false;
    flow = d?.flow ? [d.flow] : [];
    symptoms = d ? [...d.symptoms] : [];
    ovulation = d?.ovulation ? [d.ovulation] : [];
    note = d?.note ?? '';
    failed = false;
  }

  async function load(): Promise<void> {
    logged = await listCycleDays(await getDb(), activeId()).catch(() => []);
    loaded = true;
    pick(picked);
  }

  onMount(() => void load());

  const one = <T extends string>(list: T[], id: T): T[] => (list.includes(id) ? [] : [id]);
  const toggle = <T extends string>(list: T[], id: T): T[] => (list.includes(id) ? list.filter((s) => s !== id) : [...list, id]);

  async function save(): Promise<void> {
    const entry = cycleDay(picked, { period, flow: flow[0], symptoms, ovulation: ovulation[0], note });
    if (!entry) return;
    saving = true;
    failed = false;
    try {
      await logCycleDay(entry);
      await load();
    } catch {
      failed = true;
    } finally {
      saving = false;
    }
  }
</script>

{#if !allowed}
  <p class="hint" data-testid="cycle-off">{t('cycle.off')}</p>
{:else}
  <div class="cycle-page" data-testid="cycle-page">
    <section class="glass-card block" data-testid="cycle-estimate">
      {#if estimate}
        <p class="line">{fill('cycle.estimate.next', { date: short(estimate.nextStart) })}</p>
        <p class="line">{fill('cycle.estimate.fertile', { from: short(estimate.fertileFrom), to: short(estimate.fertileTo) })}</p>
        <p class="hint">
          {fill('cycle.estimate.basis', { days: estimate.average })}{estimate.spread > 3 ? ` ${t('cycle.estimate.vary')}` : ''}
        </p>
      {:else}
        <p class="hint">{loaded ? t('cycle.estimate.none') : ''}</p>
      {/if}
      <p class="hint">{t('cycle.disclaimer')}</p>
    </section>

    <section class="glass-card block" aria-label={monthName}>
      <header class="monthbar">
        <button type="button" class="btn" aria-label={t('cycle.prev')} onclick={() => moveMonth(-1)}>‹</button>
        <h2 data-testid="cycle-month">{monthName}</h2>
        <button type="button" class="btn" aria-label={t('cycle.next')} onclick={() => moveMonth(1)}>›</button>
      </header>
      <div class="grid" role="grid">
        {#each weekdays as w, i (i)}<span class="wd" aria-hidden="true">{w}</span>{/each}
        {#each cells as key, i (i)}
          {#if key}
            {@const phase = phaseOf(key)}
            <button
              type="button"
              class="cell {phase ?? ''}"
              class:today={key === today}
              class:picked={key === picked}
              data-day={key}
              data-phase={phase ?? ''}
              aria-pressed={key === picked}
              aria-label={`${short(key)}${phase ? `, ${msg(`cycle.phase.${phase}`)}` : ''}`}
              onclick={() => pick(key)}>{Number(key.slice(8))}</button
            >
          {:else}<span></span>{/if}
        {/each}
      </div>
      <ul class="legend">
        {#each ['period', 'predicted', 'fertile'] as p (p)}
          <li><span class="swatch {p}"></span>{msg(`cycle.phase.${p}`)}</li>
        {/each}
      </ul>
    </section>

    <form class="glass-card block" data-testid="cycle-form" onsubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2>{short(picked)}{number ? ` · ${fill('cycle.dayNumber', { n: number })}` : ''}</h2>
      <label class="check">
        <input type="checkbox" data-testid="cycle-period" bind:checked={period} />
        <span>{t('cycle.period')}</span>
      </label>
      {#if period}
        <ChipGroup id="flow" title={t('cycle.flow')} options={FLOWS} chosen={flow} ontoggle={(id) => (flow = one(flow, id))} labelOf={(id) => msg(`cycle.flow.${id}`)} />
      {/if}
      <ChipGroup id="symptoms" title={t('cycle.symptoms')} options={CYCLE_SYMPTOMS} chosen={symptoms} ontoggle={(id) => (symptoms = toggle(symptoms, id))} labelOf={(id) => msg(`cycle.symptom.${id}`)} />
      <ChipGroup id="ovulation" title={t('cycle.ovulation')} options={OVULATION_SIGNS} chosen={ovulation} ontoggle={(id) => (ovulation = one(ovulation, id))} labelOf={(id) => msg(`cycle.ovulation.${id}`)} />
      <NoteField bind:value={note} label={t('cycle.note')} testid="cycle-note" />
      {#if failed}<p class="hint" role="alert">{t('cycle.error')}</p>{/if}
      <button type="submit" class="btn primary" data-testid="cycle-save" disabled={saving}>{t('cycle.save')}</button>
      <p class="hint">{t('cycle.sealed')}</p>
    </form>

    <section class="glass-card block" data-testid="cycle-doctor">
      {#each reasons as r (r)}<p class="line">{msg(`cycle.doctor.${r}`)}</p>{/each}
      <p class="hint">{t('cycle.doctor.try')}</p>
    </section>

    <section class="glass-card block" data-testid="cycle-more">
      <h2>{t('cycle.more.title')}</h2>
      <p class="hint">{t('cycle.more.body')}</p>
      <p class="hint">{t('cycle.scope')}</p>
    </section>
  </div>
{/if}

<style>
  .cycle-page {
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    width: 100%;
    max-width: 34rem;
    margin: 0 auto;
  }
  .block {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    padding: var(--s-4);
  }
  h2 {
    margin: 0;
    font-size: var(--fs-row);
    font-weight: 600;
  }
  h2::first-letter {
    text-transform: uppercase;
  }
  .line {
    margin: 0;
    font-size: var(--fs-row);
  }
  .hint {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .monthbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: var(--s-1);
  }
  .wd {
    text-align: center;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .cell {
    inline-size: 44px;
    block-size: 44px;
    justify-self: center;
    padding: 0;
    font: inherit;
    color: var(--text);
    background: none;
    border: 1px solid transparent;
    border-radius: 50%;
    cursor: pointer;
  }
  .cell.period,
  .swatch.period {
    background: oklch(0.6 0.16 20 / 0.55);
  }
  .cell.predicted,
  .swatch.predicted {
    background: none;
    border: 1px dashed oklch(0.7 0.14 20 / 0.9);
  }
  .cell.fertile,
  .swatch.fertile {
    background: oklch(0.72 0.12 190 / 0.35);
  }
  .cell.today {
    font-weight: 700;
    text-decoration: underline;
  }
  .cell.picked {
    border-color: var(--text);
  }
  .cell:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-3);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .legend li {
    display: flex;
    align-items: center;
    gap: var(--s-1);
  }
  .swatch {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1px solid transparent;
  }
  .check {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 44px;
  }
</style>
