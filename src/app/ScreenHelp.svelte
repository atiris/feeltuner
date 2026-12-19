<script lang="ts">
  import { ICON } from './icons';
  import { titleOf } from '../domain/help';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentJournalTab, currentRoute } from './router.svelte';
  import { helpHref, routeHref } from './routes';
  import { screenHelp } from './screen-help';
  import GlassBead from './GlassBead.svelte';
  import Markdown from './Markdown.svelte';
  import Sheet from './Sheet.svelte';

  /** The header's help bead: a short help for the screen in view, in a sheet over it. */
  let open = $state(false);
  const help = $derived(screenHelp(currentRoute(), currentJournalTab()));
  const source = $derived(t(`screenhelp.${help.screen}` as MessageKey));
</script>

<!-- Any link in the sheet leads to another view: the sheet steps aside for it. -->
<svelte:window onhashchange={() => (open = false)} />

<GlassBead label={t('screenhelp.open')} title={t('screenhelp.open')} pressed={open} data-testid="screen-help" aria-haspopup="dialog" onclick={() => (open = !open)}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.questions} /></svg>
</GlassBead>

{#if open}
  <Sheet label={titleOf(source)} title={titleOf(source)} onclose={() => (open = false)}>
    <div class="body" data-screen={help.screen}>
      <Markdown {source} skipTitle />
      <p class="more">
        {#if help.topic}<a class="btn" href={helpHref(help.topic)}>{titleOf(t(`help.${help.topic}` as MessageKey))}</a>{/if}
        {#if help.screen !== 'study'}<a class="btn" href={routeHref('help')}>{t('helpcenter.all')}</a>{/if}
      </p>
    </div>
  </Sheet>
{/if}

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    margin: 0;
  }
</style>
