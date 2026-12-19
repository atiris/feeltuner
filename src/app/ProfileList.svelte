<script lang="ts">
  import { profileFill } from '../gfx/paint';
  import { OWNER_ID, type Profile } from '../domain/profile';
  import GuestStart from './GuestStart.svelte';
  import { t } from './i18n.svelte';
  import { ICON } from './icons';
  import { lock } from './lock-state.svelte';
  import PinPad from './PinPad.svelte';
  import { featureOn, roster, switchAsksPin, switchProfile } from './profile-state.svelte';
  import { isGuest, session } from './session.svelte';

  /**
   * The people on this device as cards; a tap switches, asking for the owner's PIN first where the
   * switch needs it (`switchNeedsOwnerPin`). The guest card follows them: the unlocked owner starts
   * guest mode from it, and it stays lit while the guest uses the device. `ondone` runs after a
   * choice or a closed pad or sheet.
   */
  let { ondone }: { ondone?: () => void } = $props();

  let asking = $state<Profile | null>(null);
  let lending = $state(false);

  const label = (p: Profile): string => (p.id === OWNER_ID && !p.name ? t('profiles.me') : p.name);
  const guestCard = $derived(isGuest() || (session.profile.id === OWNER_ID && !lock.locked && featureOn('family')));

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
        <span class="drop" style:--hue={p.hue} style:--profile-fill={profileFill(p.paint)}>
          {#if p.kind === 'child'}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 9.5h.01M15.5 9.5h.01M7.5 13.5q4.5 4.5 9 0" /></svg>
          {/if}
        </span>
        <span>{label(p)}</span>
      </button>
    </li>
  {/each}
  {#if guestCard}
    <li>
      <button type="button" class="who" aria-pressed={isGuest()} data-testid="profile-guest" onclick={() => (isGuest() ? ondone?.() : (lending = true))}>
        <span class="drop guest"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.questions} /></svg></span>
        <span>{t('profiles.guest')}</span>
      </button>
    </li>
  {/if}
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

{#if lending}
  <GuestStart
    onclose={() => {
      lending = false;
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
    min-height: 8.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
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
    width: 3.2rem;
    height: 3.2rem;
    display: grid;
    place-items: center;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), var(--profile-fill, oklch(var(--family-l) var(--family-c) var(--hue)));
  }
  /* The guest is nobody in particular: a grey drop with a question mark. */
  .drop.guest {
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), oklch(0.62 0 0);
  }
  .drop svg {
    width: 70%;
    height: 70%;
    fill: none;
    stroke: oklch(0.22 0 0 / 0.8);
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
