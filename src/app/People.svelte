<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import {
    deletePeer,
    listPairAgain,
    listPeers,
    listSnapshots,
    pairSafetyCode,
    savePeer,
    type Peer,
    type ReceivedSnapshot,
  } from '../data/peers';
  import { ANSWERS, HELP_ANSWERS, listTalks, TOPIC_MAX, type TalkAnswer, type TalkMessage } from '../data/talks';
  import { isKidMode } from '../domain/profile';
  import { closeAdvice, currentNeeds, notAboutYou, type Snapshot } from '../domain/snapshot';
  import type { Delivery } from '../sync/adapter';
  import { unb64url, type PairingCard } from '../sync/crypto';
  import { Assembler, type Assembled } from '../sync/qr';
  import { LocalAdapter } from '../sync/local-adapter';
  import { RelayError } from '../sync/relay-client';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { adapter, loadRelay, relayConfig, relayOrNull } from './relay-state.svelte';
  import DropDot from './DropDot.svelte';
  import PeopleNews from './PeopleNews.svelte';
  import NeedChips from './NeedChips.svelte';
  import { reachable, shareOut } from './share-out';
  import { getNeedsStatus, setNeedsStatus } from '../data/share';
  import { cleanNeeds } from '../domain/share';
  import { news, notePulled, refreshNews } from './people-news.svelte';
  import QrCode from './QrCode.svelte';
  import QrScan from './QrScan.svelte';
  import { activeId, isGuest, session } from './session.svelte';

  /** Kid and guest sessions never share. */
  const allowed = $derived(!isGuest() && !isKidMode(session.profile));
  const FILE_MAX = 1_000_000;
  /** How often an open people page looks for waiting messages. */
  const PULL_MS = 15_000;

  type Showing = { kind: 'mine'; frames: string[] } | { kind: 'send'; peer: Peer; frames: string[] } | { kind: 'scan' };
  let peers = $state<Peer[]>([]);
  /** People restored from a backup who scan this profile's code again. */
  let again = $state<Peer[]>([]);
  let snaps = $state<Record<string, ReceivedSnapshot>>({});
  let talks = $state<TalkMessage[]>([]);
  /** The peer a talk request is being written to. */
  let asking = $state<string | null>(null);
  let topic = $state('');
  let showing = $state<Showing | null>(null);
  let pending = $state<PairingCard | null>(null);
  let pendingName = $state('');
  let pendingCode = $state('');
  let replaceOld = $state(true);
  /** An earlier pairing under the same name but another key: probably the same person on a new phone. */
  const sameName = $derived(
    pending ? peers.find((p) => p.peerId !== pending!.id && p.name.trim().toLowerCase() === pendingName.trim().toLowerCase()) : undefined,
  );
  /** Safety codes of the paired people, by peer id. */
  let codes = $state<Record<string, string>>({});
  let removing = $state<string | null>(null);
  let status = $state('');
  /** My own "what helps me now" status. */
  let myNeeds = $state<string[]>([]);
  let myNeedsTime = $state(0);
  let fileInput = $state<HTMLInputElement>();

  const msg = (key: string): string => t(key as MessageKey);
  const needLabel = (n: string): string => msg(`relneed.${n}`);
  const fill = (text: string, vars: Record<string, string>): string =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
  const when = (time: number): string => new Date(time).toLocaleString(currentLang(), { dateStyle: 'medium', timeStyle: 'short' });
  /** The time alone for today, with the day for an older one. */
  const since = (time: number): string =>
    new Date(time).toDateString() === new Date().toDateString() ? new Date(time).toLocaleTimeString(currentLang(), { timeStyle: 'short' }) : when(time);
  const dot = (hue: number): string => `oklch(0.75 0.13 ${hue})`;


  const entryAsk = (s: Snapshot | undefined) => s?.entries.find((e) => e.talk);
  const mine = (peerId: string): TalkMessage[] => talks.filter((m) => m.peerId === peerId);
  /** The answer to a request, by who gave it: `out` is mine, `in` is the peer's. */
  const answerTo = (peerId: string, replyTo: string, dir: 'in' | 'out'): TalkAnswer | undefined => {
    const m = mine(peerId).find((x) => x.type === 'answer' && x.replyTo === replyTo && x.dir === dir);
    return m?.type === 'answer' ? m.answer : undefined;
  };

  async function load(): Promise<void> {
    const db = await getDb();
    talks = await listTalks(db, activeId());
    peers = await listPeers(db, activeId());
    again = await listPairAgain(db, activeId());
    snaps = Object.fromEntries((await listSnapshots(db, activeId())).map((s) => [s.peerId, s]));
    codes = Object.fromEntries(
      await Promise.all(peers.map(async (p) => [p.peerId, await pairSafetyCode(db, activeId(), unb64url(p.publicKey))])),
    );
    const status = await getNeedsStatus(db, activeId());
    myNeeds = status?.needs ?? [];
    myNeedsTime = status?.time ?? 0;
    await refreshNews();
  }

  /** Takes in what waits on the relay; a quiet no-op when it is off or unreachable. */
  async function pull(): Promise<void> {
    if (!relayConfig.enabled) return;
    try {
      const id = activeId();
      notePulled(id, await adapter().pullSnapshots(id));
    } catch (e) {
      // Offline or the server is down: the next round tries again; a wrong clock needs the person.
      if (e instanceof RelayError && e.status === 401 && e.message === 'stale') status = t('people.clock');
    }
  }

  // Something arrived through either pull: show it without waiting for the next one.
  let seen = news.arrived;
  $effect(() => {
    if (news.arrived !== seen) {
      seen = news.arrived;
      void load();
    }
  });
  // Something from the server could not be read, also before this page opened: say so once.
  $effect(() => {
    const at = news.dropped.indexOf(activeId());
    if (at >= 0) {
      news.dropped.splice(at, 1);
      status = t('people.relayUnreadable');
    }
  });

  onMount(() => {
    if (!allowed) return;
    void (async () => {
      await loadRelay();
      await load();
      await pull();
      // Another profile's device on this browser may still need its push subscription.
      await relayOrNull()?.enablePush(activeId(), false).catch(() => undefined);
    })().catch(() => (status = t('people.failed')));
    const timer = setInterval(() => void pull(), PULL_MS);
    return () => clearInterval(timer);
  });

  /** Shows the frames of a delivery; one a server took needs no code, only a word. */
  async function show(make: () => Promise<Delivery>, as: (frames: string[]) => Showing, sent?: () => Promise<void>): Promise<void> {
    status = '';
    showing = null;
    try {
      const d = await make();
      if (d.via === 'frames') showing = as(d.frames);
      else {
        await sent?.();
        status = t('people.sent');
      }
    } catch {
      status = t('people.failed');
    }
  }

  const showMine = (): Promise<void> => {
    const p = session.profile;
    return show(() => adapter().pair(p.id, p.name, p.hue), (frames) => ({ kind: 'mine', frames }));
  };

  async function send(peer: Peer): Promise<void> {
    let offline = false;
    await show(
      async () => {
        try {
          return await adapter().pushSnapshot(activeId(), $state.snapshot(peer));
        } catch (e) {
          // The server is not reachable (it never answered): the QR or file hand-over still works.
          if (!reachable(peer) || e instanceof RelayError) throw e;
          const frames = await new LocalAdapter().pushSnapshot(activeId(), $state.snapshot(peer));
          offline = true;
          return frames;
        }
      },
      (frames) => ({ kind: 'send', peer, frames }),
      async () => void (await adapter().notify(activeId(), $state.snapshot(peer), 'state')),
    );
    if (offline) status = t('people.offline');
  }

  /** Sends a talk request or answer through the relay and shows it in the list. */
  async function talk(peer: Peer, body: Parameters<ReturnType<typeof adapter>['sendTalk']>[2], done: string): Promise<void> {
    status = '';
    try {
      const sent = await adapter().sendTalk(activeId(), $state.snapshot(peer), body);
      status = sent ? fill(done, { name: peer.name }) : t('people.failed');
      asking = null;
      topic = '';
      await load();
      // Without a relay the request travels in the next state file: offer it at once.
      if (sent && !reachable(peer)) await send(peer);
    } catch {
      status = t('people.failed');
    }
  }

  const answer = (peer: Peer, replyTo: string, a: TalkAnswer): Promise<void> => talk(peer, { type: 'answer', replyTo, answer: a }, t('people.sent'));
  const askToTalk = (peer: Peer): Promise<void> =>
    talk(peer, { type: 'ask', ...(topic.trim() ? { topic: topic.trim() } : {}) }, t('people.talkSent'));

  async function callHelp(peer: Peer): Promise<void> {
    status = '';
    const ok = await adapter().callForHelp(activeId(), $state.snapshot(peer)).catch(() => false);
    status = ok ? fill(t('people.helpSent'), { name: peer.name }) : t('people.failed');
    await load();
  }

  async function handle(got: Assembled): Promise<void> {
    showing = null;
    const db = await getDb();
    const [r] = await adapter().pullSnapshots(activeId(), [got]);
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
    status = t(r.kind === 'self' ? 'people.self' : r.kind === 'unknown' ? 'people.unknown' : r.kind === 'foreign' ? 'people.foreign' : 'people.unreadable');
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
    const db = await getDb();
    const old = sameName && replaceOld ? sameName : undefined;
    await savePeer(db, activeId(), $state.snapshot(pending), pendingName);
    if (old) await deletePeer(db, old.id);
    pending = null;
    replaceOld = true;
    status = t('people.added');
    await load();
  }

  async function saveNeeds(): Promise<void> {
    await setNeedsStatus(await getDb(), activeId(), cleanNeeds($state.snapshot(myNeeds)));
    myNeedsTime = myNeeds.length ? Date.now() : 0;
    void shareOut();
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

{#snippet answers(peer: Peer, replyTo: string, set: readonly TalkAnswer[] = ANSWERS)}
  <div class="actions" role="group" data-testid="talk-answers">
    {#each set as a (a)}
      <button type="button" class="btn" data-answer={a} onclick={() => void answer(peer, replyTo, a)}>{msg(`people.answer.${a}`)}</button>
    {/each}
  </div>
{/snippet}

{#if !allowed}
  <p class="muted">{t('people.denied')}</p>
{:else}
  <div class="people">
    <PeopleNews link={false} />
    <p class="muted">{t('people.intro')}</p>

    <section class="block" aria-labelledby="pair-title">
      <h3 id="pair-title">{t('people.pair.title')}</h3>
      <p class="muted">{t('people.pair.hint')}</p>
      <div class="actions">
        <button type="button" class="btn" data-testid="people-mine" onclick={() => void showMine()}><DropDot concepts={['affection']} size={16} />{t('people.myCode')}</button>
        <button type="button" class="btn" onclick={() => ((showing = { kind: 'scan' }), (status = ''))}><DropDot concepts={['curiosity']} size={16} />{t('people.scan')}</button>
        <label class="btn soft file">
          <DropDot concepts={['calm']} size={16} />{t('people.openFile')}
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
        {#if sameName}
          <label class="check" data-testid="people-replace">
            <input type="checkbox" bind:checked={replaceOld} />
            {fill(t('people.replace'), { name: sameName.name })}
          </label>
        {/if}
        <div class="actions">
          <button type="submit" class="btn" disabled={!pendingName.trim()}>{t('people.add')}</button>
          <button type="button" class="btn soft" onclick={() => (pending = null)}>{t('people.cancel')}</button>
        </div>
      </form>
    {/if}

    {#if peers.length}
      <section class="block" aria-labelledby="mine-title" data-testid="my-needs">
        <h3 id="mine-title">{t('share.status.title')}</h3>
        <p class="muted">{t('people.myNeedsHint')}</p>
        <NeedChips bind:needs={myNeeds} onchange={() => void saveNeeds()} />
        {#if myNeedsTime}<p class="muted" data-testid="my-needs-since">{fill(t('people.needsSince'), { time: since(myNeedsTime) })}</p>{/if}
        {#each cleanNeeds(myNeeds) as id (id)}
          <p class="alt" data-testid="my-need-alt"><strong>{msg(`need.${id}`)}</strong> {msg(`need.${id}.alt`)}</p>
        {/each}
      </section>
    {/if}

    <section class="block" aria-labelledby="peers-title">
      <h3 id="peers-title">{t('people.list')}</h3>
      {#if !peers.length && !again.length}
        <div class="nobody" data-testid="people-empty">
          <!-- Two ghost drops joined by a liquid neck, gooey like the dock's buds. -->
          <svg viewBox="0 0 160 80" aria-hidden="true">
            <filter id="people-goo">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
              <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" />
            </filter>
            <g filter="url(#people-goo)">
              <circle class="a" cx="54" cy="40" r="22" />
              <rect x="54" y="37" width="52" height="6" />
              <circle class="b" cx="108" cy="40" r="18" />
            </g>
            <ellipse class="a shine" cx="45" cy="30" rx="7" ry="4" />
            <ellipse class="b shine" cx="101" cy="32" rx="5" ry="3" />
          </svg>
          <p class="muted">{t('people.empty')}</p>
        </div>
      {/if}
      <ul class="list">
        {#each peers as peer (peer.id)}
          {@const snap = snaps[peer.peerId]?.snapshot}
          {@const advice = snap && closeAdvice(snap, Date.now())}
          {@const needs = snap ? currentNeeds(snap, Date.now()) : []}
          <li class="peer" data-peer={peer.peerId}>
            <h4><span class="dot" style:background={dot(peer.hue)}></span>{peer.name}</h4>
            <p class="muted">{t('people.safety')} <span class="code">{codes[peer.peerId] ?? ''}</span></p>
            {#if snap}
              <p class="muted">{fill(t('people.updated'), { time: when(snap.time) })}</p>
              {#if snap.entries.some((e) => e.talk)}<p class="talk">{t('people.talk')}</p>{/if}
              {#if snap.district}
                <p><span class="muted">{t('people.district')}:</span> {msg(`district.${snap.district}.name`)}</p>
              {/if}
              {#if needs.length}
                <p>
                  <span class="muted">{t('people.needs')}:</span>
                  {needs.map((n) => msg(`need.${n}`)).join(', ')}
                  {#if snap.needsTime}<span class="muted">{fill(t('people.needsSince'), { time: since(snap.needsTime) })}</span>{/if}
                </p>
                {#if needs.includes('space')}<p class="muted" data-testid="space-note">{t('people.spaceNote')}</p>{/if}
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
                  {#each advice.needs as n (n)}<p data-testid="need-advice">{msg(`advice.need.${n}.for_close`)}</p>{/each}
                  {#if advice.lead}<p>{msg(`advice.${advice.lead.kind}.${advice.lead.id}.for_close`)}</p>{/if}
                </div>
              {/if}
            {:else}
              <p class="muted">{t('people.nothingYet')}</p>
            {/if}
              <div class="talks" data-testid="peer-talks">
                <h5>{t('people.talks')}</h5>
                {#if entryAsk(snap) && !answerTo(peer.peerId, `entry:${entryAsk(snap)?.time}`, 'out')}
                  {@render answers(peer, `entry:${entryAsk(snap)?.time}`)}
                {/if}
                {#each mine(peer.peerId).filter((m) => m.type !== 'answer').slice(0, 6) as m (m.id)}
                  <div class="msg" data-kind={m.type} data-dir={m.dir}>
                    {#if m.type === 'ask'}
                      <p>
                        {#if m.dir === 'in'}
                          {m.topic ? fill(t('people.talkWantsAbout'), { topic: m.topic }) : t('people.talkWants')}
                        {:else}
                          {m.topic ? fill(t('people.talkAskedAbout'), { topic: m.topic }) : t('people.talkAsked')}
                        {/if}
                        <span class="muted">{when(m.time)}</span>
                      </p>
                      {#if m.dir === 'in' && !answerTo(peer.peerId, m.msgId, 'out')}
                        {@render answers(peer, m.msgId)}
                      {:else if answerTo(peer.peerId, m.msgId, m.dir === 'in' ? 'out' : 'in')}
                        {@const a = answerTo(peer.peerId, m.msgId, m.dir === 'in' ? 'out' : 'in')}
                        <p class="muted">
                          {fill(t(m.dir === 'in' ? 'people.youAnswered' : 'people.theyAnswered'), { answer: msg(`people.answer.${a}`) })}
                        </p>
                      {/if}
                    {:else if m.type === 'record'}
                      <p class="note-msg" data-testid="record-msg">
                        {m.dir === 'in' ? t('people.recordIn') : t('people.recordOut')}
                        <span class="muted">{when(m.time)}</span>
                      </p>
                      {#if m.dir === 'in'}
                        {#if m.record === 'partner'}
                          {#if m.miss.length}<p class="note">{t('people.recordMiss')}: {m.miss.map(needLabel).join(', ')}</p>{/if}
                          {#if m.give.length}<p class="note">{t('people.recordGive')}: {m.give.map(needLabel).join(', ')}</p>{/if}
                        {:else}
                          {#if m.desire}<p class="note">{fill(t('people.recordDesire'), { value: String(m.desire) })}</p>{/if}
                          {#if m.satisfaction}<p class="note">{fill(t('people.recordSatisfaction'), { value: String(m.satisfaction) })}</p>{/if}
                          {#if m.activity}<p class="note">{msg(`intimate.activity.${m.activity}`)}</p>{/if}
                        {/if}
                      {/if}
                    {:else if m.type === 'help'}
                      <p class="help-msg">
                        {m.dir === 'in' ? t('people.helpIn') : t('people.helpOut')}
                        <span class="muted">{when(m.time)}</span>
                      </p>
                      {#if m.dir === 'in' && !answerTo(peer.peerId, m.msgId, 'out')}
                        {@render answers(peer, m.msgId, HELP_ANSWERS)}
                      {:else if answerTo(peer.peerId, m.msgId, m.dir === 'in' ? 'out' : 'in')}
                        {@const a = answerTo(peer.peerId, m.msgId, m.dir === 'in' ? 'out' : 'in')}
                        <p class="muted">
                          {fill(t(m.dir === 'in' ? 'people.youAnswered' : 'people.theyAnswered'), { answer: msg(`people.answer.${a}`) })}
                        </p>
                      {/if}
                    {/if}
                  </div>
                {/each}
                {#if asking === peer.id}
                  <form class="ask" onsubmit={(e) => (e.preventDefault(), void askToTalk(peer))}>
                    <label class="field">
                      {t('people.talkTopic')}
                      <input bind:value={topic} maxlength={TOPIC_MAX} autocomplete="off" data-testid="talk-topic" />
                    </label>
                    <div class="actions">
                      <button type="submit" class="btn" data-testid="talk-send">{t('people.talkSend')}</button>
                      <button type="button" class="btn soft" onclick={() => (asking = null)}>{t('people.cancel')}</button>
                    </div>
                  </form>
                {:else}
                  <div class="actions">
                    <button type="button" class="btn" data-testid="talk-ask" onclick={() => ((asking = peer.id), (topic = ''))}>
                      <DropDot concepts={['curiosity']} size={16} />{t('people.talkAsk')}
                    </button>
                    {#if reachable(peer)}
                    <button type="button" class="btn alarm" data-testid="help-call" onclick={() => void callHelp(peer)}>
                      <DropDot concepts={['worry']} size={16} />{t('people.helpCall')}
                    </button>
                    {/if}
                  </div>
                {/if}
              </div>
            {#if removing === peer.id}
              <div class="actions">
                <span>{fill(t('people.removeConfirm'), { name: peer.name })}</span>
                <button type="button" class="btn danger" onclick={() => void remove(peer)}>{t('people.removeYes')}</button>
                <button type="button" class="btn soft" onclick={() => (removing = null)}>{t('people.cancel')}</button>
              </div>
            {:else}
              <div class="actions">
                <button type="button" class="btn" data-testid="people-send" onclick={() => void send(peer)}><DropDot concepts={['affection']} size={16} />{t('people.send')}</button>
                <button type="button" class="btn soft" onclick={() => (removing = peer.id)}>{t('people.remove')}</button>
              </div>
            {/if}
          </li>
        {/each}
        {#each again as peer (peer.id)}
          <li class="peer" data-pair-again={peer.peerId}>
            <h4><span class="dot" style:background={dot(peer.hue)}></span>{peer.name}</h4>
            <!-- TEMP: reuses the pairing hint until a dedicated "pair again" text lands in the locales (backlog). -->
            <p class="muted">{t('people.pair.hint')}</p>
            {#if removing === peer.id}
              <div class="actions">
                <span>{fill(t('people.removeConfirm'), { name: peer.name })}</span>
                <button type="button" class="btn danger" onclick={() => void remove(peer)}>{t('people.removeYes')}</button>
                <button type="button" class="btn soft" onclick={() => (removing = null)}>{t('people.cancel')}</button>
              </div>
            {:else}
              <div class="actions">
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
  .alt {
    margin: 0.4rem 0 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .nobody {
    display: grid;
    justify-items: center;
    gap: 0.2rem;
    padding: 0.5rem 0;
  }
  .nobody p {
    margin: 0;
  }
  .nobody svg {
    width: 10rem;
    height: 5rem;
    opacity: 0.55;
    fill: var(--c-connection);
    overflow: visible;
  }
  .nobody .shine {
    fill: rgb(255 255 255 / 0.6);
  }
  @media (prefers-reduced-motion: no-preference) {
    .nobody .a,
    .nobody .b {
      animation: lean 4.5s ease-in-out infinite alternate;
    }
    .nobody .b {
      animation-name: lean-back;
    }
    @keyframes lean {
      to {
        transform: translateX(-5px);
      }
    }
    @keyframes lean-back {
      to {
        transform: translateX(5px);
      }
    }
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
  .talks,
  .msg,
  .ask {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .talks {
    padding-top: 0.3rem;
  }
  .help-msg {
    color: var(--c-threat);
  }
  .advice {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding-top: 0.3rem;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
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
    gap: 0.5rem;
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
  .btn.alarm {
    border-color: color-mix(in oklab, var(--c-threat) 70%, transparent);
    background: color-mix(in oklab, var(--c-threat) 18%, transparent);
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
