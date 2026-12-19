<script lang="ts">
  import { t } from './i18n.svelte';
  import AddPerson from './AddPerson.svelte';
  import ProfileList from './ProfileList.svelte';
  import { featureOn } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { isGuest, session } from './session.svelte';
  import { OWNER_ID } from '../domain/profile';

  /** The people on the device. Nothing here changes the profile in use: its mode lives on its own profile page. */
  // Only the owner adds a child; the guest card in the list lends the device to a guest.
  const family = $derived(session.profile.id === OWNER_ID && featureOn('family'));
  let adding = $state(false);
</script>

<section class="block" data-testid="profile-chooser">
  <ProfileList ondone={() => (location.hash = routeHref(''))} onadd={family ? () => (adding = true) : undefined} />
  {#if isGuest()}<p class="hint">{t('guest.ends')}</p>{/if}
</section>

{#if adding}
  <AddPerson onclose={() => (adding = false)} />
{/if}

<style>
  /* The cards sit in the middle of the page while it has the room, else from the top. */
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-block: auto;
    text-align: center;
  }</style>
