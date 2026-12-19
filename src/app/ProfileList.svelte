<script lang="ts">
  import { profileFill } from '../gfx/paint';
  import { OWNER_ID, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import PinPad from './PinPad.svelte';
  import { roster, switchAsksPin, switchProfile } from './profile-state.svelte';
  import { session } from './session.svelte';

  /** The people on this device as drops; a tap switches, asking for the owner's PIN first where the switch needs it (`switchNeedsOwnerPin`). `ondone` runs after a choice or a closed pad. */
  let { ondone }: { ondone?: () => void } = $props();

  let asking = $state<Profile | null>(null);

  const label = (p: Profile): string => (p.id === OWNER_ID && !p.name ? t('profiles.me') : p.name);

  async function pick(p: Profile): Promise<void> {
    if (p.id === session.profile.id) return ondone?.();
    if (switchAsksPin(p)) {
      asking = p;
      return;
    }
    await switchProfile(p.id);
    ondone?.();
  }
</script>

<ul data-testid="profile-switcher">
  {#each roster.profiles as p (p.id)}
    <li>
      <button type="button" class="who" aria-pressed={p.id === session.profile.id} data-profile={p.id} onclick={() => pick(p)}>
        <span class="drop" style:--hue={p.hue} style:--profile-fill={profileFill(p.paint)}></span>
        <span>{label(p)}</span>
      </button>
    </li>
  {/each}
</ul>

{#if asking}
  <PinPad
    title={t('pin.enter')}
    lockOf={OWNER_ID}
    submit={(pin) => switchProfile(asking!.id, pin)}
    onclose={() => {
      asking = null;
      ondone?.();
    }}
  />
{/if}

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
    gap: 0.5rem;
  }
  .who {
    width: 100%;
    min-height: 6rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    font: inherit;
    color: var(--text);
    border-radius: var(--r-card);
    border: 1px solid var(--card-line);
    background: var(--card-fill);
    cursor: pointer;
  }
  .who[aria-pressed='true'] {
    color: var(--solid-ink);
    border-color: transparent;
    background: var(--solid-fill);
  }
  .drop {
    width: 2.6rem;
    height: 2.6rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), var(--profile-fill, oklch(var(--family-l) var(--family-c) var(--hue)));
  }
</style>
