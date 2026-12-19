<script module lang="ts">
  import { startRelayBackupSync } from '../sync/relay-backup';

  // App.svelte imports the welcome at boot: the automatic relay backup starts with the app.
  startRelayBackupSync();
</script>

<script lang="ts">
  import { t, type MessageKey } from './i18n.svelte';
  import { readSafeInsets } from './dock-state.svelte';
  import { dockPoint } from './dock-math';
  import { closeFirstRun } from './first-run.svelte';
  import { chooseFeature, chooseMode, featureOn, initProfiles, renameProfile } from './profile-state.svelte';
  import { shownMode } from '../domain/profile';
  import { ai, enableAi, initAi } from './ai-state.svelte';
  import { currentLang } from './i18n.svelte';
  import { session } from './session.svelte';
  import { gfx } from './stage.svelte';
  import { MODEL_NAME } from '../ai/local-model';
  import WhoStep from './WhoStep.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import RestoreDrop from './RestoreDrop.svelte';
  import ConfirmField from './ConfirmField.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import MistySays from './MistySays.svelte';
  import MistyIntro from './MistyIntro.svelte';
  import RelaySettings from './RelaySettings.svelte';
  import StorageSettings from './StorageSettings.svelte';
  import BackupImport from './BackupImport.svelte';
  import { storageProviders } from '../storage';
  import { backupStatus, connectedStorage } from '../storage/backup-sync';
  import { onMount } from 'svelte';

  /** Misty arrives, says hello, asks the language and goes home first; the rest he asks from there. The AI step only when the device can run one. */
  const STEPS = ['home', 'start', 'vocab', 'ai'] as const;
  let step = $state(0);
  /** A new phone restores its backup from the person's own storage instead of starting blank. */
  const canRestore = storageProviders().length > 0;
  /** The start step's picked card: its content sits under the cards. */
  let choice = $state<'new' | 'restore'>('new');
  /** What the restore line opened: the own storage or a picked file (the relay sign-in sits under the cards). */
  let restoring = $state<'storage' | 'file' | null>(null);
  let pickedFile = $state<File | undefined>();
  onMount(() => {
    const resize = (): void => {
      screen = { vw: document.documentElement.clientWidth, vh: innerHeight, safe: readSafeInsets() };
    };
    addEventListener('resize', resize);
    void initAi();
    // Back from the provider's consent page: a connected storage with the backup off resumes the restore.
    if (canRestore)
      void Promise.all([connectedStorage(), backupStatus()])
        .then(([found, status]) => {
          if (found && !status.on) {
            step = 1;
            choice = 'restore';
            restoring = 'storage';
          }
        })
        .catch(() => {});
    return () => removeEventListener('resize', resize);
  });

  async function restored(): Promise<void> {
    await initProfiles();
    closeFirstRun();
  }
  const askAi = $derived(ai.ready && ai.runtime !== null && !ai.enabled);
  const last = $derived(STEPS[step] === 'ai' || (STEPS[step] === 'vocab' && !askAi));
  /** What the owner wants to be called. */
  let name = $state('');
  /** The vocabulary and extension choices; they change the owner only when the welcome finishes, never on a tap or a skip. */
  let simple = $state(shownMode(session.profile) === 'simple');
  let partner = $state(true);
  let anchors = $state(true);
  let aiOn = $state(true);
  const megabytes = $derived(new Intl.NumberFormat(currentLang()).format(Math.round((ai.size ?? 0) / 1e6)));
  const aiBody = $derived(
    ai.runtime === 'browser'
      ? t('firstrun.ai.browser')
      : t('firstrun.ai.local').replace('{name}', MODEL_NAME).replace('{mb}', megabytes),
  );
  /** Misty's line at home, for the steps that have one. */
  const says = $derived(({ start: choice === 'new' ? 'firstrun.say.name' : undefined, vocab: 'firstrun.say.vocab', ai: 'firstrun.say.ai' } as Record<string, MessageKey | undefined>)[STEPS[step] ?? '']);
  /** The screen, measured again on every resize so Misty's line stays above him. */
  let screen = $state({ vw: document.documentElement.clientWidth, vh: innerHeight, safe: readSafeInsets() });
  const bubble = $derived.by(() => {
    const { vw, vh, safe } = screen;
    const home = dockPoint(vw, vh, gfx.params.radius, safe);
    return { x: home.x, bottom: home.y - gfx.params.radius - 6, width: Math.min(320, vw - 32) };
  });

  async function finish(): Promise<void> {
    const called = name.trim();
    const download = STEPS[step] === 'ai' && aiOn;
    try {
      if (simple !== (shownMode(session.profile) === 'simple')) await chooseMode(simple ? 'simple' : 'complex');
      if (!simple) {
        if (partner !== featureOn('partner')) await chooseFeature('partner', partner);
        if (partner !== featureOn('sharing')) await chooseFeature('sharing', partner);
        if (anchors !== featureOn('anchors')) await chooseFeature('anchors', anchors);
      }
      if (called) await renameProfile(session.profile.id, called);
    } catch {
      // Not stored: the profile stays as is.
    }
    // The download goes on in the background; Misty tells when it is done.
    if (download) void enableAi(true);
    closeFirstRun();
  }

  function next(): void {
    if (last) void finish();
    else step += 1;
  }

  /** One step back; inside the storage or file view, back to the start step. The choices stay. */
  function back(): void {
    if (restoring) restoring = null;
    else step -= 1;
  }

  /** A locale line with a `{link}` place: the text before and after it. */
  const around = (key: MessageKey): [string, string] => {
    const [before = '', after = ''] = t(key).split('{link}');
    return [before, after];
  };
  const fileLine = $derived(around('firstrun.restore.fileLine'));
  const storageLine = $derived(around('firstrun.restore.storageLine'));

  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && document.querySelectorAll('[role=dialog]').length === 1 && closeFirstRun()} />

