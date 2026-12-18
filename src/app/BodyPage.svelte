<script lang="ts">
  import { BODY_MARKS_MAX, STRENGTH_MAX, newMark, type BodyMark, type BodyRegion } from '../domain/body';
  import { spotRegion } from '../domain/body-spots';
  import { bodyLogged, emptyBodyLog } from '../domain/composer';
  import { NOTE_MAX, SLEEP_HOURS_MAX } from '../domain/entry';
  import { conceptColor, model } from '../domain/model';
  import { idName, spotName, WHOLE } from './body-names';
  import BodyMarker, { figureMarks } from './BodyMarker.svelte';
  import ChipGroup from './ChipGroup.svelte';
  import BodySpotPanel from './BodySpotPanel.svelte';
  import { FIGURE_X, HEAD_TOP, KNEE_Y, VIEW_H, VIEW_W } from './body-spots-geometry';
  import GlassBead from './GlassBead.svelte';
  import { conceptLabel } from './concept-label';
  import { dock } from './dock-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { logBody } from './record-log';
  import { leavePage } from './router.svelte';
  import Scale from './Scale.svelte';

  /** The body page: where it is felt, how it feels, energy, sleep, state and a note, saved as one body record. */
  const msg = (key: string): string => t(key as MessageKey);
  const fill = (key: string, vars: Record<string, string | number>): string =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), msg(key));

  let log = $state(emptyBodyLog());
  /** The place whose panel is open (a spot value or `whole`). */
  let editing = $state('');
  let panel = $state(false);
  let saving = $state(false);
  let failed = $state(false);

  const keyOf = (m: BodyMark): string => m.spot ?? WHOLE;
  const markAt = (key: string): BodyMark | undefined => log.marks.find((m) => keyOf(m) === key);
  const full = $derived(log.marks.length >= BODY_MARKS_MAX);

  /** The five words of a scale, first to last. */
  const levelWords = (scale: 'energy' | 'sleepQuality'): string[] => [1, 2, 3, 4, 5].map((n) => msg(`bodypage.${scale}.${n}`));

  /** "Moderately · 3/5". */
  const strengthText = (n: number): string => `${msg(`bodypage.strength.${n}`)} · ${n}/${STRENGTH_MAX}`;

  const hueOf = (conceptId: string): number | null => {
    const c = model.concepts.find((k) => k.id === conceptId);
    return c ? conceptColor(model, c).h : null;
  };

  /** Multi-mark mode: taps toggle places without a panel; `batch` holds the places marked in it. */
  let multi = $state(false);
  let batch = $state<string[]>([]);

  const stopMulti = (): void => {
    multi = false;
    batch = [];
  };

  /** A tap on a place: an unmarked place gets a mark (strength 3) at once, then its panel opens. */
  function pick(spot: string): void {
    if (multi) {
      if (markAt(spot)) {
        log.marks = log.marks.filter((m) => keyOf(m) !== spot);
        batch = batch.filter((k) => k !== spot);
      } else if (!full) {
        log.marks = [...log.marks, newMark(spotRegion(spot) ?? 'whole', spot)];
        batch = [...batch, spot];
      }
      return;
    }
    if (!markAt(spot)) {
      if (full) return;
      const region: BodyRegion = spot === WHOLE ? 'whole' : (spotRegion(spot) ?? 'whole');
      log.marks = [...log.marks, newMark(region, spot === WHOLE ? undefined : spot)];
    }
    editing = spot;
    panel = true;
  }

  /** The panel's edit goes to every place of the batch (one feeling for all), else to its own place. */
  const change = (mark: BodyMark): void => {
    const keys = batch.length ? batch : [keyOf(mark)];
    log.marks = log.marks.map((m) => (keys.includes(keyOf(m)) ? { ...mark, region: m.region, spot: m.spot } : m));
  };

  const remove = (spot: string): void => {
    const gone = batch.length ? batch : [spot];
    log.marks = log.marks.filter((m) => !gone.includes(keyOf(m)));
    batch = batch.filter((k) => !gone.includes(k));
    if (multi && !batch.length) stopMulti();
    if (!markAt(editing)) panel = false;
  };

  /** The check: one panel for all places marked in the mode. */
  function describeBatch(): void {
    editing = batch[0]!;
    panel = true;
  }

  const closePanel = (): void => {
    panel = false;
    stopMulti();
  };

  function rowMeta(m: BodyMark): string {
    const what = [...m.sensations.map((s) => msg(`bodymap.sensation.${s}`)), ...m.conceptIds.map((c) => conceptLabel(c))].join(', ');
    return `${what ? `${what} · ` : ''}${strengthText(m.strength)}`;
  }

  const toggle = (list: string[], id: string): string[] => (list.includes(id) ? list.filter((s) => s !== id) : [...list, id]);
  const states = (kind: 'body' | 'need'): string[] => model.bodyStates.filter((b) => b.kind === kind).map((b) => b.id);
  const stateName = (id: string): string => msg(`body.${id}.label`);

  async function save(): Promise<void> {
    saving = true;
    failed = false;
    try {
      await logBody($state.snapshot(log));
      leavePage();
    } catch {
      failed = true;
    } finally {
      saving = false;
    }
  }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && multi && !panel) stopMulti(); }} />

