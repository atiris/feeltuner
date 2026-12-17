<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { diaryPlainKey, getDb, getSetting, setSetting } from '../../data/db';
  import { deletePrivate, saveDiary } from '../../data/private-store';
  import { DIARY_MAX, diaryEntry, type DiaryEntry } from '../../domain/entry';
  import GlassBead from '../GlassBead.svelte';
  import Sheet from '../Sheet.svelte';
  import { closeComposer } from '../composer-state.svelte';
  import { dictation, dictationSupport, startDictation, stopDictation, type DictationSupport } from '../dictation.svelte';
  import { currentLang, t } from '../i18n.svelte';
  import { routeHref } from '../routes';
  import { activeId, session } from '../session.svelte';

  /**
   * One personal diary page in a full-height glass sheet (`.specify/wellbeing.md`, Personal
   * diary): free text only, saved 2 s after the first unsaved keystroke and on close. A page
   * emptied to nothing is removed. Dictation only with on-device speech recognition.
   */
  interface Props {
    /** The page to go on with; null starts a new one. */
    page: DiaryEntry | null;
    /** Called once the last save is done; `stored` tells whether a page with text exists. */
    onclose: (stored: boolean) => void;
  }
  let { page, onclose }: Props = $props();

  const AUTOSAVE_MS = 2_000;

  // The page this sheet writes, fixed when it opens: a profile switch never moves it.
  const profileId = activeId();
  const id = untrack(() => page?.id ?? crypto.randomUUID());
  const started = untrack(() => page?.time ?? Date.now());
  const initial = untrack(() => page?.text ?? '');
  let text = $state(initial);
  /** The text as last stored; '' while nothing is stored. */
  let stored = initial;
  let failed = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Saves run one after another, so an older text never lands after a newer one. */
  let queue: Promise<void> = Promise.resolve();
  let closing = false;

  const sealed = $derived(!!session.profile.pin);
  let plainHint = $state(false);
  let support = $state<DictationSupport>(null);
  let checked = $state(false);
  let dictationFailed = $state(false);
  let starting = false;

  let area: HTMLTextAreaElement | undefined = $state();
  /** Where dictated words go: the caret as the text area last had it. */
  let caret = { start: initial.length, end: initial.length };

  function save(): Promise<void> {
    clearTimeout(timer);
    timer = undefined;
    queue = queue.then(async () => {
      const now = text;
      if (now === stored) return;
      try {
        const db = await getDb();
        if (now.trim()) await saveDiary(db, profileId, diaryEntry(id, started, Date.now(), now));
        else await deletePrivate(db, id);
        stored = now.trim() ? now : '';
        failed = false;
      } catch {
        // Locked meanwhile: the key is gone, so nothing is written, sealed or plain (and the
        // sheet goes with the view). Any other failure keeps the sheet open with its notice.
        failed = true;
      }
    });
    return queue;
  }

  function typed(): void {
    timer ??= setTimeout(() => void save(), AUTOSAVE_MS);
  }

  async function close(): Promise<void> {
    if (closing) return;
    closing = true;
    stopDictation();
    await save();
    // A page that could not be stored is not closed away: the words would be lost unseen.
    if (failed) {
      closing = false;
      return;
    }
    onclose(!!stored.trim());
  }

  function keepCaret(): void {
    if (area) caret = { start: area.selectionStart, end: area.selectionEnd };
  }

  /** A final dictated phrase goes in at the caret, a space on each side where words would touch. */
  function insert(phrase: string): void {
    if (!phrase) return;
    const before = text.slice(0, caret.start);
    const after = text.slice(caret.end);
    const lead = before && !/\s$/.test(before) ? ' ' : '';
    const trail = after && !/^\s/.test(after) ? ' ' : '';
    const room = DIARY_MAX - before.length - after.length - lead.length - trail.length;
    if (room <= 0) return;
    const piece = phrase.slice(0, room);
    text = before + lead + piece + trail + after;
    const at = before.length + lead.length + piece.length;
    caret = { start: at, end: at };
    typed();
  }

  async function toggleDictation(): Promise<void> {
    if (dictation.listening) return stopDictation();
    // A second tap while the language pack is checked or downloaded starts nothing more.
    if (starting) return;
    starting = true;
    // The keyboard stays closed while speaking; the caret is kept.
    keepCaret();
    area?.blur();
    dictationFailed = !(await startDictation(currentLang(), insert));
    starting = false;
    if (!dictationFailed) support = 'available';
  }

  const when = new Date(started).toLocaleDateString(currentLang(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  onMount(() => {
    if (!page) area?.focus();
    void dictationSupport(currentLang()).then((s) => {
      support = s;
      checked = true;
    });
    if (!session.profile.pin) {
      void (async () => {
        const db = await getDb();
        if (await getSetting(db, diaryPlainKey(profileId))) return;
        plainHint = true;
        await setSetting(db, diaryPlainKey(profileId), true);
      })();
    }
    return () => {
      // Unmounted without a close (a lock, a profile switch): the last words are tried once more.
      stopDictation();
      if (!closing) void save();
    };
  });
</script>

<Sheet label={t('diary.label')} title={t('diary.title')} onclose={() => void close()}>
  <div class="diary" data-role="diary-record">
    <p class="when">
      {#if sealed}
        <svg class="lock" viewBox="0 0 24 24" aria-label={t('diary.sealed')} role="img"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z" /></svg>
      {/if}
      {when}
    </p>

    {#if plainHint}
      <p class="hint" data-role="diary-plain">
        {t('diary.plain')}
        <a href={routeHref('me')} onclick={() => void close().then(closeComposer)}>{t('diary.plain.link')}</a>
      </p>
    {/if}

    <textarea
      bind:this={area}
      bind:value={text}
      data-role="diary-text"
      maxlength={DIARY_MAX}
      placeholder={t('diary.placeholder')}
      aria-label={t('diary.text')}
      oninput={() => {
        keepCaret();
        typed();
      }}
      onselect={keepCaret}
      onkeyup={keepCaret}
      onpointerup={keepCaret}
      onblur={keepCaret}
    ></textarea>

    <footer>
      <p class="interim" aria-live="polite" data-role="diary-interim">{dictation.interim}</p>
      {#if support}
        <GlassBead
          data-role="diary-mic"
          pressed={dictation.listening}
          aria-pressed={dictation.listening}
          label={t(dictation.listening ? 'diary.dictation.stop' : support === 'installable' ? 'diary.dictation.install' : 'diary.dictation.start')}
          onpointerdown={(e) => e.preventDefault()}
          onclick={() => void toggleDictation()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5v3" /></svg>
        </GlassBead>
      {:else if checked}
        <p class="hint" data-role="diary-keyboard">{t('diary.dictation.keyboard')}</p>
      {/if}
    </footer>
    {#if dictationFailed}<p class="hint" role="alert">{t('diary.dictation.failed')}</p>{/if}
    {#if failed}<p class="hint" role="alert">{t('diary.error')}</p>{/if}
  </div>
</Sheet>

<style>
  .diary {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    height: calc(88dvh - 8rem);
  }
  footer {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .when {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .lock {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linejoin: round;
  }
  textarea {
    flex: 1;
    min-height: 0;
    width: 100%;
    padding: 0.9rem 1rem;
    line-height: 1.5;
    resize: none;
  }
  textarea:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 2px;
  }
  .interim {
    flex: 1;
    min-width: 0;
    margin: 0;
    color: var(--text-dim);
    font-style: italic;
  }
  .hint {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .hint a {
    color: var(--text);
  }
</style>
