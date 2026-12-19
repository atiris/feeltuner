<script lang="ts">
  import { profileFill, profileInk } from '../gfx/paint';
  import { ICON } from './icons';
  import { session } from './session.svelte';
  import GlassBead from './GlassBead.svelte';
  import MenuDrop from './MenuDrop.svelte';
  import ScreenHelp from './ScreenHelp.svelte';
  import { dock } from './dock-state.svelte';

  /**
   * The one page header (`.specify/home-and-records.md`, Page frame): at the left the app's
   * logo on home, the back bead elsewhere, at the right the help bead and the menu bead - and between them
   * `<context> - <place>` in the display font. It stays fixed at the top; the content scrolls below it.
   */
  interface Props {
    /** Whose page this is: the app's name, or a profile's on its own pages. */
    context: string;
    /** Where the person is: home's question or the route's title. */
    place: string;
    /** The link and name at the left; `back` draws the back bead, otherwise the logo. */
    bead: { href: string; label: string; back: boolean; onclick?: (e: MouseEvent) => void };
  }
  let { context, place, bead }: Props = $props();
</script>

<header class="frame" data-frame="head">
  <div class="row">
    <GlassBead href={bead.href} label={bead.label} onclick={bead.onclick} data-testid={bead.back ? 'home-link' : 'site-mark'}>
      {#if bead.back}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.back} /></svg>
      {:else}
        <span class="profile-drop" style:color={session.profile.paint ? profileInk(session.profile.paint) : undefined} style:--hue={session.profile.hue} style:--profile-fill={profileFill(session.profile.paint)} aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d={ICON.wave} /></svg>
        </span>
      {/if}
    </GlassBead>
    <h1 tabindex="-1">
      <span class="context">{context}</span><span class="dash">{' – '}</span>{place}
    </h1>
    <ScreenHelp />
    <MenuDrop expanded={dock.open} controls="menu-drawer" onclick={() => (dock.open = !dock.open)} />
  </div>
</header>

<style>
  /* A clear frosted band that fades out at its lower edge: content scrolls away beneath it. */
  .frame {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 5;
    padding: calc(var(--safe-top) + var(--s-3)) calc(var(--safe-right) + var(--space)) 20px
      calc(var(--safe-left) + var(--space));
    /* The frame surface, shared with the footer band: the liquid shows through, content scrolling beneath is softened and stays behind the title. */
    background: var(--bar);
    backdrop-filter: blur(10px);
    mask-image: linear-gradient(to bottom, #000 70%, transparent);
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--s-3);
  }
  .row > :global(.bead) {
    flex: none;
  }
  .profile-drop {
    display: grid;
    place-items: center;
    color: var(--drop-ink);
  }
  /* The logo wave stays a quiet mark: the drop's glass carries the bead, not the line. */
  .profile-drop svg {
    opacity: 0.55;
  }
  h1 {
    margin: 0;
    min-width: 0;
    font-family: var(--font-display);
    flex: 1;
    /* A narrow phone sets the title one step smaller, over two balanced lines when it needs them. */
    font-size: clamp(16px, 4.9vw, var(--fs-title));
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  h1:focus {
    outline: none;
  }
  .context,
  .dash {
    font-weight: 500;
  }
  @media (min-width: 900px) {
    .row {
      max-width: var(--page-w);
      margin-inline: auto;
    }
  }
</style>
