<script lang="ts">
  import { BODY_MARKS_MAX, BODY_SENSATIONS, KID_SENSATIONS, type BodyMark, type BodyRegion, type BodySensation } from '../domain/body';
  import { spotRegion, spotsOf, spotView } from '../domain/body-spots';
  import { bodyLogged, emptyBodyLog } from '../domain/composer';
  import { NOTE_MAX, SLEEP_HOURS_MAX } from '../domain/entry';
  import { conceptColor, model } from '../domain/model';
  import BodyPageFigure from './BodyPageFigure.svelte';
  import ChipGroup from './ChipGroup.svelte';
  import ChoicePanel from './ChoicePanel.svelte';
  import type { ChoiceOption } from './choice-order';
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

  const WHOLE = 'whole';
  let log = $state(emptyBodyLog());
  /** The place whose panel is open (a spot value or `whole`). */
  let editing = $state('');
  let panel = $state(false);
  let strength = $state(0);
  let saving = $state(false);
  let failed = $state(false);

  const keyOf = (m: BodyMark): string => m.spot ?? WHOLE;
  const markAt = (key: string): BodyMark | undefined => log.marks.find((m) => keyOf(m) === key);
  const full = $derived(log.marks.length >= BODY_MARKS_MAX);

  /** A spot value's name: "Stred brucha · spredu". */
  const spotName = (spot: string): string =>
    spot === WHOLE
      ? t('bodypage.whole')
      : spotsOf(spot)
          .map((id) => msg(`bodypage.spot.${id.slice(id.indexOf('.') + 1)}`))
          .join(' + ') + ` · ${msg(`bodypage.view.${spotView(spotsOf(spot)[0] ?? '')}`)}`;
  const idName = (id: string): string => `${msg(`bodypage.spot.${id.slice(id.indexOf('.') + 1)}`)} · ${msg(`bodypage.view.${spotView(id)}`)}`;

  const hueOf = (conceptId: string): number | null => {
    const c = model.concepts.find((k) => k.id === conceptId);
    return c ? conceptColor(model, c).h : null;
  };
  const figureMarks = $derived(
    log.marks.flatMap((m) =>
      m.spot ? [{ spot: m.spot, hue: m.conceptId ? hueOf(m.conceptId) : null, ...(m.intensity ? { strength: m.intensity } : {}) }] : [],
    ),
  );

  const sensations: readonly BodySensation[] = $derived(dock.kids ? KID_SENSATIONS : BODY_SENSATIONS);
  const options = $derived<ChoiceOption[]>([
    ...sensations.map((s) => ({ id: `s:${s}`, label: msg(`bodymap.sensation.${s}`), group: t('bodypage.group.body') })),
    ...model.concepts.map((c) => ({ id: `c:${c.id}`, label: conceptLabel(c.id), group: t('bodypage.group.feeling') })),
  ]);
  const chosen = $derived.by((): string[] => {
    const m = markAt(editing);
    return m ? [m.conceptId ? `c:${m.conceptId}` : `s:${m.sensation}`] : [];
  });

  function pick(spot: string): void {
    const m = markAt(spot);
    if (!m && full) return;
    editing = spot;
    strength = m?.intensity ?? 0;
    panel = true;
  }

  function confirm(ids: string[]): void {
    const id = ids[0];
    if (!id) return;
    const spot = editing;
    const region: BodyRegion = spot === WHOLE ? 'whole' : (spotRegion(spot) ?? 'whole');
    const [kind, value] = [id.slice(0, 1), id.slice(2)];
    const mark: BodyMark = {
      region,
      ...(spot === WHOLE ? {} : { spot }),
      ...(kind === 'c' ? { conceptId: value } : { sensation: value as BodySensation }),
      ...(strength ? { intensity: strength } : {}),
    };
    log.marks = markAt(spot) ? log.marks.map((m) => (keyOf(m) === spot ? mark : m)) : [...log.marks, mark];
  }

  const remove = (spot: string): void => {
    log.marks = log.marks.filter((m) => keyOf(m) !== spot);
  };

  function rowMeta(m: BodyMark): string {
    const what = m.conceptId ? fill('bodypage.row.feeling', { name: conceptLabel(m.conceptId) }) : msg(`bodymap.sensation.${m.sensation}`);
    return m.intensity && !m.conceptId ? `${what} · ${fill('bodypage.row.strength', { n: m.intensity })}` : what;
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

<form class="body-page" data-testid="body-page" onsubmit={(e) => { e.preventDefault(); void save(); }}>
  <section class="figure-col">
    <div class="labels" aria-hidden="true">
      <span>{t('bodypage.figure.back')}</span>
      <span>{t('bodypage.figure.front')}</span>
    </div>
    <BodyPageFigure
      marks={figureMarks}
      active={panel ? editing : undefined}
      whole={!!markAt(WHOLE)}
      label={idName}
      onpick={pick}
    />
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
        <ul>
          {#each log.marks as m (keyOf(m))}
            {@const key = keyOf(m)}
            <li data-testid="body-mark" data-spot={key}>
              <button type="button" class="row" onclick={() => pick(key)}>
                <span class="dot" class:feeling={!!m.conceptId} style:--hue={m.conceptId ? (hueOf(m.conceptId) ?? 0) : undefined}></span>
                <span class="text">
                  <span class="place">{spotName(key)}</span>
                  <span class="meta">{rowMeta(m)}</span>
                </span>
              </button>
              <button type="button" class="drop" aria-label={fill('bodypage.row.remove', { place: spotName(key) })} onclick={() => remove(key)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="hint">{t('bodypage.empty')}</p>
      {/if}
    </section>

    <Scale bind:value={log.energy} label={t('bodypage.energy')} ends={[t('bodypage.energy.low'), t('bodypage.energy.high')]} scale="energy" />
    <Scale bind:value={log.sleepQuality} label={t('bodypage.sleepQuality')} ends={[t('bodypage.sleepQuality.low'), t('bodypage.sleepQuality.high')]} scale="sleep" />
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

<ChoicePanel
  bind:open={panel}
  label={editing ? spotName(editing) : ''}
  {options}
  value={chosen}
  mode="ring"
  searchLabel={t('bodypage.search')}
  onconfirm={confirm}
  secondary={markAt(editing) ? { label: t('bodypage.remove'), onclick: () => remove(editing) } : undefined}
  testid="body-choice"
>
  {#snippet before()}
    <Scale bind:value={strength} label={t('bodypage.strength')} ends={[t('bodypage.strength.weak'), t('bodypage.strength.strong')]} scale="strength" />
  {/snippet}
</ChoicePanel>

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
  .labels {
    display: grid;
    grid-template-columns: 1fr 1fr;
    text-align: center;
    font-size: var(--fs-meta);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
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
    font-size: var(--fs-1);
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
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 56px;
    padding: 0 var(--s-2) 0 var(--s-4);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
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
    background: oklch(0.98 0.02 85);
    box-shadow: 0 0 10px rgb(255 244 230 / 0.8);
  }
  .dot.feeling {
    background: oklch(0.74 0.12 var(--hue));
    box-shadow: 0 0 10px oklch(0.74 0.12 var(--hue) / 0.8);
  }
  .text {
    display: flex;
    flex-direction: column;
  }
  .meta {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .drop {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    color: var(--text);
    border-radius: 50%;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    cursor: pointer;
  }
  .drop svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .hint {
    margin: var(--s-2) 0 0;
    padding: var(--s-4);
    text-align: center;
    color: var(--text-dim);
    border: 1px dashed var(--glass-line);
    border-radius: var(--r-sheet);
  }
  textarea {
    width: 100%;
    min-height: 5rem;
    resize: none;
  }
  .error {
    margin: 0;
    color: var(--c-threat);
    font-size: var(--fs-0);
  }
  .save {
    width: 100%;
  }
  .row:focus-visible,
  .drop:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  @media (min-width: 900px) {
    .body-page {
      display: grid;
      grid-template-columns: 600px 1fr;
      gap: 64px;
      align-items: start;
    }
    .figure-col {
      max-width: none;
      margin: 0;
    }
    .save {
      width: auto;
      align-self: flex-end;
    }
  }
</style>