<form class="body-page" data-testid="body-page" onsubmit={(e) => { e.preventDefault(); void save(); }}>
  <section class="figure-col">
    <div class="stage">
      <div class="label" style:top="{(HEAD_TOP / VIEW_H) * 100}%" style:left="{(FIGURE_X.back / VIEW_W) * 100}%" aria-hidden="true">{t('bodypage.figure.back')}</div>
      <div class="label" style:top="{(HEAD_TOP / VIEW_H) * 100}%" style:left="{(FIGURE_X.front / VIEW_W) * 100}%" aria-hidden="true">{t('bodypage.figure.front')}</div>
      <BodyMarker marks={figureMarks(log.marks)} active={panel ? editing : undefined} label={idName} onpick={pick} />
      <div class="multi" style:left="{((FIGURE_X.back + FIGURE_X.front) / 2 / VIEW_W) * 100}%" style:top="{(KNEE_Y / VIEW_H) * 100}%">
        {#if multi && batch.length}
          <GlassBead label={t('bodypage.multi.done')} data-testid="body-multi-done" onclick={describeBatch}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </GlassBead>
        {:else}
          <GlassBead label={t(multi ? 'bodypage.multi.stop' : 'bodypage.multi.start')} pressed={multi} data-testid="body-multi" onclick={() => (multi ? stopMulti() : (multi = true))}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </GlassBead>
        {/if}
      </div>
    </div>
  </section>

  <div class="rest">
    <section class="places" aria-labelledby="places-h">
      <div class="places-head">
        <h2 id="places-h">{t('bodypage.places')}</h2>
        <span class="count">{fill('bodypage.count', { n: log.marks.length, max: BODY_MARKS_MAX })}</span>
        <button type="button" class="chip whole" data-testid="body-whole" aria-pressed={!!markAt(WHOLE)} disabled={full && !markAt(WHOLE)} onclick={() => pick(WHOLE)}>
          {t('bodypage.whole')}
        </button>
      </div>
      {#if log.marks.length}
        <ul class="glass-card">
          {#each log.marks as m (keyOf(m))}
            {@const key = keyOf(m)}
            <li data-testid="body-mark" data-spot={key}>
              <button type="button" class="row" onclick={() => pick(key)}>
                <span class="dot" class:feeling={!!m.conceptIds[0]} style:--hue={m.conceptIds[0] ? (hueOf(m.conceptIds[0]) ?? 0) : undefined}></span>
                <span class="text">
                  <span class="place">{spotName(key)}</span>
                  <span class="meta">{rowMeta(m)}</span>
                </span>
              </button>
              <GlassBead small label={fill('bodypage.row.remove', { place: spotName(key) })} onclick={() => remove(key)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
              </GlassBead>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="hint">{t('bodypage.empty')}</p>
      {/if}
    </section>

    <Scale bind:value={log.energy} label={t('bodypage.energy')} levels={levelWords('energy')} scale="energy" />
    <Scale bind:value={log.sleepQuality} label={t('bodypage.sleepQuality')} levels={levelWords('sleepQuality')} scale="sleep" />
    <Scale
      bind:value={() => log.sleepHours ?? -1, (v) => (log.sleepHours = v < 0 ? null : v)}
      label={t('bodypage.sleep')}
      min={0}
      max={SLEEP_HOURS_MAX}
      step={0.5}
      unset={-1}
      format={(v) => fill('bodypage.hours', { n: v })}
      scale="slider"
    />

    <ChipGroup id="state" title={t('bodypage.state')} options={states('body')} chosen={log.states} ontoggle={(id) => (log.states = toggle(log.states, id))} labelOf={stateName} />
    <ChipGroup id="need" title={t('bodypage.need')} options={states('need')} chosen={log.states} ontoggle={(id) => (log.states = toggle(log.states, id))} labelOf={stateName} />

    <textarea rows="3" maxlength={NOTE_MAX} data-testid="body-note" aria-label={t('bodypage.note')} placeholder={t('bodypage.note')} bind:value={log.note}></textarea>

    {#if failed}<p class="error" role="alert">{t('bodypage.error')}</p>{/if}
    <button type="submit" class="btn primary save" data-testid="body-save" disabled={!bodyLogged(log) || saving}>{t('bodypage.save')}</button>
  </div>
</form>

{#if panel && markAt(editing)}
  <BodySpotPanel
    title={batch.length > 1 ? batch.map(spotName).join(", ") : spotName(editing)}
    mark={markAt(editing)!}
    kid={dock.kids}
    onchange={change}
    onremove={() => remove(editing)}
    onclose={closePanel}
  />
{/if}

<style>
  .body-page {
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
    width: 100%;
    margin: 0 auto;
  }
  .figure-col {
    max-width: 30rem;
    width: 100%;
    margin: 0 auto;
  }
  .stage {
    position: relative;
    margin-top: var(--s-5);
  }
  /* Centred right above each head: the x and the head top come from the figure geometry. */
  .label {
    position: absolute;
    transform: translate(-50%, -100%);
    font-size: var(--fs-meta);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
    pointer-events: none;
    white-space: nowrap;
  }
  .multi {
    position: absolute;
    transform: translate(-50%, -50%);
  }
  .multi :global(svg) {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .rest {
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    min-width: 0;
  }
  .places-head {
    display: flex;
    align-items: center;
    gap: var(--s-3);
  }
  h2 {
    margin: 0;
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .count {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .whole {
    margin-left: auto;
  }
  ul {
    list-style: none;
    margin: var(--s-2) 0 0;
    padding: 0 var(--s-4);
    display: flex;
    flex-direction: column;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 56px;
  }
  li + li {
    border-top: 1px solid var(--hairline);
  }
  .row {
    flex: 1;
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: 56px;
    padding: 0;
    font: inherit;
    color: var(--text);
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
  }
  .dot {
    flex: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: rgb(var(--glint));
    box-shadow: 0 0 10px rgb(var(--glint) / 0.8);
  }
  .dot.feeling {
    background: oklch(var(--family-l) var(--family-c) var(--hue));
    box-shadow: 0 0 10px oklch(var(--family-l) var(--family-c) var(--hue) / 0.8);
  }
  .text {
    display: flex;
    flex-direction: column;
  }
  .place {
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .meta {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .hint {
    margin: var(--s-2) 0 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  textarea {
    width: 100%;
    min-height: 5rem;
  }
  .error {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .save {
    width: 100%;
  }
  .row:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
</style>
