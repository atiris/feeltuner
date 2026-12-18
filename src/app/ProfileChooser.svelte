<script lang="ts">
  import { t } from './i18n.svelte';
  import ProfileList from './ProfileList.svelte';
  import { chooseKids, enterGuest, featureOn, ownerHasPin } from './profile-state.svelte';
  import { dock } from './dock-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';

  const adult = $derived(session.profile.kind !== 'child');
  const guestOffered = $derived(!dock.kids && featureOn('family'));
</script>

<section class="block" data-testid="profile-chooser">
  <ProfileList ondone={() => (location.hash = routeHref(''))} />

  {#if adult}
    <h3 class="group-label">{t('profiles.mode')}</h3>
    <div class="row" role="radiogroup" aria-label={t('profiles.mode')} data-testid="chooser-mode">
      <button type="button" class="chip" role="radio" aria-checked={!dock.kids} onclick={() => void chooseKids(false)}>{t('firstrun.mode.adult')}</button>
      <button type="button" class="chip" role="radio" aria-checked={dock.kids} onclick={() => void chooseKids(true)}>{t('firstrun.mode.kid')}</button>
    </div>
    <p class="hint">{t('profiles.mode.hint')}</p>
  {/if}

  {#if guestOffered}
    <h3 class="group-label">{t('menu.guest')}</h3>
    <p class="hint">{t('guest.body')}</p>
    {#if !ownerHasPin()}<p class="hint">{t('guest.needPin')}</p>{/if}
    <button
      type="button"
      class="btn"
      data-testid="chooser-guest"
      disabled={!ownerHasPin()}
      onclick={async () => {
        if (await enterGuest()) location.hash = routeHref('');
      }}>{t('guest.start')}</button
    >
  {/if}

  <a class="btn" href={routeHref('me')}>{t('profiles.addOnMe')}</a>
</section>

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
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
</style>
