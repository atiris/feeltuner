<script lang="ts">
  import { OWNER_ID, nameTaken, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import GlassBead from './GlassBead.svelte';
  import KidLog from './KidLog.svelte';
  import NamePill from './NamePill.svelte';
  import PinPad from './PinPad.svelte';
  import Sheet from './Sheet.svelte';
  import { changePin, choosePin, removePin, type Pad } from './pin-flows';
  import { ownerHasPin, removeProfile, renameProfile, roster } from './profile-state.svelte';
  import { session } from './session.svelte';

  /** The other people on the device, one row each; a row's bead opens that person's sheet (name, PIN, log for, remove). */
  const others = $derived(roster.profiles.filter((p) => p.id !== session.profile.id));

  let open = $state<Profile | null>(null);
  let draft = $state('');
  let removing = $state(false);
  let pad = $state<Pad | null>(null);
  let logFor = $state<Profile | null>(null);

  /** The sheet always shows the stored person, so a rename or a PIN shows at once. */
  const person = $derived(open && (roster.profiles.find((p) => p.id === open!.id) ?? null));
  const ready = $derived(!!person && !!draft.trim() && draft.trim() !== person.name.trim() && !nameTaken(roster.profiles, draft, person.id));

  function show(p: Profile): void {
    open = p;
    draft = p.name;
    removing = false;
  }

  /** A PIN pad or the child's log replaces the sheet, so only one layer is on the screen. */
  function then(next: () => void): void {
    next();
    open = null;
  }
</script>

{#if others.length}
  <section class="glass-card" data-testid="me-household" aria-labelledby="me-household-title">
    <h3 id="me-household-title">{t('profiles.title')}</h3>
    <ul class="rows">
      {#each others as p (p.id)}
        <li data-profile={p.id}>
          <span class="drop" style:--hue={p.hue} aria-hidden="true"></span>
          <span class="who">
            <span class="name">{p.name}</span>
            <span class="hint">{[p.kind === 'child' ? t('profiles.child.tag') : '', p.pin ? t('profiles.pinOn') : ''].filter(Boolean).join(' · ')}</span>
          </span>
          <GlassBead small label={`${t('me.person.edit')}: ${p.name}`} data-role="person-open" onclick={() => show(p)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </GlassBead>
        </li>
      {/each}
    </ul>
    {#if !ownerHasPin() && others.some((p) => p.kind === 'child')}
      <p class="hint" data-testid="profiles-pin-hint">{t('profiles.pinForKids')}</p>
    {/if}
  </section>
{/if}

{#if person}
  <Sheet label={person.name} title={person.name} onclose={() => (open = null)}>
    <div class="sheet" data-testid="person-sheet">
      <NamePill bind:value={draft} label={t('profiles.name')} {ready} testid="person-name" onconfirm={() => void renameProfile(person.id, draft)} />
      {#if draft.trim() !== person.name.trim() && nameTaken(roster.profiles, draft, person.id)}<p class="hint">{t('profiles.add.taken')}</p>{/if}
      <div class="actions">
        {#if person.kind === 'child'}
          <button type="button" class="btn" onclick={() => then(() => (logFor = person))}>{t('profiles.logFor').replace('{name}', person.name)}</button>
        {/if}
        {#if person.pin}
          <button type="button" class="btn" onclick={() => then(() => (pad = changePin(person, (next) => (pad = next))))}>{t('profiles.pinChange')}</button>
          <button type="button" class="btn" onclick={() => then(() => (pad = removePin(person)))}>{t('profiles.pinClear')}</button>
        {:else}
          <button type="button" class="btn" onclick={() => then(() => (pad = choosePin(person)))}>{t('profiles.pinSet')}</button>
        {/if}
      </div>
      {#if person.id === OWNER_ID}
        <!-- the owner is never removed -->
      {:else if removing}
        <p class="hint">{t('profiles.removeConfirm').replace('{name}', person.name)}</p>
        <div class="actions">
          <button type="button" class="btn" onclick={() => then(() => void removeProfile(person.id))}>{t('profiles.removeYes')}</button>
          <button type="button" class="btn" onclick={() => (removing = false)}>{t('pin.cancel')}</button>
        </div>
      {:else}
        <button type="button" class="btn" onclick={() => (removing = true)}>{t('profiles.remove')}</button>
      {/if}
    </div>
  </Sheet>
{/if}
{#if pad}
  {#key pad}
    <PinPad title={pad.title} lockOf={pad.lockOf} confirm={pad.confirm ?? false} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}
{#if logFor}
  <KidLog child={logFor} onclose={() => (logFor = null)} />
{/if}

<style>
  section {
    margin-top: var(--s-4);
  }
  .rows {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rows li {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: 56px;
  }
  .rows li + li {
    border-top: 1px solid var(--hairline);
  }
  .who {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }
  .name {
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .drop {
    flex: none;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), hsl(var(--hue) 70% 62%);
  }
  .sheet {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--s-4);
  }
  .sheet > :global(form) {
    align-self: stretch;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
</style>
