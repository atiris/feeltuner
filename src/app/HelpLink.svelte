<script lang="ts">
  import { ICON } from './icons';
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
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.questions} /></svg>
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
