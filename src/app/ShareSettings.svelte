<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { getNeedsStatus, setNeedsStatus } from '../data/share';
  import { OWNER_ID } from '../domain/profile';
  import { cleanNeeds, type ShareLevel } from '../domain/share';
  import { t } from './i18n.svelte';
  import NeedChips from './NeedChips.svelte';
  import { chooseShareDefault, featureOn, ownerHasPin } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { shareOut } from './share-out';
  import { activeId, session } from './session.svelte';
  import ShareLevelPicker from './ShareLevelPicker.svelte';

  let level = $state<ShareLevel>(session.profile.shareDefault ?? 'private');
  let needs = $state<string[]>([]);

  onMount(() => {
    void getDb()
      .then((db) => getNeedsStatus(db, activeId()))
      .then((s) => (needs = s?.needs ?? []))
      .catch(() => {});
  });

  async function saveNeeds(): Promise<void> {
    await setNeedsStatus(await getDb(), activeId(), cleanNeeds($state.snapshot(needs)));
    void shareOut();
  }
</script>

<section class="block" data-testid="share-settings" aria-labelledby="share-settings-title">
  <h3 id="share-settings-title">{t('share.settings.title')}</h3>
  <p class="muted">{t('share.default.hint')}</p>
  <ShareLevelPicker bind:level onchange={() => void chooseShareDefault(level)} />
  <h4>{t('share.status.title')}</h4>
  <p class="muted">{t('share.status.hint')}</p>
  <NeedChips bind:needs onchange={() => void saveNeeds()} />
  <a class="btn" href={routeHref('people')} data-testid="open-people">{t('people.open')}</a>
  {#if session.profile.id === OWNER_ID && featureOn('intimate')}
    {#if ownerHasPin()}
      <a class="btn" href={routeHref('intimate')} data-testid="open-intimate">{t('intimate.open')}</a>
    {:else}
      <p class="muted">{t('intimate.needPin')}</p>
    {/if}
  {/if}
</section>

<style>
  .block {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
    margin-top: 1.4rem;
  }
  h3,
  h4 {
    margin: 0;
    font-weight: 600;
  }
  h3 {
    font-size: var(--fs-1);
  }
  h4 {
    font-size: var(--fs-0);
    margin-top: 0.4rem;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .btn {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    text-decoration: none;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
</style>
