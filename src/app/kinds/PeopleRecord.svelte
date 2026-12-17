<script lang="ts">
  import { onMount } from 'svelte';
  import { ATMOSPHERE, GROUPS, KID_GROUPS, PEOPLE_STEPS as STEPS, PERSON_NAME_MAX, type PeopleStep as Step } from '../../domain/people';
  import { composer } from '../composer-state.svelte';
  import { dock } from '../dock-state.svelte';
  import Scale from '../Scale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';
  import NeedChips from '../NeedChips.svelte';
  import { addPerson, groupName, loadPeople, people } from '../people-list.svelte';

  /** The people record's compact controls above Misty: who (group, then person), the air between you, needs, feelings. */

  const msg = (key: string): string => t(key as MessageKey);
  let adding = $state(false);
  let name = $state('');
  let failed = $state(false);

  const log = $derived(composer.people);
  const step = $derived(composer.people.step);
  const at = $derived(STEPS.indexOf(step));
  /** The built-in groups of the mode, then the own ones; groups with people first, otherwise in order. */
  const groups = $derived.by(() => {
    const all = [...(dock.kids ? KID_GROUPS : GROUPS), ...people.groups.map((g) => g.id)];
    const filled = (id: string): number => (people.list.some((p) => p.group === id) ? 0 : 1);
    return all.map((id, i) => ({ id, i })).sort((a, b) => filled(a.id) - filled(b.id) || a.i - b.i).map((g) => g.id);
  });
  const members = $derived(people.list.filter((p) => p.group === log.groupId));

  onMount(() => void loadPeople());

  function done(s: Step): boolean {
    if (s === 'who') return log.groupId !== null;
    if (s === 'atmosphere') return Object.keys(log.atmosphere).length > 0;
    if (s === 'needs') return log.needs.length > 0;
    return composer.poured.length > 0;
  }

  /** A new group starts without a chosen person; the same group again keeps it. */
  function pickGroup(id: string): void {
    if (log.groupId === id) return;
    composer.people.groupId = id;
    composer.people.personId = null;
    adding = false;
  }

  /** Tapping the set digit again clears the scale: each one is optional. */
  function rate(id: (typeof ATMOSPHERE)[number], value: number): void {
    const next = { ...log.atmosphere };
    if (value === 0) delete next[id];
    else next[id] = value;
    composer.people.atmosphere = next;
  }

  async function add(): Promise<void> {
    failed = false;
    if (log.groupId === null) return;
    try {
      const person = await addPerson(name, log.groupId);
      if (!person) return;
      composer.people.personId = person.id;
      adding = false;
      name = '';
    } catch {
      failed = true;
    }
  }
</script>

<div class="record" data-role="people-record">
  <div class="steps" role="tablist" aria-label={t('peoplerec.steps')}>
    {#each STEPS as s (s)}
      <button type="button" role="tab" class="chip step" class:done={done(s)} data-step={s} aria-selected={step === s} onclick={() => (composer.people.step = s)}>
        {msg(`peoplerec.step.${s}`)}
      </button>
    {/each}
  </div>

  <div class="control" role="tabpanel">
    {#if step === 'who'}
      <div class="beads" role="radiogroup" aria-label={t('peoplerec.group')}>
        {#each groups as id (id)}
          <button type="button" class="chip" role="radio" data-group={id} aria-checked={log.groupId === id} onclick={() => pickGroup(id)}>
            {groupName(id)}
          </button>
        {/each}
      </div>
      {#if log.groupId !== null}
        <div class="beads" role="radiogroup" aria-label={t('peoplerec.person')}>
          <button type="button" class="chip" role="radio" data-person="" aria-checked={log.personId === null} onclick={() => (composer.people.personId = null)}>
            {t('peoplerec.whole')}
          </button>
          {#each members as p (p.id)}
            <button type="button" class="chip" role="radio" data-person={p.id} aria-checked={log.personId === p.id} onclick={() => (composer.people.personId = p.id)}>
              {p.name}
            </button>
          {/each}
          <button type="button" class="chip add" data-role="person-add" aria-expanded={adding} onclick={() => (adding = !adding)}>+ {t('peoplerec.add')}</button>
        </div>
        {#if adding}
          <form class="adder" onsubmit={(e) => { e.preventDefault(); void add(); }}>
            <input data-role="person-name" aria-label={t('peoplerec.name')} placeholder={t('peoplerec.name')} maxlength={PERSON_NAME_MAX} bind:value={name} />
            <button type="submit" class="chip" data-role="person-save" disabled={!name.trim()}>{t('peoplerec.save')}</button>
          </form>
          {#if failed}<p class="error" role="alert">{t('log.error')}</p>{/if}
        {/if}
      {/if}
    {:else if step === 'atmosphere'}
      {#each ATMOSPHERE as id (id)}
        <div data-atmosphere={id}>
          <Scale bind:value={() => log.atmosphere[id] ?? 0, (v) => rate(id, v)} label={msg(`atmosphere.${id}`)} hint={msg(`atmosphere.${id}.hint`)} scale={id} />
        </div>
      {/each}
    {:else if step === 'needs'}
      <NeedChips bind:needs={composer.people.needs} label={t('composer.say.people.needs')} />
    {:else}
      <button type="button" class="chip" data-role="people-feelings" onclick={() => (composer.people.picking = true)}>
        {composer.poured.length ? t('peoplerec.feelings.count').replace('{n}', String(composer.poured.length)) : t('peoplerec.feelings.add')}
      </button>
    {/if}
  </div>

  {#if at < STEPS.length - 1}
    <button type="button" class="btn next" data-role="people-next" onclick={() => (composer.people.step = STEPS[at + 1]!)}>{t('peoplerec.next')}</button>
  {/if}
</div>

<style>
  .record {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    max-height: 100%;
    overflow-y: auto;
  }
  .steps,
  .beads,
  .control {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem 0.8rem;
  }
  .beads {
    gap: 0.3rem;
    width: 100%;
  }
  input {
    flex: 1 1 8rem;
  }
  .step {
    min-height: 2.25rem;
  }
  .adder {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
    width: 100%;
  }
  .next {
    color: var(--c-calm);
    border-color: var(--c-calm);
  }
  .error {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  button:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
