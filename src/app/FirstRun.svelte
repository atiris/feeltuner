<script module lang="ts">
  import { startRelayBackupSync } from '../sync/relay-backup';

  // App.svelte imports the welcome at boot: the automatic relay backup starts with the app.
  startRelayBackupSync();
</script>

<script lang="ts">
  import { t } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { closeFirstRun } from './first-run.svelte';
  import { addProfile, chooseKids, initProfiles, renameProfile, switchProfile } from './profile-state.svelte';
  import { ai, enableAi, initAi } from './ai-state.svelte';
  import { currentLang } from './i18n.svelte';
  import { session } from './session.svelte';
  import { MODEL_NAME } from '../ai/local-model';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import MistyIntro from './MistyIntro.svelte';
  import RelaySettings from './RelaySettings.svelte';
  import StorageSettings from './StorageSettings.svelte';
  import BackupImport from './BackupImport.svelte';
  import { storageProviders } from '../storage';
  import { backupStatus, connectedStorage } from '../storage/backup-sync';
  import { onMount } from 'svelte';

  /** Misty arrives, says hello, asks the language and goes home first; the rest he asks from there. The AI question only when the device can run one. */
  const STEPS = ['home', 'who', 'ai'] as const;
  let step = $state(0);
  /** A new phone restores its backup from the person's own storage instead of starting blank. */
  const canRestore = storageProviders().length > 0;
  /** Where the backup comes from: the own storage or the relay. */
  let restoring = $state<'storage' | 'relay' | 'file' | null>(null);
  let pickedFile = $state<File | undefined>();
  onMount(() => {
    void initAi();
    // Back from the provider's consent page: a connected storage with the backup off resumes the restore.
    if (canRestore)
      void Promise.all([connectedStorage(), backupStatus()])
        .then(([found, status]) => {
          if (found && !status.on) {
            step = 1;
            restoring = 'storage';
          }
        })
        .catch(() => {});
  });

  async function restored(): Promise<void> {
    await initProfiles();
    closeFirstRun();
  }
  const askAi = $derived(ai.ready && ai.runtime !== null && !ai.enabled);
  const last = $derived(STEPS[step] === 'ai' || (STEPS[step] === 'who' && !askAi));
  /** What the person wants to be called; a child's nickname makes a child profile, an adult's renames the owner. */
  let name = $state('');
  /** The confirm drop bursts into droplets, then the welcome goes on. */
  let bursting = $state(false);
  const BURST_MS = 400;

  function confirmName(e: SubmitEvent): void {
    e.preventDefault();
    if (bursting) return;
    bursting = true;
    window.setTimeout(() => {
      bursting = false;
      next();
    }, BURST_MS);
  }
  const megabytes = $derived(new Intl.NumberFormat(currentLang()).format(Math.round((ai.size ?? 0) / 1e6)));
  const aiBody = $derived(
    ai.runtime === 'browser'
      ? t('firstrun.ai.browser')
      : t('firstrun.ai.local').replace('{name}', MODEL_NAME).replace('{mb}', megabytes),
  );

  async function finish(download = false): Promise<void> {
    const called = name.trim();
    if (called) {
      try {
        if (dock.kids) {
          await chooseKids(false);
          const child = await addProfile(called, 'child', 120);
          await switchProfile(child.id);
        } else {
          await renameProfile(session.profile.id, called);
        }
      } catch {
        // Not stored: the owner stays as is.
      }
    }
    // The download goes on in the background; Misty tells when it is done.
    if (download) void enableAi(true);
    closeFirstRun();
  }

  function next(): void {
    if (last) void finish();
    else step += 1;
  }

  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && document.querySelectorAll('[role=dialog]').length === 1 && closeFirstRun()} />

