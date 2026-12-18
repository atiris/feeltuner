<script lang="ts">
  import type { HelpTopic } from '../domain/help';
  import { t } from './i18n.svelte';
  import { helpHref } from './routes';
  import GlassBead from './GlassBead.svelte';

  interface Props {
    topic: HelpTopic;
  }
  let { topic }: Props = $props();
</script>

<span class="help">
  <GlassBead small href={helpHref(topic)} label={t('helpcenter.open')} title={t('helpcenter.open')}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 9.2a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.7M12 17h.01" /></svg>
  </GlassBead>
</span>

<style>
  /* The small bead sits on a heading or a row line without growing it. */
  .help {
    display: inline-flex;
    flex: none;
    margin-block: -0.4rem;
    vertical-align: middle;
  }
</style>
