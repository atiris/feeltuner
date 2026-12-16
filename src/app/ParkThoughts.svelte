<script lang="ts">
  import { onMount } from 'svelte';
  import { blur } from 'svelte/transition';
  import { getDb } from '../data/db';
  import { listParked, saveParked } from '../data/parking';
  import { LockedError } from '../data/private-store';
  import { PARK_MAX, closeThought, dueThoughts, isOpen, openThoughts, parkedThought, returnChoices, withReturn, type ParkedThought } from '../domain/parking';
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
  let picking = $state<string | null>(null);
  let pickValue = $state('');
  let input: HTMLTextAreaElement | undefined = $state();
  let support = $state<DictationSupport>(null);
  let dictationFailed = $state(false);
  let starting = false;
  /** Writes run one after another, so an older state never lands after a newer one. */
  let queue: Promise<void> = Promise.resolve();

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
    picking = null;
    return put(p.id, (latest) => (latest && isOpen(latest) ? withReturn(latest, at) : null));
  };
  const close = (p: ParkedThought, state: 'done' | 'let_go'): Promise<void> => put(p.id, (latest) => (latest && isOpen(latest) ? closeThought(latest, state, Date.now()) : null));

  function pickTime(p: ParkedThought): void {
    const at = new Date(p.returnAt ?? Date.now() + 3_600_000);
    at.setMinutes(at.getMinutes() - at.getTimezoneOffset());
    pickValue = at.toISOString().slice(0, 16);
    picking = p.id;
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
          <button
            type="button"
            class="btn soft"
            data-testid="park-mic"
            aria-pressed={dictation.listening}
            onpointerdown={(e) => e.preventDefault()}
            onclick={() => void toggleDictation()}
          >
            {t(dictation.listening ? 'park.dictate.stop' : 'park.dictate')}
          </button>
        {/if}
        <button type="submit" class="btn" data-testid="park-add" disabled={!text.trim()}>{t('park.add')}</button>
      </div>
      {#if dictation.listening}<p class="note" aria-live="polite">{dictation.interim}</p>{/if}
      {#if dictationFailed}<p class="note" role="alert">{t('diary.dictation.failed')}</p>{/if}
    </form>

    {#if failed}<p class="error" role="alert">{t('park.error')}</p>{/if}

    {#if due}
      <h3>{t('park.due')}</h3>
      <a class="btn soft" href={parkHref()}>{t('park.all')}</a>
    {/if}

    {#if loaded && !shown.length}
      <p class="note" data-testid="park-empty">{t(due ? 'park.emptyDue' : 'park.empty')}</p>
    {/if}

    <ul class="thoughts">
      {#each shown as p (p.id)}
        <li class="thought" data-testid="park-row" out:dissolve>
          <p class="body">{p.text}</p>
          {#if p.returnAt !== undefined}
            <p class="note" data-testid="park-back">{t('park.back.set').replace('{time}', timeLabel(p.returnAt))}</p>
          {/if}
          <div class="row">
            <button type="button" class="btn soft small" data-testid="park-done" onclick={() => void close(p, 'done')}>{t('park.done')}</button>
            <button type="button" class="btn soft small" data-testid="park-letgo" onclick={() => void close(p, 'let_go')}>{t('park.letgo')}</button>
          </div>
          <div class="row" role="group" aria-label={t('park.back')}>
            <span class="note">{t('park.back')}:</span>
            {#each Object.entries(returnChoices(now)) as [id, at] (id)}
              <button type="button" class="btn soft small" data-testid={`park-back-${id}`} onclick={() => void comeBack(p, at)}>
                {t(`park.back.${id as 'evening' | 'tomorrow'}`)}
              </button>
            {/each}
            <button type="button" class="btn soft small" data-testid="park-back-pick" onclick={() => pickTime(p)}>{t('park.back.pick')}</button>
          </div>
          {#if picking === p.id}
            <div class="row">
              <input type="datetime-local" bind:value={pickValue} data-testid="park-time" aria-label={t('park.back.pick')} />
              <button
                type="button"
                class="btn small"
                data-testid="park-time-set"
                disabled={!pickValue}
                onclick={() => void comeBack(p, new Date(pickValue).getTime())}
              >
                {t('park.back.confirm')}
              </button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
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
    font-size: var(--fs-0);
  }
  .error {
    margin: 0;
    color: var(--c-threat);
    font-size: var(--fs-0);
  }
  h3 {
    margin: 0.4rem 0 0;
    font-size: var(--fs-1);
  }
  .write {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  textarea,
  input[type='datetime-local'] {
    width: 100%;
    padding: 0.7rem 0.9rem;
    font: inherit;
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.2);
    border-radius: 1.2rem;
    background: rgb(255 255 255 / 0.05);
  }
  textarea {
    resize: none;
    min-height: 3.5rem;
  }
  textarea:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--text);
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
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .thought {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.8rem 1rem;
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: rgb(255 255 255 / 0.05);
  }
  .body {
    overflow-wrap: anywhere;
  }
  .small {
    min-height: 2.75rem;
    font-size: var(--fs-0);
  }
</style>
