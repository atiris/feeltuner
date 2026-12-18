<script lang="ts">
  import { t } from './i18n.svelte';
  import AddPerson from './AddPerson.svelte';
  import GuestStart from './GuestStart.svelte';
  import ProfileList from './ProfileList.svelte';
  import { featureOn } from './profile-state.svelte';
  import { dock } from './dock-state.svelte';
  import { routeHref } from './routes';
  import { isGuest } from './session.svelte';

  /** The people on the device. Nothing here changes the profile in use: its mode lives on its own profile page. */
  const family = $derived(!dock.kids && !isGuest() && featureOn('family'));
  let sheet = $state<'add' | 'guest' | null>(null);
  const close = (): void => {
    sheet = null;
  };
</script>

<section class="block" data-testid="profile-chooser">
  <ProfileList ondone={() => (location.hash = routeHref(''))} />
  {#if isGuest()}<p class="hint">{t('guest.ends')}</p>{/if}

  {#if family}
    <button type="button" class="btn" data-testid="chooser-add" onclick={() => (sheet = 'add')}>{t('profiles.addOnMe')}</button>

    <h3 class="group-label">{t('menu.guest')}</h3>
    <p class="hint">{t('guest.short')}</p>
    <button type="button" class="btn" data-testid="chooser-guest" onclick={() => (sheet = 'guest')}>{t('guest.start')}</button>
  {/if}
</section>

{#if sheet === 'add'}
  <AddPerson onclose={close} />
{:else if sheet === 'guest'}
  <GuestStart onclose={close} />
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
  h3 {
    margin: 0.8rem 0 0;
  }
</style>
