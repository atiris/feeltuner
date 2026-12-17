<script lang="ts">
  import { t } from './i18n.svelte';
  import ProfileList from './ProfileList.svelte';
  import { chooseKids, enterGuest, featureOn, ownerHasPin } from './profile-state.svelte';
  import { dock } from './dock-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';

  const adult = $derived(session.profile.kind !== 'child');
  const guestOffered = $derived(!dock.kids && featureOn('family') && ownerHasPin());
</script>

<section class="block" data-testid="profile-chooser">
  <ProfileList ondone={() => (location.hash = routeHref(''))} />

  {#if adult}
    <h3>{t('profiles.mode')}</h3>
    <div class="row" role="group" aria-label={t('profiles.mode')} data-testid="chooser-mode">
      <button type="button" class="btn" aria-pressed={!dock.kids} onclick={() => void chooseKids(false)}>{t('firstrun.mode.adult')}</button>
      <button type="button" class="btn" aria-pressed={dock.kids} onclick={() => void chooseKids(true)}>{t('firstrun.mode.kid')}</button>
    </div>
    <p class="muted">{t('profiles.mode.hint')}</p>
  {/if}

  {#if guestOffered}
    <h3>{t('menu.guest')}</h3>
    <p class="muted">{t('guest.body')}</p>
    <button
      type="button"
      class="btn"
      data-testid="chooser-guest"
      onclick={async () => {
        if (await enterGuest()) location.hash = routeHref('');
      }}>{t('guest.start')}</button
    >
  {/if}

  <p class="muted"><a href={routeHref('me')}>{t('profiles.addOnMe')}</a></p>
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
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .row [aria-pressed='true'] {
    border-color: var(--c-calm);
    color: var(--text);
  }
</style>