<div use:portal>
  <div class="firstrun" role="dialog" aria-modal="true" aria-label={t('firstrun.label')} data-step={STEPS[step]}>
    {#if step > 0}
      <button type="button" class="back link" data-testid="firstrun-back" onclick={back}>{t('firstrun.back')}</button>
    {/if}
    <button type="button" class="skip" data-testid="firstrun-skip" onclick={closeFirstRun}>{t('firstrun.skip')}</button>

    <MistyIntro asking={STEPS[step] === 'home'} onhome={() => (step = 1)} />
    {#if says}<MistySays at={bubble} say={t(says)} />{/if}

    {#if STEPS[step] !== 'home'}
      <div class="body" class:says={!!says}>
        <div class="card">
          {#if restoring === 'storage'}
            <StorageSettings restore ondone={() => void restored()} />
          {:else if restoring === 'file'}
            <BackupImport file={pickedFile} ondone={() => void restored()} />
          {:else if STEPS[step] === 'start'}
            <h2>{t('firstrun.start.title')}</h2>
            <!-- The cards are a choice; the picked one's content sits under them. -->
            <div class="choices">
              <button type="button" class="chip choice" data-testid="firstrun-new" aria-pressed={choice === 'new'} onclick={() => (choice = 'new')}>
                <FaceDrop concept="hope" size={84} morph />
                <strong>{t('firstrun.start.new')}</strong>
                <span class="sub">{t('firstrun.start.new.hint')}</span>
              </button>
              <button type="button" class="chip choice" data-testid="firstrun-restore" aria-pressed={choice === 'restore'} onclick={() => (choice = 'restore')}>
                <RestoreDrop size={84} />
                <strong>{t('firstrun.start.restore')}</strong>
                <span class="sub">{t('firstrun.start.restore.hint')}</span>
              </button>
            </div>
            {#if choice === 'new'}
              <p class="hint">{t('firstrun.start.new.main')}</p>
              <ConfirmField bind:value={name} label={t('firstrun.who.name')} ready={name.trim() !== ''} onconfirm={next} />
            {:else}
              <RelaySettings restore fresh compact ondone={() => void restored()} />
              <!-- The picker opens at once; the chosen file then waits in the import view. -->
              <p class="small">
                {fileLine[0]}<label class="linkword">
                  {t('firstrun.restore.fileLink')}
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
                </label>{fileLine[1]}
              </p>
              {#if canRestore}
                <p class="small">
                  {storageLine[0]}<button type="button" class="linkword" data-testid="firstrun-restore-storage" onclick={() => (restoring = 'storage')}>{t('firstrun.restore.storageLink')}</button>{storageLine[1]}
                </p>
              {/if}
            {/if}
          {:else if STEPS[step] === 'vocab'}
            <WhoStep bind:simple bind:partner bind:anchors />
            <button class="btn" data-testid="firstrun-continue" onclick={next}>{t('firstrun.continue')}</button>
          {:else}
            <h2>{t('firstrun.ai.title')}</h2>
            <p class="hint" data-testid="firstrun-ai-body">{aiBody}</p>
            <p class="hint">{t('firstrun.ai.how')}</p>
            <p class="hint">{t('firstrun.ai.private')}</p>
            <div class="row">
              <span>{ai.runtime === 'browser' ? t('firstrun.ai.row.browser') : t('firstrun.ai.row.local').replace('{name}', MODEL_NAME)}</span>
              <LiquidToggle checked={aiOn} label={t('firstrun.ai.title')} onchange={(v) => (aiOn = v)} />
            </div>
            <p class="small">{t('firstrun.ai.later')}</p>
            <button class="btn" data-testid="firstrun-continue" onclick={next}>{t('firstrun.continue')}</button>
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
    min-height: 0;
    padding-bottom: 1rem;
    /* Only the card takes touches; the water around it stays the pond's. */
    pointer-events: none;
  }
  /* Room for Misty and his line under the card; a tall card scrolls inside it. */
  .body.says {
    padding-bottom: 7.5rem;
  }
  .card {
    max-height: 100%;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    padding: 1.2rem 1.1rem;
    border-radius: var(--r-sheet);
    border: 1px solid var(--sheet-line);
    background: var(--panel-fill);
    box-shadow:
      inset 0 1px 0 rgb(var(--glint) / 0.14),
      0 18px 40px -18px rgb(var(--shade) / 0.6);
    backdrop-filter: blur(14px);
    pointer-events: auto;
  }
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .small {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
  }
  /* A chip stretched to a card: the same glass, only the shape differs. */
  .choice {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    align-items: center;
    text-align: center;
    text-wrap: balance;
    padding: 0.9rem 0.6rem;
    border-radius: var(--r-card);
  }
  .choice :global(.face),
  .choice :global(.drop) {
    margin-bottom: 0.4rem;
  }
  .choice .sub {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .choice[aria-pressed='true'] .sub {
    color: inherit;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
  }
  /* A quiet way out (owner, 2026-12-18): dim text with a faint underline, never a pill. */
  .skip,
  .link {
    min-height: 44px;
    padding: 0 0.6rem;
    border: 0;
    background: none;
    font: inherit;
    font-size: var(--fs-meta);
    color: var(--text-dim);
    text-decoration: underline;
    text-decoration-color: color-mix(in oklch, currentColor 35%, transparent);
    text-decoration-thickness: 1px;
    text-underline-offset: 0.25em;
    cursor: pointer;
  }
  .skip,
  .back {
    position: absolute;
    top: calc(var(--safe-top) + 0.5rem);
    z-index: 3;
  }
  .skip {
    right: calc(var(--safe-right) + 0.5rem);
  }
  .back {
    left: calc(var(--safe-left) + 0.5rem);
  }
  .skip:hover,
  .link:hover {
    color: var(--text);
  }
  /* A word of a sentence that acts: text with a faint underline, like the quiet links. */
  .linkword {
    position: relative;
    display: inline;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--text);
    text-decoration: underline;
    text-decoration-color: color-mix(in oklch, currentColor 35%, transparent);
    text-underline-offset: 0.25em;
    cursor: pointer;
  }
  .linkword:focus-within {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .linkword input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
</style>
