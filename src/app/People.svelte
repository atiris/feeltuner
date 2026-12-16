<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import {
    deletePeer,
    listPeers,
    listSnapshots,
    pairSafetyCode,
    savePeer,
    type Peer,
    type ReceivedSnapshot,
  } from '../data/peers';
  import { isKidMode } from '../domain/profile';
  import { closeAdvice, notAboutYou } from '../domain/snapshot';
  import type { Delivery } from '../sync/adapter';
  import { unb64url, type PairingCard } from '../sync/crypto';
  import { syncAdapter } from '../sync/local-adapter';
  import { Assembler, type Assembled } from '../sync/qr';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import QrCode from './QrCode.svelte';
  import QrScan from './QrScan.svelte';
  import { activeId, isGuest, session } from './session.svelte';

  /** Kid and guest sessions never share. */
  const allowed = $derived(!isGuest() && !isKidMode(session.profile));
  const FILE_MAX = 1_000_000;

  type Showing = { kind: 'mine'; frames: string[] } | { kind: 'send'; peer: Peer; frames: string[] } | { kind: 'scan' };
  let peers = $state<Peer[]>([]);
  let snaps = $state<Record<string, ReceivedSnapshot>>({});
  let showing = $state<Showing | null>(null);
  let pending = $state<PairingCard | null>(null);
  let pendingName = $state('');
  let pendingCode = $state('');
  /** Safety codes of the paired people, by peer id. */
  let codes = $state<Record<string, string>>({});
  let removing = $state<string | null>(null);
  let status = $state('');
  let fileInput = $state<HTMLInputElement>();

  const msg = (key: string): string => t(key as MessageKey);
  const fill = (text: string, vars: Record<string, string>): string =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
  const when = (time: number): string => new Date(time).toLocaleString(currentLang(), { dateStyle: 'medium', timeStyle: 'short' });
  const dot = (hue: number): string => `oklch(0.75 0.13 ${hue})`;

  async function load(): Promise<void> {
    const db = await getDb();
    peers = await listPeers(db, activeId());
    snaps = Object.fromEntries((await listSnapshots(db, activeId())).map((s) => [s.peerId, s]));
    codes = Object.fromEntries(
      await Promise.all(peers.map(async (p) => [p.peerId, await pairSafetyCode(db, activeId(), unb64url(p.publicKey))])),
    );
  }

  onMount(() => {
    if (allowed) void load().catch(() => (status = t('people.failed')));
  });

  /** Shows the frames of a delivery; one a server took needs no code, only a word. */
  async function show(make: () => Promise<Delivery>, as: (frames: string[]) => Showing): Promise<void> {
    status = '';
    showing = null;
    try {
      const d = await make();
      if (d.via === 'frames') showing = as(d.frames);
      else status = t('people.sent');
    } catch {
      status = t('people.failed');
    }
  }

  const showMine = (): Promise<void> => {
    const p = session.profile;
    return show(() => syncAdapter.pair(p.id, p.name, p.hue), (frames) => ({ kind: 'mine', frames }));
  };

  const send = (peer: Peer): Promise<void> =>
    show(
      () => syncAdapter.pushSnapshot(activeId(), $state.snapshot(peer)),
      (frames) => ({ kind: 'send', peer, frames }),
    );

  async function handle(got: Assembled): Promise<void> {
    showing = null;
    const db = await getDb();
    const [r] = await syncAdapter.pullSnapshots(activeId(), [got]);
    if (!r) return;
    if (r.kind === 'card') {
      pending = r.card;
      pendingCode = await pairSafetyCode(db, activeId(), r.card.publicKey);
      pendingName = r.card.name;
      status = '';
      return;
    }
    if (r.kind === 'snapshot') {
      status = r.stale ? t('people.stale') : fill(t('people.received'), { name: r.peer.name });
      await load();
      return;
    }
    status = t(r.kind === 'self' ? 'people.self' : r.kind === 'unknown' ? 'people.unknown' : 'people.unreadable');
  }

  async function openFile(): Promise<void> {
    const file = fileInput?.files?.[0];
    if (fileInput) fileInput.value = '';
    if (!file) return;
    if (file.size > FILE_MAX) {
      status = t('people.unreadable');
      return;
    }
    const asm = new Assembler();
    let got: ReturnType<Assembler['add']> = null;
    for (const line of (await file.text()).split(/\r?\n/)) {
      got = (line.trim() && asm.add(line)) || got;
      if (got && 'kind' in got) break;
    }
    if (got && 'kind' in got) await handle(got);
    else status = t(got ? 'people.missing' : 'people.unreadable');
  }

  async function addPending(): Promise<void> {
    if (!pending || !pendingName.trim()) return;
    await savePeer(await getDb(), activeId(), pending, pendingName);
    pending = null;
    status = t('people.added');
    await load();
  }

  async function remove(peer: Peer): Promise<void> {
    await deletePeer(await getDb(), peer.id);
    removing = null;
    await load();
  }

  const fileOf = (frames: string[], name: string): File =>
    new File([frames.join('\n') + '\n'], name, { type: 'text/plain' });
  const fileName = (s: Showing): string => (s.kind === 'mine' ? 'feeltuner-pairing.txt' : 'feeltuner-state.txt');

  function saveFile(s: Showing & { frames: string[] }): void {
    const url = URL.createObjectURL(fileOf(s.frames, fileName(s)));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(s);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const canShare = (s: Showing & { frames: string[] }): boolean =>
    typeof navigator.canShare === 'function' && navigator.canShare({ files: [fileOf(s.frames, fileName(s))] });

  async function shareFile(s: Showing & { frames: string[] }): Promise<void> {
    try {
      await navigator.share({ files: [fileOf(s.frames, fileName(s))] });
    } catch {
      // Closed by the person, or the target refused the file.
    }
  }
</script>

{#if !allowed}
  <p class="muted">{t('people.denied')}</p>
{:else}
  <div class="people">
    <p class="muted">{t('people.intro')}</p>

    <section class="block" aria-labelledby="pair-title">
      <h3 id="pair-title">{t('people.pair.title')}</h3>
      <p class="muted">{t('people.pair.hint')}</p>
      <div class="actions">
        <button type="button" class="btn" data-testid="people-mine" onclick={() => void showMine()}>{t('people.myCode')}</button>
        <button type="button" class="btn" onclick={() => ((showing = { kind: 'scan' }), (status = ''))}>{t('people.scan')}</button>
        <label class="btn soft file">
          {t('people.openFile')}
          <input bind:this={fileInput} type="file" accept=".txt,text/plain" data-testid="people-file" onchange={() => void openFile()} />
        </label>
      </div>
      {#if status}<p class="status" role="status" data-testid="people-status">{status}</p>{/if}
    </section>

    {#if showing?.kind === 'scan'}
      <QrScan onresult={(got) => void handle(got)} onclose={() => (showing = null)} />
    {:else if showing}
      {@const s = showing}
      <section class="block show" data-testid="people-show">
        {#if s.kind === 'send'}
          <p class="muted">{t('people.sendHint')}</p>
        {/if}
        <QrCode
          frames={s.frames}
          label={s.kind === 'mine' ? t('people.myCodeLabel') : fill(t('people.sendLabel'), { name: s.peer.name })}
        />
        <div class="actions">
          {#if canShare(s)}
            <button type="button" class="btn" onclick={() => void shareFile(s)}>{t('people.share')}</button>
          {/if}
          <button type="button" class="btn" data-testid="people-save" onclick={() => saveFile(s)}>{t('people.saveFile')}</button>
          <button type="button" class="btn soft" onclick={() => (showing = null)}>{t('people.cancel')}</button>
        </div>
      </section>
    {/if}

    {#if pending}
      <form class="block confirm" data-testid="people-confirm" onsubmit={(e) => (e.preventDefault(), void addPending())}>
        <h3><span class="dot" style:background={dot(pending.hue)}></span>{t('people.confirm')}</h3>
        <p class="muted">{t('people.safetyHint')} <strong class="code" data-testid="safety-code">{pendingCode}</strong></p>
        <label class="field">
          {t('people.name')}
          <input bind:value={pendingName} maxlength="40" autocomplete="off" />
        </label>
        <div class="actions">
          <button type="submit" class="btn" disabled={!pendingName.trim()}>{t('people.add')}</button>
          <button type="button" class="btn soft" onclick={() => (pending = null)}>{t('people.cancel')}</button>
        </div>
      </form>
    {/if}

    <section class="block" aria-labelledby="peers-title">
      <h3 id="peers-title">{t('people.list')}</h3>
      {#if !peers.length}
        <p class="muted">{t('people.empty')}</p>
      {/if}
      <ul class="list">
        {#each peers as peer (peer.id)}
          {@const snap = snaps[peer.peerId]?.snapshot}
          {@const advice = snap && closeAdvice(snap)}
          <li class="peer" data-peer={peer.peerId}>
            <h4><span class="dot" style:background={dot(peer.hue)}></span>{peer.name}</h4>
            <p class="muted">{t('people.safety')} <span class="code">{codes[peer.peerId] ?? ''}</span></p>
            {#if snap}
              <p class="muted">{fill(t('people.updated'), { time: when(snap.time) })}</p>
              {#if snap.entries.some((e) => e.talk)}<p class="talk">{t('people.talk')}</p>{/if}
              {#if snap.district}
                <p><span class="muted">{t('people.district')}:</span> {msg(`district.${snap.district}.name`)}</p>
              {/if}
              {#if snap.needs.length}
                <p>
                  <span class="muted">{t('people.needs')}:</span>
                  {snap.needs.map((n) => msg(`need.${n}`)).join(', ')}
                </p>
              {/if}
              {#if snap.entries.length}
                <ul class="entries">
                  {#each snap.entries.slice(0, 3) as e, i (i)}
                    <li data-shared-entry>
                      <span class="muted">{when(e.time)}</span>
                      <span>{e.feelings.map((f) => `${msg(`concept.${f.conceptId}.label`)} ${f.intensity}/5`).join(', ')}</span>
                      {#if e.areas}
                        <span data-testid="peer-areas">{e.areas.map((a) => msg(`people.about.${a}`)).join(', ')}</span>
                      {/if}
                      {#if e.note}<span class="note">{e.note}</span>{/if}
                    </li>
                  {/each}
                </ul>
              {/if}
              {#if advice}
                <div class="advice" data-testid="peer-advice">
                  <h5>{t('people.forClose')}</h5>
                  {#if notAboutYou(snap)}<p data-testid="not-about-you">{t('people.notAboutYou')}</p>{/if}
                  <p>{msg(`advice.${advice.kind}.${advice.id}.for_close`)}</p>
                </div>
              {/if}
            {:else}
              <p class="muted">{t('people.nothingYet')}</p>
            {/if}
            {#if removing === peer.id}
              <div class="actions">
                <span>{fill(t('people.removeConfirm'), { name: peer.name })}</span>
                <button type="button" class="btn danger" onclick={() => void remove(peer)}>{t('people.removeYes')}</button>
                <button type="button" class="btn soft" onclick={() => (removing = null)}>{t('people.cancel')}</button>
              </div>
            {:else}
              <div class="actions">
                <button type="button" class="btn" data-testid="people-send" onclick={() => void send(peer)}>{t('people.send')}</button>
                <button type="button" class="btn soft" onclick={() => (removing = peer.id)}>{t('people.remove')}</button>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  </div>
{/if}

<style>
  .people,
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .people {
    gap: 1.4rem;
    max-width: 40rem;
  }
  .show {
    align-items: flex-start;
  }
  .code {
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.08em;
    color: var(--text);
  }
  h3,
  h4,
  h5,
  p {
    margin: 0;
  }
  h3 {
    font-size: var(--fs-1);
    font-weight: 600;
  }
  h4,
  h3 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  h4 {
    font-size: var(--fs-1);
    font-weight: 600;
  }
  h5 {
    font-size: var(--fs-0);
    font-weight: 600;
  }
  p {
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .status {
    font-size: var(--fs-0);
    color: var(--c-calm);
  }
  .talk {
    align-self: flex-start;
    padding: 0.15rem 0.7rem;
    border-radius: 999px;
    font-size: var(--fs-0);
    background: rgb(255 255 255 / 0.14);
  }
  .dot {
    width: 0.9rem;
    height: 0.9rem;
    border-radius: 50%;
    flex: none;
  }
  .list,
  .entries {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  .peer {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.9rem 1rem;
    border-radius: 1.1rem;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(255 255 255 / 0.05);
  }
  .entries {
    gap: 0.4rem;
  }
  .entries li {
    display: flex;
    flex-direction: column;
  }
  .note {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .advice {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding-top: 0.3rem;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  input:not([type='file']) {
    font: inherit;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 0.8rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .btn.soft {
    background: none;
    border-color: rgb(255 255 255 / 0.18);
  }
  .btn.danger {
    color: var(--c-threat);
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
