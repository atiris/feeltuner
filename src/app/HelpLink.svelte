<script lang="ts">
  import type { HelpTopic } from '../domain/help';
  import { t } from './i18n.svelte';
  import { helpHref } from './routes';

  interface Props {
    topic: HelpTopic;
  }
  let { topic }: Props = $props();
</script>

<a class="help" href={helpHref(topic)} aria-label={t('helpcenter.open')} title={t('helpcenter.open')}><span>?</span></a>

<style>
  /* A 44 px target around the small mark. */
  .help {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 2.75rem;
    height: 2.75rem;
    margin: -0.55rem -0.55rem -0.55rem -0.15rem;
    vertical-align: middle;
    color: var(--text-dim);
    font-size: var(--fs-0);
    font-weight: 600;
    text-decoration: none;
  }
  .help span {
    display: grid;
    place-items: center;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    border: 1px solid rgb(255 255 255 / 0.3);
  }
  .help:hover,
  .help:focus-visible {
    color: var(--text);
  }
  .help:hover span,
  .help:focus-visible span {
    border-color: var(--text);
  }
</style>
