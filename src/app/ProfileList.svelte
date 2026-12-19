<script lang="ts">
  import { profileFill } from '../gfx/paint';
  import { seedOf } from '../gfx/variation';
  import { dropShape } from './drop-style';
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

  /** Each drop wobbles between its own two outlines like an option drop (`OptionDrop.svelte`), out of step with the others. */
  const wobble = (id: string): string => {
    const own = seedOf(`profile:${id}`);
    return `--shape: ${dropShape(own)}; --sway: ${dropShape(own ^ 0x5bd1e995)}; --delay: ${-(own % 8)}s; --k: ${0.7 + (own % 60) / 100}`;
  };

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
        <span class="drop" style={wobble(p.id)} style:--hue={p.hue} style:--profile-fill={profileFill(p.paint)}>
          {#if p.kind === 'child'}
            <svg viewBox="0 0 24 24" aria-hidden="true"
              ><circle class="eye" cx="8.6" cy="9.6" r="1.6" /><circle class="eye" cx="15.4" cy="9.6" r="1.6" /><path d="M7.4 13.8q4.6 4.6 9.2 0" /></svg
            >
          {/if}
        </span>
        <span>{label(p)}</span>
      </button>
    </li>
  {/each}
  {#if guestCard}
    <li>
      <button type="button" class="who" aria-pressed={isGuest()} data-testid="profile-guest" onclick={() => (isGuest() ? ondone?.() : (lending = true))}>
        <span class="drop guest" style={wobble('guest')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.questions} /></svg></span>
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
  /* The option drop's glass and wobble, in the profile's colour. */
  .drop {
    width: 3.8rem;
    height: 3.8rem;
    display: grid;
    place-items: center;
    border-radius: var(--shape);
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%), var(--profile-fill, oklch(var(--family-l) var(--family-c) var(--hue)));
    box-shadow:
      inset 0 1.5px 0 rgb(var(--glint) / 0.45),
      inset 0 0 0 1px rgb(var(--glint) / 0.22),
      inset -4px -6px 10px rgb(var(--shade) / 0.18),
      0 4px 10px rgb(var(--shade) / 0.22);
  }
  @media (prefers-reduced-motion: no-preference) {
    .drop {
      animation: wobble calc(7s * var(--k)) ease-in-out var(--delay) infinite alternate;
    }
    @keyframes wobble {
      to {
        border-radius: var(--sway);
      }
    }
  }
  /* The guest is nobody in particular: a grey drop with a question mark. */
  .drop.guest {
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%), oklch(0.72 0 0);
  }
  .drop svg {
    width: 72%;
    height: 72%;
    fill: none;
    stroke: var(--drop-ink);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .drop .eye {
    fill: var(--drop-ink);
    stroke: none;
  }
</style>