<div use:portal>
  <div class="firstrun" role="dialog" aria-modal="true" aria-label={t('firstrun.label')} data-step={STEPS[step]}>
    <button class="skip" data-testid="firstrun-skip" onclick={closeFirstRun}>{t('firstrun.skip')}</button>

    <MistyIntro asking={STEPS[step] === 'home'} onhome={() => (step = 1)} />

    {#if STEPS[step] !== 'home'}
      <div class="body">
        <div class="card">
          {#if restoring === 'storage'}
            <StorageSettings restore ondone={() => void restored()} />
            <button class="btn" onclick={() => (restoring = null)}>{t('firstrun.back')}</button>
          {:else if restoring === 'file'}
            <BackupImport file={pickedFile} ondone={() => void restored()} />
            <button class="btn" onclick={() => (restoring = null)}>{t('firstrun.back')}</button>
          {:else if restoring === 'relay'}
            <RelaySettings restore fresh ondone={() => void restored()} />
            <button class="btn" onclick={() => (restoring = null)}>{t('firstrun.back')}</button>
          {:else if STEPS[step] === 'who'}
            <h2>{t('firstrun.who.title')}</h2>
            <div class="choices">
              {#each [false, true] as kid (kid)}
                <button class="choice" aria-pressed={dock.kids === kid} onclick={() => chooseKids(kid)}>
                  {#if kid}<FaceDrop concept="joy" size={84} />{:else}<DropDot concepts={['calm']} size={84} />{/if}
                  <strong>{t(kid ? 'firstrun.mode.kid' : 'firstrun.mode.adult')}</strong>
                  <span>{t(kid ? 'firstrun.mode.kid.hint' : 'firstrun.mode.adult.hint')}</span>
                </button>
              {/each}
            </div>
            <!-- One pill: the name and its drop; Enter or a tap confirms with the keyboard still open. -->
            <form class="kidname" onsubmit={confirmName}>
              <label for="firstrun-name">{t(dock.kids ? 'firstrun.kid.name' : 'firstrun.who.name')}</label>
              <div class="pill">
                <input
                  id="firstrun-name"
                  type="text"
                  bind:value={name}
                  maxlength="30"
                  autocomplete="off"
                  enterkeyhint="done"
                  data-testid="firstrun-name"
                />
                <button
                  class="confirm"
                  class:bursting
                  type="submit"
                  aria-label={t('firstrun.name.confirm')}
                  data-testid="firstrun-name-confirm"
                  onpointerdown={(e) => e.preventDefault()}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
                  {#each [0, 1, 2, 3, 4, 5] as i (i)}<span class="droplet" style:--a="{i * 60 + 15}deg" aria-hidden="true"></span>{/each}
                </button>
              </div>
            </form>
            {#if dock.kids}<p class="hint">{t('firstrun.kid.hint')}</p>{/if}
            <div class="restores">
              {#if canRestore}
                <button class="btn" data-testid="firstrun-restore" onclick={() => (restoring = 'storage')}>{t('storage.restore')}</button>
              {/if}
              <button class="btn" data-testid="firstrun-restore-relay" onclick={() => (restoring = 'relay')}>
                {t('relayBackup.restore')}
              </button>
              <!-- The picker opens at once; the chosen file then waits in the import view. -->
              <label class="btn file">
                {t('firstrun.restore.file')}
                <input
                  type="file"
                  accept=".ftbackup,.json,application/json"
                  data-testid="firstrun-restore-file"
                  onchange={(e) => {
                    pickedFile = e.currentTarget.files?.[0];
                    e.currentTarget.value = '';
                    if (pickedFile) restoring = 'file';
                  }}
                />
              </label>
            </div>
          {:else}
            <h2>{t('firstrun.ai.title')}</h2>
            <p class="hint" data-testid="firstrun-ai-body">{aiBody}</p>
            <p class="hint">{t('firstrun.ai.how')}</p>
            <p class="hint">{t('firstrun.ai.private')}</p>
            <div class="actions">
              <button class="btn" data-testid="firstrun-ai-yes" onclick={() => void finish(true)}>{t('firstrun.ai.yes')}</button>
              <button class="btn" data-testid="firstrun-ai-no" onclick={() => void finish()}>{t('firstrun.ai.no')}</button>
            </div>
            <p class="small">{t('firstrun.ai.later')}</p>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .firstrun {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + 3.5rem) calc(var(--safe-right) + var(--space)) calc(var(--safe-bottom) + var(--space))
      calc(var(--safe-left) + var(--space));
  }
  .body {
    position: relative;
    flex: 1;
    max-width: 32rem;
    width: 100%;
    margin: 0 auto;
    padding-bottom: 1rem;
    /* Only the card takes touches; the water around it stays the pond's. */
    pointer-events: none;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    padding: 1.2rem 1.1rem;
    border-radius: 1.6rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: color-mix(in oklab, var(--ink-1) 62%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 18px 40px -18px rgb(0 0 0 / 0.6);
    backdrop-filter: blur(14px);
    pointer-events: auto;
  }
  h2 {
    margin: 0;
    font-size: var(--fs-3);
  }
  .kidname {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: 0.8rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .pill {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.2rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .pill:focus-within {
    border-color: var(--c-calm);
  }
  .pill input {
    flex: 1;
    min-width: 0;
    font: inherit;
    font-size: var(--fs-1);
    color: var(--text);
    padding: 0.5rem 0.7rem;
    border: 0;
    background: none;
    outline: none;
  }
  /* The confirm is a small calm drop with a check; on confirm it bursts into droplets. */
  .confirm {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50% 50% 50% 50% / 56% 56% 44% 44%;
    background: none;
    color: var(--ink-0);
    cursor: pointer;
  }
  .confirm::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(circle at 35% 30%, color-mix(in oklab, var(--c-calm) 55%, white), var(--c-calm) 70%);
  }
  .confirm:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .confirm svg {
    position: relative;
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .droplet {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 9px;
    height: 9px;
    margin: -4.5px;
    border-radius: 50%;
    background: var(--c-calm);
    opacity: 0;
    pointer-events: none;
  }
  .confirm.bursting::before {
    animation: pop 400ms var(--ease-out) forwards;
  }
  .confirm.bursting svg {
    opacity: 0;
  }
  .confirm.bursting .droplet {
    animation: fly 400ms var(--ease-out) forwards;
  }
  @keyframes pop {
    30% {
      transform: scale(1.15);
    }
    to {
      transform: scale(0.2);
      opacity: 0;
    }
  }
  @keyframes fly {
    from {
      opacity: 1;
      transform: rotate(var(--a)) translateX(0) scale(1);
    }
    to {
      opacity: 0;
      transform: rotate(var(--a)) translateX(34px) scale(0.4);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .confirm.bursting::before {
      animation: fade 400ms linear forwards;
    }
    .confirm.bursting .droplet {
      animation: none;
    }
    @keyframes fade {
      to {
        opacity: 0;
      }
    }
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
  }
  .small {
    margin: 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  .choice {
    font: inherit;
    color: var(--text);
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    align-items: center;
    text-align: center;
    text-wrap: balance;
    padding: 0.9rem 0.6rem;
    border-radius: 1.3rem;
    border: 2px solid transparent;
    background: rgb(255 255 255 / 0.04);
    cursor: pointer;
  }
  .choice :global(.face),
  .choice :global(.dot) {
    margin-bottom: 0.4rem;
  }
  .choice span {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .choice[aria-pressed='true'] {
    border-color: var(--c-calm);
    background: color-mix(in oklab, var(--c-calm) 18%, transparent);
  }
  /* Small and out of the way, for the whole welcome. */
  .skip {
    position: absolute;
    top: calc(var(--safe-top) + 0.5rem);
    right: calc(var(--safe-right) + 0.5rem);
    z-index: 3;
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text-dim);
    border: 0;
    background: none;
    cursor: pointer;
  }
  .skip:focus-visible {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  .restores {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    align-self: flex-start;
  }
  .file {
    position: relative;
  }
  .file:focus-within {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .file input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
</style>
