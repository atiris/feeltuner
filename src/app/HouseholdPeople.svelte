<script lang="ts">
  import { profileFill } from '../gfx/paint';
  import { ICON } from './icons';
  import { nameTaken, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import GlassBead from './GlassBead.svelte';
  import KidLog from './KidLog.svelte';
  import ConfirmField from './ConfirmField.svelte';
  import PinPad from './PinPad.svelte';
  import Sheet from './Sheet.svelte';
  import { writerPad, type Pad } from './pin-flows';
  import WriterChoice from './WriterChoice.svelte';
  import { ownerHasPin, removeProfile, renameProfile, roster } from './profile-state.svelte';
  import { session } from './session.svelte';

  /** The owner's children on the device, one row each; a row's bead opens that child's sheet (name, log for, who writes, remove). */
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
          <span class="drop" style:--hue={p.hue} style:--profile-fill={profileFill(p.paint)} aria-hidden="true"></span>
          <span class="who">
            <span class="name">{p.name}</span>
            {#if p.kind === 'child'}<span class="hint">{t('profiles.child.tag')}</span>{/if}
          </span>
          <GlassBead small label={`${t('me.person.edit')}: ${p.name}`} data-role="person-open" onclick={() => show(p)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.next} /></svg>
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
      <ConfirmField bind:value={draft} label={t('profiles.name')} {ready} testid="person-name" onconfirm={() => void renameProfile(person.id, draft)} />
      {#if draft.trim() !== person.name.trim() && nameTaken(roster.profiles, draft, person.id)}<p class="hint">{t('profiles.add.taken')}</p>{/if}
      <div class="actions">
        {#if person.kind === 'child'}
          <button type="button" class="btn" onclick={() => then(() => (logFor = person))}>{t('profiles.logFor').replace('{name}', person.name)}</button>
        {/if}
      </div>
      {#if person.kind === 'child'}
        <div>
          <WriterChoice
            writer={person.writer ?? 'parent'}
            onpick={(w) => {
              if (w !== (person.writer ?? 'parent')) then(() => (pad = writerPad(person.id, w)));
            }}
          />
        </div>
      {/if}
      {#if removing}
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
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), var(--profile-fill, oklch(var(--family-l) var(--family-c) var(--hue)));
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
