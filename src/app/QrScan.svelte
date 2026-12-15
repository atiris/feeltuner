<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { Assembler, readQr, type Assembled } from '../sync/qr';
  import { t } from './i18n.svelte';

  interface Props {
    onresult: (msg: Assembled) => void;
    onclose: () => void;
  }
  let { onresult, onclose }: Props = $props();

  const TICK_MS = 250;
  let video = $state<HTMLVideoElement>();
  let progress = $state<{ have: number; total: number } | null>(null);
  let failed = $state(false);
  let stream: MediaStream | null = null;
  let timer = 0;
  let busy = false;
  const canvas = document.createElement('canvas');
  const asm = new Assembler();

  async function tick(): Promise<void> {
    if (busy || !video || video.readyState < 2) return;
    busy = true;
    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d', { willReadFrequently: true })?.drawImage(video, 0, 0);
      const text = await readQr(canvas);
      const got = text ? asm.add(text) : null;
      if (got && 'kind' in got) {
        stop();
        onresult(got);
      } else if (got) progress = got;
    } catch {
      // A frame the decoder cannot read; the next one may.
    } finally {
      busy = false;
    }
  }

  function stop(): void {
    clearInterval(timer);
    for (const track of stream?.getTracks() ?? []) track.stop();
    stream = null;
  }

  onMount(() => {
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!video) return stop();
        video.srcObject = stream;
        await video.play();
        timer = window.setInterval(() => void tick(), TICK_MS);
      } catch {
        failed = true;
      }
    })();
  });
  onDestroy(stop);
</script>

<div class="scan" data-testid="qr-scan">
  {#if failed}
    <p class="error" role="alert">{t('people.noCamera')}</p>
  {:else}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} playsinline muted></video>
    <p class="muted" aria-live="polite">
      {progress
        ? t('people.part').replace('{i}', String(progress.have)).replace('{n}', String(progress.total))
        : t('people.scanHint')}
    </p>
  {/if}
  <button type="button" class="btn soft" onclick={onclose}>{t('people.cancel')}</button>
</div>

<style>
  .scan {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  video {
    width: min(20rem, 82vw);
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: 1rem;
    background: rgb(0 0 0 / 0.4);
  }
  p {
    margin: 0;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .error {
    color: var(--c-threat);
  }
  .btn {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.18);
    background: none;
    cursor: pointer;
  }
</style>
