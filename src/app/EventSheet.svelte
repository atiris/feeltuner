<script lang="ts">
  import { untrack } from 'svelte';
  import { NOTE_MAX, type KeyEvent } from '../domain/entry';
  import NoteCount from './NoteCount.svelte';
  import { t } from './i18n.svelte';
  import Sheet from './Sheet.svelte';

  interface Props {
    event: KeyEvent;
    /** True for an event that is not stored yet; there is nothing to delete. */
    isNew: boolean;
    onsave: (next: KeyEvent) => void;
    ondelete: () => void;
    onclose: () => void;
  }
  let { event, isNew, onsave, ondelete, onclose }: Props = $props();

  const pad = (n: number): string => String(n).padStart(2, '0');
  const dayInput = (time: number): string => {
    const d = new Date(time);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  let title = $state(untrack(() => event.title));
  let day = $state(untrack(() => dayInput(event.time)));
  let note = $state(untrack(() => event.note));

  function save(): void {
    const [y, m, d] = day.split('-').map(Number);
    const at = new Date(event.time);
    const time =
      y && m && d ? new Date(y, m - 1, d, at.getHours(), at.getMinutes()).getTime() : event.time;
    onsave({ ...event, title: title.trim(), note: note.trim(), time });
  }
</script>

<Sheet label={t('event.title')} {onclose}>
  <form
    onsubmit={(e) => {
      e.preventDefault();
      save();
    }}
  >
    <h3>{t('event.title')}</h3>
    <label>
      {t('event.name.label')}
      <input type="text" bind:value={title} maxlength="80" required placeholder={t('event.name.placeholder')} />
    </label>
    <label>
      {t('event.date.label')}
      <input type="date" bind:value={day} required />
    </label>
    <label>
      {t('event.note.label')}
      <textarea bind:value={note} rows="3" maxlength={NOTE_MAX}></textarea>
        <NoteCount text={note} />
    </label>
    <div class="actions">
      <button type="submit" class="btn">{t('event.save')}</button>
      {#if !isNew}
        <button type="button" class="btn soft danger" onclick={ondelete}>{t('event.delete')}</button>
      {/if}
      <button type="button" class="btn soft" onclick={onclose}>{t('entry.close')}</button>
    </div>
  </form>
</Sheet>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
</style>
