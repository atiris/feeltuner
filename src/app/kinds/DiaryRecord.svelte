<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { diaryPlainKey, getDb, getSetting, setSetting } from '../../data/db';
  import { deletePrivate, saveDiary } from '../../data/private-store';
  import { DIARY_MAX, diaryEntry, type DiaryEntry } from '../../domain/entry';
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

  /** The sheet lives on the body, above the composer and Misty. */
  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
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

<svelte:window onkeydown={(e) => e.key === 'Escape' && void close()} />

<div use:portal>
  <div class="diary" role="dialog" aria-modal="true" aria-label={t('diary.label')} data-role="diary-record">
    <header>
      <div class="head">
        <h2>{t('diary.title')}</h2>
        <span class="when">
          {#if sealed}
            <svg class="lock" viewBox="0 0 24 24" aria-label={t('diary.sealed')} role="img"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z" /></svg>
          {/if}
          {when}
        </span>
      </div>
      <button type="button" class="bead" data-role="diary-close" aria-label={t('diary.close')} onclick={() => void close()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </button>
    </header>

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
        <button
          type="button"
          class="bead mic"
          data-role="diary-mic"
          aria-pressed={dictation.listening}
          aria-label={t(dictation.listening ? 'diary.dictation.stop' : support === 'installable' ? 'diary.dictation.install' : 'diary.dictation.start')}
          onpointerdown={(e) => e.preventDefault()}
          onclick={() => void toggleDictation()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5v3" /></svg>
        </button>
      {:else if checked}
        <p class="hint" data-role="diary-keyboard">{t('diary.dictation.keyboard')}</p>
      {/if}
    </footer>
    {#if dictationFailed}<p class="hint" role="alert">{t('diary.dictation.failed')}</p>{/if}
    {#if failed}<p class="error" role="alert">{t('diary.error')}</p>{/if}
  </div>
</div>

<style>
  .diary {
    position: fixed;
    inset: 0;
    z-index: 62;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding: calc(var(--safe-top) + var(--space)) calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + var(--space))
      calc(var(--safe-left) + var(--space));
    border: 1px solid rgb(255 255 255 / 0.2);
    background: color-mix(in oklab, var(--ink-1) 82%, transparent);
    backdrop-filter: blur(22px) saturate(1.4);
  }
  @media (min-width: 900px) {
    .diary {
      left: 50%;
      right: auto;
      width: 44rem;
      transform: translateX(-50%);
      border-radius: 0;
    }
  }
  header,
  footer {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .head {
    flex: 1;
    min-width: 0;
  }
  h2 {
    margin: 0;
    font-size: var(--fs-2, 1.25rem);
  }
  .when {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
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
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .interim {
    flex: 1;
    min-width: 0;
    margin: 0;
    color: var(--text-dim);
    font-style: italic;
  }
  .hint,
  .error {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .hint a {
    color: var(--text);
  }
  .error {
    color: var(--c-threat);
  }
  /* Glass beads, like the composer's controls. */
  .bead {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border-radius: 50%;
    color: var(--c-calm);
    border: 1px solid var(--c-calm);
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.35) 0 9%, transparent 24%),
      color-mix(in oklab, var(--ink-0) 55%, transparent);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: box-shadow var(--dur-fast) var(--ease-out);
  }
  /* Hover (theme.css, Hover): the glass catches more light and rises in its shadow. */
  @media (hover: hover) and (pointer: fine) {
    .bead:hover {
      box-shadow:
        inset 0 0 0 100vmax rgb(255 255 255 / 0.08),
        var(--lift-hover);
    }
  }
  .mic {
    color: var(--text);
    border-color: rgb(255 255 255 / 0.3);
  }
  .mic[aria-pressed='true'] {
    color: var(--c-threat);
    border-color: var(--c-threat);
  }
  .bead:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }
  .bead svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
