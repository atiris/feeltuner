<script lang="ts">
  import { onMount } from 'svelte';
  import { ATMOSPHERE, CIRCLE_STEPS as STEPS, PERSON_NAME_MAX, rolesOf, type Circle, type CircleStep as Step } from '../../domain/people';
  import { composer } from '../composer-state.svelte';
  import DropScale from '../DropScale.svelte';
  import { t, type MessageKey } from '../i18n.svelte';
  import NeedChips from '../NeedChips.svelte';
  import { addPerson, loadPeople, people } from '../people-list.svelte';

  /** The family or around record's compact controls above Misty: who, the air between you, needs, feelings. */
  interface Props {
    circle: Circle;
  }
  let { circle }: Props = $props();


  const msg = (key: string): string => t(key as MessageKey);
  let adding = $state(false);
  let name = $state('');
  let role = $state('other');
  let failed = $state(false);

  const log = $derived(composer.circle);
  const mine = $derived(people.list.filter((p) => p.circle === circle));
  const step = $derived(composer.circle.step);
  const at = $derived(STEPS.indexOf(step));

  onMount(() => void loadPeople());

  function done(s: Step): boolean {
    if (s === 'who') return log.personId !== null;
    if (s === 'atmosphere') return Object.keys(log.atmosphere).length > 0;
    if (s === 'needs') return log.needs.length > 0;
    return composer.poured.length > 0;
  }

  /** Tapping the set digit again clears the scale: each one is optional. */
  function rate(id: (typeof ATMOSPHERE)[number], value: number): void {
    const next = { ...log.atmosphere };
    if (value === 0) delete next[id];
    else next[id] = value;
    composer.circle.atmosphere = next;
  }

  async function add(): Promise<void> {
    failed = false;
    try {
      const person = await addPerson(name, circle, role);
      if (!person) return;
      composer.circle.personId = person.id;
      adding = false;
      name = '';
      role = 'other';
    } catch {
      failed = true;
    }
  }
</script>

<div class="record" data-role="circle-record" data-circle={circle}>
  <div class="steps" role="tablist" aria-label={t('circle.steps')}>
    {#each STEPS as s (s)}
      <button type="button" role="tab" class="step" class:done={done(s)} data-step={s} aria-selected={step === s} onclick={() => (composer.circle.step = s)}>
        {msg(`circle.step.${s}`)}
      </button>
    {/each}
  </div>

  <div class="control" role="tabpanel">
    {#if step === 'who'}
      <div class="beads" role="radiogroup" aria-label={msg(`circle.step.who`)}>
        <button type="button" class="chip" role="radio" data-person="" aria-checked={log.personId === null} onclick={() => (composer.circle.personId = null)}>
          {msg(`circle.whole.${circle}`)}
        </button>
        {#each mine as p (p.id)}
          <button type="button" class="chip" role="radio" data-person={p.id} aria-checked={log.personId === p.id} onclick={() => (composer.circle.personId = p.id)}>
            {p.name}
          </button>
        {/each}
        <button type="button" class="chip add" data-role="person-add" aria-expanded={adding} onclick={() => (adding = !adding)}>+ {t('circle.add')}</button>
      </div>
      {#if adding}
        <form class="adder" onsubmit={(e) => { e.preventDefault(); void add(); }}>
          <input data-role="person-name" aria-label={t('circle.name')} placeholder={t('circle.name')} maxlength={PERSON_NAME_MAX} bind:value={name} />
          <select data-role="person-role" aria-label={t('circle.role')} bind:value={role}>
            {#each rolesOf(circle) as r (r)}<option value={r}>{msg(`circle.role.${r}`)}</option>{/each}
          </select>
          <button type="submit" class="chip" data-role="person-save" disabled={!name.trim()}>{t('circle.save')}</button>
        </form>
        {#if failed}<p class="error" role="alert">{t('log.error')}</p>{/if}
      {/if}
    {:else if step === 'atmosphere'}
      {#each ATMOSPHERE as id (id)}
        <div class="atm" data-atmosphere={id}>
          <DropScale bind:value={() => log.atmosphere[id] ?? 0, (v) => rate(id, v)} label={msg(`atmosphere.${id}`)} scale={id} />
          {#if log.atmosphere[id]}
            <button type="button" class="clear" aria-label={`${msg(`atmosphere.${id}`)}: ×`} onclick={() => rate(id, 0)}>×</button>
          {/if}
        </div>
      {/each}
    {:else if step === 'needs'}
      <NeedChips bind:needs={composer.circle.needs} label={msg(`composer.say.circle.needs`)} />
    {:else}
      <button type="button" class="chip" data-role="circle-feelings" onclick={() => (composer.circle.picking = true)}>
        {composer.poured.length ? t('circle.feelings.count').replace('{n}', String(composer.poured.length)) : t('circle.feelings.add')}
      </button>
    {/if}
  </div>

  {#if at < STEPS.length - 1}
    <button type="button" class="next" data-role="circle-next" onclick={() => (composer.circle.step = STEPS[at + 1]!)}>{t('circle.next')}</button>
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
  }
  .step,
  .chip,
  .next,
  input,
  select {
    min-height: 2.75rem;
    padding: 0 0.85rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 55%, transparent);
    cursor: pointer;
  }
  input {
    cursor: text;
    min-width: 0;
    flex: 1 1 8rem;
  }
  .step {
    min-height: 2.25rem;
    color: var(--text-dim);
  }
  .step.done {
    color: var(--text);
  }
  .step[aria-selected='true'],
  .chip[aria-checked='true'] {
    color: var(--text);
    border-color: var(--c-calm);
    background: color-mix(in oklab, var(--c-calm) 22%, var(--ink-0));
  }
  .chip:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .adder {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
    width: 100%;
  }
  .atm {
    display: flex;
    align-items: center;
  }
  .clear {
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    color: var(--text-dim);
    font-size: 1.1rem;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .next {
    color: var(--c-calm);
    border-color: var(--c-calm);
  }
  .error {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  button:focus-visible,
  input:focus-visible,
  select:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
