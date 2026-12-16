<script lang="ts">
  import type { HelpTopic } from '../domain/help';
  import { t } from './i18n.svelte';
  import { helpHref } from './routes';

  interface Props {
    topic: HelpTopic;
  }
  let { topic }: Props = $props();
</script>

<a class="help" href={helpHref(topic)} aria-label={t('helpcenter.open')} title={t('helpcenter.open')}>?</a>

<style>
  .help {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 1.6rem;
    height: 1.6rem;
    margin-left: 0.4rem;
    vertical-align: middle;
    border-radius: 50%;
    border: 1px solid rgb(255 255 255 / 0.3);
    color: var(--text-dim);
    font-size: var(--fs-0);
    font-weight: 600;
    text-decoration: none;
    position: relative;
  }
  /* A 44 px touch target around the small mark. */
  .help::before {
    content: '';
    position: absolute;
    inset: -0.6rem;
  }
  .help:hover,
  .help:focus-visible {
    color: var(--text);
    border-color: var(--text);
  }
</style>
