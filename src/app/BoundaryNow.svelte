<script lang="ts">
  import { onMount } from 'svelte';
  import type { Peer } from '../data/peers';
  import { CONTACT_IF_MAX, type TalkMessage } from '../data/talks';
  import { BOUNDARY_UNTIL, boundaryUi, endBoundary, loadBoundaryState, sendBoundary, untilOf, type BoundaryUntil } from './boundary-state.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';

  /** "I need space until ...": sent to the chosen paired people, who see it on their home until it ends. */
  let peers = $state<Peer[]>([]);
  let mine = $state<(TalkMessage & { type: 'boundary' })[]>([]);
  let chosen = $state<string[]>([]);
  let until = $state<BoundaryUntil>('60');
  let contactIf = $state('');
  let status = $state<'' | 'sent' | 'failed'>('');
  let loaded = $state(false);

  async function load(): Promise<void> {
    const state = await loadBoundaryState();
    peers = state.peers;
    mine = state.mine;
    if (!loaded) chosen = state.peers.map((p) => p.peerId);
    loaded = true;
  }
  onMount(() => void load().catch(() => (loaded = true)));

  const clock = (ms: number): string => new Date(ms).toLocaleTimeString(currentLang(), { hour: '2-digit', minute: '2-digit' });
  const nameOf = (peerId: string): string => peers.find((p) => p.peerId === peerId)?.name ?? '';
  const untilLabel = (u: BoundaryUntil): string => t(`boundary.until.${u}` as MessageKey);

  async function send(): Promise<void> {
    const to = peers.filter((p) => chosen.includes(p.peerId));
    if (!to.length) return;
    status = (await sendBoundary(to, untilOf(until), contactIf)) > 0 ? 'sent' : 'failed';
    if (status === 'sent') contactIf = '';
    await load().catch(() => undefined);
  }

  async function end(b: TalkMessage): Promise<void> {
    status = (await endBoundary(b, peers)) ? '' : 'failed';
    await load().catch(() => undefined);
  }

  const toggle = (id: string): void => {
    chosen = chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id];
  };
</script>

<Sheet label={t('boundary.title')} onclose={() => (boundaryUi.open = false)}>
  <div class="boundary" data-testid="boundary-now">
    <h2>{t('boundary.title')}</h2>
    {#if loaded && !peers.length}
      <p class="muted">{t('boundary.nobody')}</p>
    {:else}
      <p class="muted">{t('boundary.hint')}</p>
      <p class="label">{t('boundary.until')}</p>
      <div class="chips" role="radiogroup" aria-label={t('boundary.until')}>
        {#each BOUNDARY_UNTIL as u (u)}
          <button type="button" role="radio" class="chip" aria-checked={until === u} data-until={u} onclick={() => (until = u)}>{untilLabel(u)}</button>
        {/each}
      </div>
      <label class="field">
        <span class="label">{t('boundary.contactIf')}</span>
        <input type="text" data-role="boundary-contact" maxlength={CONTACT_IF_MAX} bind:value={contactIf} placeholder={t('boundary.contactIf.placeholder')} />
      </label>
      <p class="label">{t('boundary.to')}</p>
      <div class="chips">
        {#each peers as p (p.peerId)}
          <button type="button" class="chip" aria-pressed={chosen.includes(p.peerId)} data-peer={p.peerId} onclick={() => toggle(p.peerId)}>{p.name}</button>
        {/each}
      </div>
      <button type="button" class="send" data-role="boundary-send" disabled={!chosen.length} onclick={() => void send()}>{t('boundary.send')}</button>
      {#if status === 'sent'}<p role="status" data-role="boundary-sent">{t('boundary.sent')}</p>{/if}
      {#if status === 'failed'}<p class="failed" role="status">{t('people.failed')}</p>{/if}
    {/if}
    {#if mine.length}
      <p class="label">{t('boundary.running')}</p>
      <ul class="running" data-testid="boundary-running">
        {#each mine as b (b.id)}
          <li>
            <span>{nameOf(b.peerId)} · {t('boundary.until.at').replace('{time}', clock(b.until))}</span>
            <button type="button" class="chip" data-role="boundary-end" onclick={() => void end(b)}>{t('boundary.end')}</button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</Sheet>

<style>
  .boundary {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  h2 {
    margin: 0;
    font-size: var(--fs-2, 1.2rem);
  }
  .muted,
  .label {
    margin: 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip,
  .send {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.08);
    cursor: pointer;
  }
  .chip[aria-checked='true'],
  .chip[aria-pressed='true'] {
    color: var(--ink-0);
    background: var(--text);
    border-color: transparent;
  }
  .send:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  input {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: color-mix(in oklab, var(--ink-0) 70%, transparent);
  }
  .running {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .running li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
  }
  .failed {
    margin: 0;
    color: var(--c-threat);
  }
</style>
