<script lang="ts">
  import { getDb, saveCompass } from '../data/db';
  import { COMPASS_NOTE_MAX, compassRecord, cleanValues, type ValueId, type ValueScore } from '../domain/compass';
  import { DAY_VALUE_MAX } from '../domain/day';
  import { t, type MessageKey } from './i18n.svelte';
  import { session, activeId } from './session.svelte';
  import { showToast } from './toast-state.svelte';

  /**
   * The values compass (`.specify/wellbeing.md`): "Did I live in line with what matters to
   * me?", a digit per chosen value and an optional note. It can be recorded any time.
   */
  const DIGITS = Array.from({ length: DAY_VALUE_MAX + 1 }, (_, i) => i);
  const msg = (key: string): string => t(key as MessageKey);

  const values = $derived<ValueId[]>(cleanValues(session.profile.values));
  let scores = $state<Partial<Record<ValueId, number>>>({});
  let note = $state('');
  let failed = $state(false);
  let saving = $state(false);

  const picked = $derived<ValueScore[]>(values.flatMap((value) => (scores[value] === undefined ? [] : [{ value, score: scores[value]! }])));

  async function save(): Promise<void> {
    const record = compassRecord(crypto.randomUUID(), activeId(), picked, note, Date.now());
    if (!record || saving) return;
    saving = true;
    failed = false;
    try {
      await saveCompass(await getDb(), record);
      showToast({ message: t('compass.saved'), undo: null });
      location.hash = '#/';
    } catch {
      failed = true;
    } finally {
      saving = false;
    }
  }
</script>

<div class="compass" data-testid="compass">
  {#if !values.length}
    <p class="intro" data-testid="compass-empty">{t('compass.empty')}</p>
    <a class="btn" href="#/me">{t('compass.pick')}</a>
  {:else}
    <p class="intro">{t('compass.question')}</p>
    <p class="note">{t('compass.scale')}</p>
    <form
      onsubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {#each values as value (value)}
        <div class="value" role="group" aria-label={msg(`value.${value}`)} data-value={value}>
          <span class="name">{msg(`value.${value}`)}</span>
          <div class="digits">
            {#each DIGITS as d (d)}
              <button
                type="button"
                class="digit"
                class:on={scores[value] === d}
                aria-pressed={scores[value] === d}
                aria-label={`${msg(`value.${value}`)}: ${d}`}
                data-digit={d}
                onclick={() => (scores[value] = d)}>{d}</button
              >
            {/each}
          </div>
        </div>
      {/each}
      <textarea
        rows="2"
        maxlength={COMPASS_NOTE_MAX}
        data-testid="compass-note"
        aria-label={t('compass.note')}
        placeholder={t('compass.note')}
        bind:value={note}
      ></textarea>
      {#if failed}<p class="error" role="alert">{t('compass.error')}</p>{/if}
      <button type="submit" class="btn" data-testid="compass-save" disabled={!picked.length || saving}>{t('compass.save')}</button>
    </form>
  {/if}
</div>

<style>
  .compass,
  form {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  .intro,
  .note {
    margin: 0;
    line-height: 1.5;
  }
  .note {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .error {
    margin: 0;
    color: var(--c-threat);
    font-size: var(--fs-0);
  }
  .value {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .name {
    font-size: var(--fs-1);
  }
  .digits {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .digit {
    min-width: 2.75rem;
    min-height: 2.75rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
    cursor: pointer;
  }
  .digit.on {
    color: var(--ink-0);
    background: var(--c-calm);
    border-color: transparent;
  }
  textarea {
    width: 100%;
    min-height: 3.5rem;
    padding: 0.7rem 0.9rem;
    font: inherit;
    color: var(--text);
    resize: none;
    border: 1px solid rgb(255 255 255 / 0.2);
    border-radius: 1.2rem;
    background: rgb(255 255 255 / 0.05);
  }
  .digit:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
