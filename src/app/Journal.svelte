<script lang="ts">
  import { dock } from './dock-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentJournalTab } from './router.svelte';
  import { journalHref, type JournalTab } from './routes';
  import { featureOn } from './profile-state.svelte';
  import { isGuest } from './session.svelte';
  import AnchorShelf from './AnchorShelf.svelte';
  import City from './City.svelte';
  import JournalEntries from './JournalEntries.svelte';

  const TABS: { id: JournalTab; key: MessageKey }[] = [
    { id: 'entries', key: 'journal.tab.entries' },
    { id: 'stats', key: 'journal.tab.stats' },
    { id: 'city', key: 'nav.city' },
  ];

  /** The patterns are for grown-ups; a kid's journal keeps the entries and the city. */
  const tabs = $derived(TABS.filter((tab) => tab.id !== 'stats' || !dock.kids));
  const current = $derived(tabs.some((tab) => tab.id === currentJournalTab()) ? currentJournalTab() : 'entries');
</script>

<div class="seg tablist" role="tablist" aria-label={t('nav.journal')}>
  {#each tabs as tab (tab.id)}
    <a role="tab" href={journalHref(tab.id)} aria-selected={current === tab.id} data-tab={tab.id}>{t(tab.key)}</a>
  {/each}
</div>

{#if current === 'entries'}
  {#if featureOn('anchors') && !isGuest()}<AnchorShelf />{/if}
  <JournalEntries />
{:else}
  <City view={current === 'city' ? 'map' : 'stats'} />
{/if}

<style>
  .tablist {
    margin-bottom: 0.8rem;
  }
  .tablist > a {
    display: grid;
    place-items: center;
    text-decoration: none;
  }
</style>
