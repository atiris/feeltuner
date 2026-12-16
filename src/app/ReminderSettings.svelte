<script lang="ts">
  import { getDb } from '../data/db';
  import { getReminder } from '../data/reminder';
  import { REMINDER_DEFAULT } from '../domain/reminder';
  import { t } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import { changeReminder, notificationsSupported } from './reminder';
  import { activeId } from './session.svelte';

  /** The chosen time, null while off; undefined until read. */
  let time = $state<string | null | undefined>(undefined);
  let blocked = $state(false);
  const supported = notificationsSupported();

  $effect(() => {
    const id = activeId();
    void getDb()
      .then((db) => getReminder(db, id))
      .then((r) => (time = r?.time ?? null));
  });

  async function toggle(on: boolean): Promise<void> {
    const next = on ? REMINDER_DEFAULT : null;
    blocked = !(await changeReminder(activeId(), next));
    if (!blocked) time = next;
  }

  function retime(value: string): void {
    if (!value) return;
    time = value;
    void changeReminder(activeId(), value);
  }
</script>

<section class="reminder" data-testid="reminder-settings" aria-labelledby="reminder-title">
  <div class="row">
    <h3 id="reminder-title">{t('reminder.title')}</h3>
    <LiquidToggle checked={!!time} label={t('reminder.title')} disabled={!supported || time === undefined} onchange={(on) => void toggle(on)} />
  </div>
  <p class="muted">{t('reminder.body')}</p>
  {#if !supported}
    <p>{t('reminder.unsupported')}</p>
  {:else if blocked}
    <p role="status">{t('reminder.blocked')}</p>
  {/if}
  {#if time}
    <label class="time">
      <span>{t('reminder.time')}</span>
      <input type="time" value={time} onchange={(e) => retime(e.currentTarget.value)} />
    </label>
  {/if}
</section>

<style>
  .reminder {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-top: 1.4rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .time {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .time input {
    min-height: 2.75rem;
    padding: 0 0.6rem;
    font: inherit;
    color: var(--text);
    background: var(--ink-2);
    border: 1px solid rgb(255 255 255 / 0.2);
    color-scheme: dark;
    border-radius: 0.8rem;
  }
</style>
