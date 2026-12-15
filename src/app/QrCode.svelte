<script lang="ts">
  import { qrMatrix, qrPath } from '../sync/qr';
  import { t } from './i18n.svelte';

  interface Props {
    /** Parts of one message; several are shown one after another. */
    frames: string[];
    label: string;
  }
  let { frames, label }: Props = $props();

  /** Long enough for a scanner to lock onto each part. */
  const PART_MS = 1400;
  let part = $state(0);

  $effect(() => {
    const n = frames.length;
    part = 0;
    if (n < 2) return;
    const timer = setInterval(() => (part = (part + 1) % n), PART_MS);
    return () => clearInterval(timer);
  });

  const matrix = $derived(qrMatrix(frames[part] ?? ''));
</script>

<figure class="qr" data-testid="qr-code">
  <svg viewBox="0 0 {matrix.length} {matrix.length}" role="img" aria-label={label} shape-rendering="crispEdges">
    <rect width={matrix.length} height={matrix.length} fill="#fff" />
    <path d={qrPath(matrix)} fill="#000" />
  </svg>
  {#if frames.length > 1}
    <figcaption>{t('people.part').replace('{i}', String(part + 1)).replace('{n}', String(frames.length))}</figcaption>
  {/if}
</figure>

<style>
  .qr {
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
  }
  svg {
    width: min(18rem, 78vw);
    height: auto;
    border-radius: 0.9rem;
  }
  figcaption {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
</style>
