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
  <ProfileList ondone={() => (location.hash = routeHref(''))} />
  {#if isGuest()}<p class="hint">{t('guest.ends')}</p>{/if}

  {#if family}
    <button type="button" class="btn" data-testid="chooser-add" onclick={() => (adding = true)}>{t('profiles.addChild')}</button>
  {/if}
</section>

{#if adding}
  <AddPerson onclose={() => (adding = false)} />
{/if}

<style>
  .block {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
  }
  .block > :global(ul) {
    width: 100%;
  }
</style>
