<script lang="ts">
  import { getDb, saveCompass } from '../data/db';
  import { COMPASS_NOTE_MAX, compassRecord, cleanValues, valuesMissing, type ValueId, type ValueScore } from '../domain/compass';
  import { DAY_VALUE_MAX } from '../domain/day';
  import { t, type MessageKey } from './i18n.svelte';
  import Scale from './Scale.svelte';
  import { session, activeId } from './session.svelte';
  import { showToast } from './toast-state.svelte';

  /**
   * The values compass (`.specify/wellbeing.md`): "Did I live in line with what matters to
   * me?", a digit per chosen value and an optional note. It can be recorded any time.
   */
  const UNSET = -1;
  const msg = (key: string): string => t(key as MessageKey);

  const values = $derived<ValueId[]>(cleanValues(session.profile.values));
  let scores = $state<Partial<Record<ValueId, number>>>({});
  const scoreOf = (value: ValueId): number => scores[value] ?? UNSET;
  let note = $state('');
  let failed = $state(false);
  let saving = $state(false);

  const picked = $derived<ValueScore[]>(values.flatMap((value) => (scoreOf(value) === UNSET ? [] : [{ value, score: scoreOf(value) }])));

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
  {#if valuesMissing(values)}
    <p class="intro" data-testid="compass-empty">{t('compass.empty').replace('{n}', String(valuesMissing(values)))}</p>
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
        <div class="value" data-value={value}>
          <Scale
            bind:value={() => scoreOf(value), (v) => (scores[value] = v)}
            label={msg(`value.${value}`)}
            min={0}
            max={DAY_VALUE_MAX}
            unset={UNSET}
            marks
            scale="compass"
          />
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
      {#if failed}<p class="message" role="alert">{t('compass.error')}</p>{/if}
      <button type="submit" class="btn primary" data-testid="compass-save" disabled={!picked.length || saving}>{t('compass.save')}</button>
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
  .note,
  .message {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .message {
    margin: 0;
  }
  textarea {
    width: 100%;
    min-height: 3.5rem;
  }
  textarea:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 2px;
  }
</style>
