<script lang="ts">
  import { ICON } from './icons';
  import { fade } from 'svelte/transition';
  import DayDrop from './DayDrop.svelte';
  import GlassBead from './GlassBead.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { dismissReward, reward } from './reward-state.svelte';

  const msg = (key: string): string => t(key as MessageKey);

  function keys(e: KeyboardEvent): void {
    if (e.key === 'Escape' && reward.current) dismissReward();
  }
</script>

<svelte:window onkeydown={keys} />

<!-- Never blocks: it floats above the view, fades on its own, and a tap ends it early. -->
<div class="reward-spot" aria-live="polite">
  {#if reward.current}
    {@const m = reward.current}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="moment" data-testid="reward-moment" onclick={dismissReward} out:fade={{ duration: 400 }}>
      {#if m.day}
        <span class="drop"><DayDrop day={m.day} size={44} sticker={m.sticker} /></span>
      {/if}
      <span class="lines">
        {#if m.day}<span>{m.for ? t(m.sticker ? 'reward.sticker.for' : 'reward.day.for').replace('{name}', m.for) : t(m.sticker ? 'reward.sticker' : 'reward.day')}</span>{/if}
        {#each m.blends as b (b.blendId)}
          <span class="blend">{t('reward.blend').replace('{name}', msg(`blend.${b.blendId}.name`))}</span>
        {/each}
      </span>
      <GlassBead small label={t('misty.notice.close')} onclick={dismissReward}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
      </GlassBead>
    </div>
  {/if}
</div>

<style>
  .reward-spot {
    position: fixed;
    left: 50%;
    top: calc(var(--header-h) + var(--safe-top));
    transform: translateX(-50%);
    z-index: 60;
    width: max-content;
    max-width: calc(100vw - 2rem);
    pointer-events: none;
  }
  .moment {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0.5rem 1.1rem 0.5rem 0.6rem;
    border-radius: 999px;
    border: 1px solid var(--sheet-line);
    background: var(--sheet-fill);
    backdrop-filter: blur(18px);
    color: var(--text);
    text-align: start;
    pointer-events: auto;
  }
  .drop {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }
  .lines {
    display: grid;
    gap: 0.1rem;
  }
  .blend {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  @media (prefers-reduced-motion: no-preference) {
    /* The pill swells out of the top like a drop leaving a tap, the drop lands with a wobble. */
    .moment {
      animation: swell var(--dur-pour) var(--ease-spring) both;
    }
    .drop {
      animation: land 900ms var(--ease-spring) 120ms both;
    }
    @keyframes swell {
      from {
        transform: translateY(-120%) scale(0.6, 0.9);
        opacity: 0;
      }
    }
    @keyframes land {
      0% {
        transform: translateY(-60px) scale(0.5, 1.3);
        opacity: 0;
      }
      45% {
        transform: translateY(0) scale(1.25, 0.8);
        opacity: 1;
      }
      70% {
        transform: scale(0.92, 1.08);
      }
      100% {
        transform: none;
      }
    }
  }
</style>
