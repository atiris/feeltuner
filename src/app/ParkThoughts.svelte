<script lang="ts">
  import { onMount } from 'svelte';
  import { blur } from 'svelte/transition';
  import { getDb } from '../data/db';
  import { listParked, saveParked } from '../data/parking';
  import { LockedError } from '../data/private-store';
  import { PARK_MAX, closeThought, dueThoughts, isOpen, openThoughts, parkedThought, returnChoices, withReturn, type ParkedThought } from '../domain/parking';
  import GlassBead from './GlassBead.svelte';
  import Sheet from './Sheet.svelte';
  import { dictation, dictationSupport, startDictation, stopDictation, type DictationSupport } from './dictation.svelte';
  import { currentLang, t } from './i18n.svelte';
  import { parkDue, parkHref } from './routes';
  import { activeId } from './session.svelte';

  /**
   * Thought parking (`.specify/wellbeing.md`): a quick list with the input on top that keeps
   * focus, so one thought after another can be written. Each row can be given a time to come
   * back, marked done or let go. The thoughts are private records of the profile.
   */
  const profileId = activeId();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let list = $state<ParkedThought[]>([]);
  let loaded = $state(false);
  let locked = $state(false);
  let failed = $state(false);
  let text = $state('');
  let now = $state(Date.now());
  let due = $state(parkDue(location.hash));
  /** The thought whose sheet is open. */
  let opened = $state<string | null>(null);
  let picking = $state(false);
  let pickValue = $state('');
  let input: HTMLTextAreaElement | undefined = $state();
  let support = $state<DictationSupport>(null);
  let dictationFailed = $state(false);
  let starting = false;
  /** Writes run one after another, so an older state never lands after a newer one. */
  let queue: Promise<void> = Promise.resolve();

  const sheetOf = $derived(list.find((p) => p.id === opened));
  const shown = $derived(due ? dueThoughts(list, now) : openThoughts(list));

  const timeLabel = (at: number): string =>
    new Date(at).toLocaleString(currentLang(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  /**
   * Stores a thought and shows it; a failed write keeps the old row and a notice. A change of
   * an existing thought is built from its latest state and skipped once it is closed, so a
   * second tap never brings back what was let go.
   */
  function put(id: string, build: (latest: ParkedThought | undefined) => ParkedThought | null): Promise<void> {
    queue = queue.then(async () => {
      const latest = list.find((p) => p.id === id);
      const next = build(latest);
      if (!next) return;
      try {
        await saveParked(await getDb(), next);
        list = [next, ...list.filter((p) => p.id !== next.id)];
        failed = false;
      } catch (e) {
        if (e instanceof LockedError) locked = true;
        else failed = true;
      }
    });
    return queue;
  }

  async function add(): Promise<void> {
    const thought = parkedThought(crypto.randomUUID(), profileId, text, Date.now());
    if (!thought) return;
    text = '';
    await put(thought.id, () => thought);
    // A failed save gives the words back instead of losing them.
    if (failed) text = thought.text;
    input?.focus();
  }

  const comeBack = (p: ParkedThought, at: number | null): Promise<void> => {
    closeSheet();
    return put(p.id, (latest) => (latest && isOpen(latest) ? withReturn(latest, at) : null));
  };
  const close = (p: ParkedThought, state: 'done' | 'let_go'): Promise<void> => {
    closeSheet();
    return put(p.id, (latest) => (latest && isOpen(latest) ? closeThought(latest, state, Date.now()) : null));
  };

  function closeSheet(): void {
    opened = null;
    picking = false;
  }

  function pickTime(p: ParkedThought): void {
    const at = new Date(p.returnAt ?? Date.now() + 3_600_000);
    at.setMinutes(at.getMinutes() - at.getTimezoneOffset());
    pickValue = at.toISOString().slice(0, 16);
    picking = true;
  }

  function insert(phrase: string): void {
    const lead = text && !/\s$/.test(text) ? ' ' : '';
    text = (text + lead + phrase).slice(0, PARK_MAX);
  }

  async function toggleDictation(): Promise<void> {
    if (dictation.listening) return stopDictation();
    if (starting) return;
    starting = true;
    input?.blur();
    dictationFailed = !(await startDictation(currentLang(), insert));
    starting = false;
    if (!dictationFailed) support = 'available';
  }

  /** A transition that is only a plain fade when motion is reduced. */
  const dissolve = (node: Element): ReturnType<typeof blur> => blur(node, { amount: reduced ? 0 : 10, duration: reduced ? 120 : 520 });

  onMount(() => {
    void (async () => {
      try {
        list = await listParked(await getDb(), profileId);
      } catch (e) {
        if (e instanceof LockedError) locked = true;
        else failed = true;
      }
      loaded = true;
    })();
    void dictationSupport(currentLang()).then((s) => (support = s));
    const tick = setInterval(() => (now = Date.now()), 20_000);
    const hash = (): void => {
      due = parkDue(location.hash);
    };
    window.addEventListener('hashchange', hash);
    input?.focus();
    return () => {
      clearInterval(tick);
      window.removeEventListener('hashchange', hash);
      stopDictation();
    };
  });
</script>

<div class="park" data-testid="park">
  <p class="intro">{t('park.intro')}</p>

  {#if locked}
    <p class="note" data-testid="park-locked">{t('park.locked')}</p>
  {:else}
    <form
      class="write"
      onsubmit={(e) => {
        e.preventDefault();
        void add();
      }}
    >
      <textarea
        bind:this={input}
        bind:value={text}
        data-testid="park-input"
        rows="2"
        maxlength={PARK_MAX}
        placeholder={t('park.placeholder')}
        aria-label={t('park.input')}
        onkeydown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void add();
          }
        }}
      ></textarea>
      <div class="row">
        {#if support}
          <GlassBead
            data-testid="park-mic"
            label={t(dictation.listening ? 'park.dictate.stop' : 'park.dictate')}
            pressed={dictation.listening}
            aria-pressed={dictation.listening}
            onpointerdown={(e) => e.preventDefault()}
            onclick={() => void toggleDictation()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5v3" /></svg>
          </GlassBead>
        {/if}
        <button type="submit" class="btn primary" data-testid="park-add" disabled={!text.trim()}>{t('park.add')}</button>
      </div>
      {#if dictation.listening}<p class="note" aria-live="polite">{dictation.interim}</p>{/if}
      {#if dictationFailed}<p class="note" role="alert">{t('diary.dictation.failed')}</p>{/if}
    </form>

    {#if failed}<p class="note" role="alert">{t('park.error')}</p>{/if}

    {#if due}
      <h3 class="group-label">{t('park.due')}</h3>
      <a class="btn" href={parkHref()}>{t('park.all')}</a>
    {/if}

    {#if loaded && !shown.length}
      <p class="note" data-testid="park-empty">{t(due ? 'park.emptyDue' : 'park.empty')}</p>
    {/if}

    {#if shown.length}
      <ul class="thoughts glass-card">
        {#each shown as p (p.id)}
          <li data-testid="park-row" out:dissolve>
            <button type="button" class="thought" data-testid="park-open" onclick={() => (opened = p.id)}>
              <span class="body">{p.text}</span>
              {#if p.returnAt !== undefined}
                <span class="note" data-testid="park-back">{t('park.back.set').replace('{time}', timeLabel(p.returnAt))}</span>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if sheetOf}
      <Sheet label={t('park.title')} title={sheetOf.text} onclose={closeSheet}>
        <div class="actions">
          <button type="button" class="btn" data-testid="park-done" onclick={() => void close(sheetOf, 'done')}>{t('park.done')}</button>
          <button type="button" class="btn" data-testid="park-letgo" onclick={() => void close(sheetOf, 'let_go')}>{t('park.letgo')}</button>
        </div>
        <div class="row" role="group" aria-label={t('park.back')}>
          <span class="note">{t('park.back')}:</span>
          {#each Object.entries(returnChoices(now)) as [id, at] (id)}
            <button type="button" class="chip" data-testid={`park-back-${id}`} onclick={() => void comeBack(sheetOf, at)}>
              {t(`park.back.${id as 'evening' | 'tomorrow'}`)}
            </button>
          {/each}
          <button type="button" class="chip" data-testid="park-back-pick" aria-pressed={picking} onclick={() => pickTime(sheetOf)}>{t('park.back.pick')}</button>
        </div>
        {#if picking}
          <div class="row">
            <input type="datetime-local" bind:value={pickValue} data-testid="park-time" aria-label={t('park.back.pick')} />
            <button type="button" class="btn" data-testid="park-time-set" disabled={!pickValue} onclick={() => void comeBack(sheetOf, new Date(pickValue).getTime())}>
              {t('park.back.confirm')}
            </button>
          </div>
        {/if}
      </Sheet>
    {/if}
  {/if}
</div>

<style>
  .park {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .intro,
  .note,
  .body {
    margin: 0;
    line-height: 1.5;
  }
  .note {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .write {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  textarea,
  input[type='datetime-local'] {
    width: 100%;
  }
  textarea {
    min-height: 3.5rem;
  }
  textarea:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 2px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .thoughts {
    list-style: none;
    margin: 0;
    padding: 0 var(--s-4);
  }
  .thoughts li + li {
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }
  .thought {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.15rem;
    width: 100%;
    min-height: 56px;
    padding: var(--s-2) 0;
    border: 0;
    background: transparent;
    color: var(--text);
    font: inherit;
    font-size: var(--fs-body);
    text-align: left;
    cursor: pointer;
  }
  .thought:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 2px;
  }
  .body {
    overflow-wrap: anywhere;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
</style>
