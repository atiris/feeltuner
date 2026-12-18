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

<section data-testid="reminder-settings" aria-labelledby="reminder-title">
  <div class="srow">
    <div>
      <p class="name" id="reminder-title">{t('reminder.title')}</p>
      <p class="hint">{t('reminder.body')}</p>
    </div>
    <LiquidToggle checked={!!time} label={t('reminder.title')} disabled={!supported || time === undefined} onchange={(on) => void toggle(on)} />
  </div>
  {#if !supported}
    <p class="hint">{t('reminder.unsupported')}</p>
  {:else if blocked}
    <p class="hint" role="status">{t('reminder.blocked')}</p>
  {/if}
  {#if time}
    <label class="srow time">
      <div>
        <span class="name">{t('reminder.time')}</span>
        <span class="hint">{t('reminder.time.hint')}</span>
      </div>
      <input type="time" value={time} onchange={(e) => retime(e.currentTarget.value)} />
    </label>
  {/if}
</section>

<style>
  input {
    color-scheme: dark;
  }
  .time {
    border-top: 0;
    padding-top: 0;
  }
</style>
