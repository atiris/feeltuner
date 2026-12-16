<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { activeId } from './session.svelte';
  import { saveRewarded } from './reward-state.svelte';
  import { INTENSITY_DEFAULT, NOTE_MAX, moodOf, type Entry } from '../domain/entry';
  import NoteCount from './NoteCount.svelte';
  import { FAMILY_IDS, conceptColor, model, type FamilyId } from '../domain/model';
  import { MAX_BLEND, ShakeDetector, blendCard, blendIdOf, trayConcepts } from '../domain/sandbox';
  import { mixLab, oklchToOklab, type Lab } from '../gfx/color';
  import { inContact } from '../gfx/field';
  import { dock } from './dock-state.svelte';
  import { dotSize } from './drop-style';
  import DropDot from './DropDot.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';
  import { playCadence, playTone } from './sound';
  import { currentStage, field } from './stage.svelte';
  import { showToast } from './toast-state.svelte';
  import { offerHintTip, useHintView } from './concept-hint.svelte';

  const msg = (key: string): string => t(key as MessageKey);
  const audience = dock.kids ? 'kid' : 'adult';
  const families = [...new Set(trayConcepts(null, audience).map((c) => c.family))] as FamilyId[];
  const concepts = new Map(model.concepts.map((c) => [c.id, c]));

  /** Drop radius for one feeling; a blend grows by area. */
  const DROP_R = 34;
  const MAX_R = 78;
  const TAP_PX = 8;
  const SWIPE_PX = 150;

  let family = $state<FamilyId | null>(null);
  /** The tray starts with the basic feelings; families and the rest sit behind "More feelings". */
  let more = $state(false);
  const tray = $derived(more ? trayConcepts(family, audience) : trayConcepts(null, 'kid'));

  /** The feelings each drop holds: one, or up to three once drops are blended. */
  const holds = new Map<number, string[]>();
  const radii = new Map<number, { r: number; drain: boolean }>();
  let fieldEl: HTMLElement | undefined = $state();

  interface Card {
    ballId: number;
    concepts: string[];
  }
  let cards = $state<Card[]>([]);
  interface Label {
    key: number;
    text: string;
    x: number;
    y: number;
  }
  let labels = $state<Label[]>([]);
  let logging = $state<string[] | null>(null);
  let tag = $state('');
  let note = $state('');
  let saving = $state(false);
  let saveError = $state(false);
  let spotIndex = 0;

  const labOf = (cid: string): Lab => {
    const o = conceptColor(model, concepts.get(cid)!);
    return oklchToOklab(o.l, o.c, o.h);
  };

  const area = (): { left: number; top: number; width: number; height: number } => {
    const r = fieldEl?.getBoundingClientRect();
    return r ? { left: r.left, top: r.top, width: r.width, height: r.height } : { left: 0, top: 120, width: innerWidth, height: 300 };
  };

  /** Resting spots that walk around the pool so tapped drops do not stack. */
  function nextSpot(): { x: number; y: number } {
    const a = area();
    const spots = [[0.5, 0.3], [0.22, 0.55], [0.78, 0.55], [0.5, 0.8], [0.25, 0.25], [0.75, 0.25]] as const;
    const [fx, fy] = spots[spotIndex++ % spots.length]!;
    return { x: a.left + a.width * fx, y: a.top + a.height * fy };
  }

  const refresh = (): void => {
    cards = [...holds].filter(([, ids]) => ids.length > 1).map(([ballId, ids]) => ({ ballId, concepts: ids }));
    currentStage()?.touchField();
  };

  function addDrop(cid: string, x: number, y: number): number | null {
    const id = field.add(x, y, 4, labOf(cid));
    if (id === null) return null;
    holds.set(id, [cid]);
    radii.set(id, { r: DROP_R, drain: false });
    playTone(concepts.get(cid)!.family, INTENSITY_DEFAULT);
    refresh();
    return id;
  }

  /** The free drop (other than `id`) that `id` rests on, if blending is allowed. */
  function overlapping(id: number): number | null {
    const b = field.get(id);
    if (!b) return null;
    let best: number | null = null;
    let bestD = Infinity;
    for (const o of field.pools) {
      if (o.id === id || !holds.has(o.id)) continue;
      const d = Math.hypot(o.x - b.x, o.y - b.y);
      if (inContact(d, o.r, b.r) && d < bestD) [best, bestD] = [o.id, d];
    }
    if (best === null) return null;
    const union = new Set([...holds.get(id)!, ...holds.get(best)!]);
    return union.size <= MAX_BLEND ? best : null;
  }

  /** Two drops become one blend: one pool, the colors mixed, the area added. */
  function blend(a: number, b: number): void {
    const pa = field.get(a)!;
    const pb = field.get(b)!;
    const ra = radii.get(a)?.r ?? pa.r;
    const rb = radii.get(b)?.r ?? pb.r;
    const ids = [...new Set([...holds.get(a)!, ...holds.get(b)!])];
    const wa = pa.r * pa.r;
    const wb = pb.r * pb.r;
    const x = (pa.x * wa + pb.x * wb) / (wa + wb);
    const y = (pa.y * wa + pb.y * wb) / (wa + wb);
    const lab = mixLab([pa.lab, pb.lab], [wa, wb]);
    for (const id of [a, b]) {
      field.remove(id);
      holds.delete(id);
      radii.delete(id);
    }
    const id = field.add(x, y, Math.max(pa.r, pb.r), lab);
    if (id === null) return;
    holds.set(id, ids);
    radii.set(id, { r: Math.min(MAX_R, Math.hypot(ra, rb)), drain: false });
    for (const cid of ids) playTone(concepts.get(cid)!.family, INTENSITY_DEFAULT);
    refresh();
  }

  function drain(id: number): void {
    const b = field.get(id);
    if (!b) return;
    // A drained drop flows off the nearest side edge.
    const e = { x: b.x < innerWidth / 2 ? -80 : innerWidth + 80 };
    field.setTarget(id, e.x, b.y);
    radii.set(id, { r: 0, drain: true });
  }

  function clearPool(): void {
    for (const id of holds.keys()) drain(id);
    holds.clear();
    refresh();
  }

  // Pointers: a drop from the tray (tap or drag), a drop in the pool (drag, blend on release),
  // and a quick sideways swipe on empty water that clears the pool.
  let press: { cid: string; x: number; y: number } | null = null;
  let dragging: number | null = null;
  let swipe: { x: number; y: number; at: number } | null = null;
  const shake = new ShakeDetector();

  const ignore = (e: Event): boolean =>
    e.target instanceof Element && !!e.target.closest('a, button, input, textarea, select, summary, .panel, .sheet, .dock');

  function trayDown(e: PointerEvent, cid: string): void {
    if (e.button !== 0) return;
    press = { cid, x: e.clientX, y: e.clientY };
    askMotion();
  }

  function onDown(e: PointerEvent): void {
    if (ignore(e) || logging) return;
    const stage = currentStage();
    if (!stage) return;
    const pool = field.hit(e.clientX, e.clientY);
    if (pool && holds.has(pool.id)) {
      dragging = pool.id;
      field.grab(pool.id, e.clientX, e.clientY);
      stage.touchField();
    } else {
      swipe = { x: e.clientX, y: e.clientY, at: performance.now() };
      askMotion();
    }
  }

  function onMove(e: PointerEvent): void {
    currentStage()?.pointerMove(e.clientX, e.clientY, e.pointerType === 'mouse');
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP_PX) {
      const id = addDrop(press.cid, e.clientX, e.clientY);
      press = null;
      if (id !== null) {
        dragging = id;
        field.grab(id, e.clientX, e.clientY);
      }
    }
    if (dragging !== null) {
      field.drag(dragging, e.clientX, e.clientY);
      currentStage()?.touchField();
    }
  }

  function onUp(e: PointerEvent): void {
    currentStage()?.release();
    if (press) {
      const { cid } = press;
      press = null;
      const spot = nextSpot();
      addDrop(cid, spot.x, spot.y);
    }
    if (dragging !== null) {
      const id = dragging;
      dragging = null;
      const b = field.get(id);
      if (b) {
        // The held drop trails the finger a little; where the finger let go counts.
        b.x = e.clientX;
        b.y = e.clientY;
        b.vx = b.vy = 0;
        b.held = false;
        b.tx = b.x;
        b.ty = b.y;
        const other = overlapping(id);
        if (other !== null) blend(id, other);
        else currentStage()?.touchField();
      }
    } else if (swipe) {
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dy) < Math.abs(dx) / 2 && performance.now() - swipe.at < 500) clearPool();
      else if (Math.hypot(dx, dy) < TAP_PX) currentStage()?.spill(e.clientX, e.clientY);
    }
    swipe = null;
  }

  const onLeave = (): void => currentStage()?.pointerLeave();

  /** iOS asks for motion access from a tap; elsewhere this does nothing. */
  let motionAsked = false;
  function askMotion(): void {
    if (motionAsked) return;
    motionAsked = true;
    const ask = (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    void ask?.call(DeviceMotionEvent)?.catch(() => {});
  }

  function onMotion(e: DeviceMotionEvent): void {
    const a = e.acceleration ?? e.accelerationIncludingGravity;
    if (a && shake.push(performance.now(), a.x ?? 0, a.y ?? 0, a.z ?? 0)) clearPool();
  }

  function cardInfo(c: Card): { name: string; curated: { name: string; meaning: string }[]; both: boolean } {
    const info = blendCard(c.concepts);
    const names = info.concepts.map((id) => msg(`concept.${id}.label`)).join(' + ');
    return {
      name: info.curated.length ? info.curated.map((b) => msg(`blend.${b.id}.name`)).join(', ') : names,
      curated: info.curated.map((b) => ({ name: msg(`blend.${b.id}.name`), meaning: msg(`blend.${b.id}.meaning`) })),
      both: info.curated.length === 0,
    };
  }

  function buildLabels(): void {
    const next: Label[] = [];
    for (const [id, ids] of holds) {
      const b = field.get(id);
      if (!b) continue;
      const text =
        ids.length === 1
          ? msg(`concept.${ids[0]}.label`)
          : cardInfo({ ballId: id, concepts: ids }).name;
      next.push({ key: id, text, x: b.x, y: b.y + b.r + 2 });
    }
    const sig = (l: Label[]): string => l.map((x) => `${x.key}|${x.text}|${Math.round(x.x)}|${Math.round(x.y)}`).join(';');
    if (sig(next) !== sig(labels)) labels = next;
  }

  let raf = 0;
  let last = 0;
  function frame(now: number): void {
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    const k = 1 - Math.exp(-dt * 7);
    let moved = false;
    for (const [id, tw] of radii) {
      const b = field.get(id);
      if (!b) {
        radii.delete(id);
        continue;
      }
      moved = true;
      if (Math.abs(tw.r - b.r) > 0.25) b.r += (tw.r - b.r) * k;
      else {
        b.r = tw.r;
        radii.delete(id);
      }
      if (tw.drain && b.r < 2) {
        field.remove(id);
        radii.delete(id);
      }
    }
    if (moved) currentStage()?.touchField();
    buildLabels();
    raf = requestAnimationFrame(frame);
  }

  async function logIt(): Promise<void> {
    if (!logging || saving) return;
    saving = true;
    saveError = false;
    const feelings = logging.map((conceptId) => ({ conceptId, intensity: INTENSITY_DEFAULT }));
    const blendId = blendIdOf(logging);
    const entry: Entry = {
      id: crypto.randomUUID(),
      profileId: activeId(),
      time: Date.now(),
      feelings,
      ...(blendId ? { blendId } : {}),
      bodyStates: [],
      body: [],
      tag: tag.trim(),
      note: note.trim(),
      shareLevel: 'private',
    };
    try {
      const mood = moodOf(feelings)!;
      await saveRewarded(await getDb(), entry, mood);
      dock.mood = mood;
    } catch {
      saveError = true;
      saving = false;
      return;
    }
    playCadence();
    showToast({ message: t('sandbox.logged'), undo: null });
    logging = null;
    tag = '';
    note = '';
    saving = false;
  }

  /** The pool shrinks when cards appear: drops resting outside it flow back in. */
  function keepInside(): void {
    const a = area();
    for (const [id] of holds) {
      const b = field.get(id);
      if (!b || b.held) continue;
      const r = radii.get(id)?.r ?? b.r;
      const y = Math.min(Math.max(b.ty, a.top + r), Math.max(a.top + r, a.top + a.height - r));
      if (y !== b.ty) field.setTarget(id, b.tx, y);
    }
    currentStage()?.touchField();
  }

  onMount(() => {
    void offerHintTip();
    // Misty explains a single drop in the pool too; choosing a feeling pours it in, like a tap on the tray.
    const dropHint = useHintView({
      at: (x, y) => {
        const pool = field.hit(x, y);
        const ids = pool ? holds.get(pool.id) : undefined;
        return ids?.length === 1 ? ids[0]! : null;
      },
      chooser: (cid) => () => {
        const spot = nextSpot();
        addDrop(cid, spot.x, spot.y);
      },
    });
    const resize = new ResizeObserver(keepInside);
    if (fieldEl) resize.observe(fieldEl);
    raf = requestAnimationFrame(frame);
    addEventListener('pointerdown', onDown);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('pointermove', onMove);
    addEventListener('devicemotion', onMotion);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      dropHint();
      cancelAnimationFrame(raf);
      resize.disconnect();
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('pointermove', onMove);
      removeEventListener('devicemotion', onMotion);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      field.clear();
      currentStage()?.touchField();
    };
  });
</script>

<section class="sandbox" data-testid="sandbox">
  <div class="head">
    <h2>{t('nav.sandbox')}</h2>
    <p class="hint">{t('sandbox.hint')}</p>
  </div>

  <div class="field" class:empty={!labels.length} bind:this={fieldEl} data-testid="sandbox-field">
    {#if !labels.length}<p>{t('sandbox.empty')}</p>{/if}
  </div>

  <div class="labels" aria-hidden="true">
    {#each labels as l (l.key)}
      <span class="label" style:left="{l.x}px" style:top="{l.y}px">{l.text}</span>
    {/each}
  </div>

  <div class="panel">
    {#if cards.length}
      <ul class="cards" aria-label={t('sandbox.cards')}>
        {#each cards as c (c.ballId)}
          {@const info = cardInfo(c)}
          <li class="card" data-testid="blend-card">
            <h3>{info.name}</h3>
            {#if info.both}
              <p>{t(c.concepts.length > 2 ? 'sandbox.all' : 'tune.blend.both')}</p>
              {#each c.concepts as id (id)}
                <p class="gloss"><b>{msg(`concept.${id}.label`)}:</b> {msg(`concept.${id}.gloss`)}</p>
              {/each}
            {:else}
              {#each info.curated as b (b.name)}
                <p>{#if info.curated.length > 1}<b>{b.name}:</b>{' '}{/if}{b.meaning}</p>
              {/each}
            {/if}
            <button class="chip save" onclick={() => (logging = c.concepts)}>{t('sandbox.log')}</button>
          </li>
        {/each}
      </ul>
    {/if}

    {#if more}
      <div class="chips scroll" role="group" aria-label={t('sandbox.family')}>
        <button class="chip tiny" aria-pressed={family === null} onclick={() => (family = null)}>{t('sandbox.family.all')}</button>
        {#each families as f (f)}
          <button class="chip tiny" aria-pressed={family === f} onclick={() => (family = f)}>{msg(`family.${f}.name`)}</button>
        {/each}
      </div>
    {/if}

    <div class="chips scroll tray" role="group" aria-label={t('sandbox.tray')} data-testid="sandbox-tray">
      {#each tray as c (c.id)}
        <button class="chip drop" data-concept={c.id} onpointerdown={(e) => trayDown(e, c.id)}>
          <DropDot concepts={[c.id]} size={dotSize(3, 16, 30)} />
          {msg(`concept.${c.id}.label`)}
        </button>
      {/each}
    </div>

    <div class="chips">
      <button class="chip soft" disabled={!labels.length} onclick={clearPool}>{t('sandbox.clear')}</button>
      {#if audience === 'adult'}
        <button
          class="chip soft"
          aria-pressed={more}
          onclick={() => {
            more = !more;
            family = null;
          }}
        >
          {t(more ? 'sandbox.fewer' : 'sandbox.more')}
        </button>
      {/if}
    </div>
  </div>
</section>

{#if logging}
  <Sheet label={t('tune.sheet.title')} onclose={() => (logging = null)}>
    <form
      class="log"
      onsubmit={(e) => {
        e.preventDefault();
        void logIt();
      }}
    >
      <h3>{t('tune.sheet.title')}</h3>
      <label>
        {t('tune.tag.label')}
        <input type="text" bind:value={tag} maxlength="60" placeholder={t('tune.tag.placeholder')} />
      </label>
      <label>
        {t('tune.note.label')}
        <textarea bind:value={note} rows="3" maxlength={NOTE_MAX}></textarea>
        <NoteCount text={note} />
      </label>
      {#if saveError}<p class="error" role="alert">{t('tune.error.save')}</p>{/if}
      <div class="chips">
        <button type="button" class="chip soft" onclick={() => (logging = null)}>{t('tune.sheet.cancel')}</button>
        <button type="submit" class="chip save" disabled={saving}>{t('tune.sheet.save')}</button>
      </div>
    </form>
  </Sheet>
{/if}

<style>
  .sandbox {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    /* The bottom row stays above the resting drop, as on tune. */
    padding: var(--space) var(--space) 10rem;
  }
  h2 {
    margin: 0 0 0.25rem;
    font-size: var(--fs-2);
    font-weight: 600;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .field {
    flex: 1;
    min-height: 9rem;
    display: grid;
    place-items: center;
    margin: 0.8rem 0;
    border-radius: 2.4rem;
    border: 1px solid transparent;
    transition: border-color var(--dur-slow) var(--ease-out);
  }
  /* An empty pool still reads as a place to pour into: a faint rim and one line of invitation. */
  .field.empty {
    border-color: rgb(255 255 255 / 0.18);
    background:
      linear-gradient(180deg, rgb(120 190 230 / 0.16), rgb(60 110 190 / 0.06) 70%),
      radial-gradient(closest-side, rgb(255 255 255 / 0.05), transparent);
    box-shadow:
      inset 0 2px 0 rgb(255 255 255 / 0.16),
      inset 0 -14px 28px -10px rgb(80 140 220 / 0.28);
  }
  @media (prefers-reduced-motion: no-preference) {
    .field.empty {
      animation: pool-wave 9s ease-in-out infinite alternate;
    }
    @keyframes pool-wave {
      from {
        border-radius: 2.4rem 2.8rem 2.2rem 2.6rem / 2.6rem 2.2rem 2.8rem 2.4rem;
      }
      to {
        border-radius: 2.8rem 2.2rem 2.6rem 2.2rem / 2.2rem 2.6rem 2.2rem 2.8rem;
      }
    }
  }
  .field p {
    max-width: 15rem;
    margin: 0;
    padding: 0 1rem;
    text-align: center;
    text-wrap: balance;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .labels {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 2;
  }
  .label {
    position: absolute;
    transform: translateX(-50%);
    max-width: 9rem;
    text-align: center;
    font-size: var(--fs-0);
    line-height: 1.2;
    color: var(--text);
    text-shadow: 0 1px 6px rgb(0 0 0 / 0.6);
  }
  .panel {
    position: relative;
    z-index: 3;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-height: 52dvh;
    overflow-y: auto;
    margin: 0 calc(-1 * var(--space));
    padding: 0.4rem var(--space) 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  /* Scrolling rows run to the screen edges and fade there; the padding keeps chip shadows unclipped. */
  .chips.scroll {
    flex-wrap: nowrap;
    overflow-x: auto;
    margin: -0.4rem calc(-1 * var(--space)) -0.9rem;
    padding: 0.4rem var(--space) 0.9rem;
    scrollbar-width: none;
    mask-image: linear-gradient(to right, transparent, #000 var(--space), #000 calc(100% - 2.5rem), transparent);
  }
  .tray .chip {
    touch-action: pan-x;
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    user-select: none;
  }
  .chips.scroll .chip {
    flex: none;
  }
  .chip {
    --tint: var(--c-mixed);
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    padding: 0.7rem 1.1rem;
    min-height: 2.75rem;
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
    background:
      radial-gradient(120% 160% at 28% 8%, rgb(255 255 255 / 0.3), transparent 55%),
      color-mix(in oklab, var(--tint) 38%, rgb(255 255 255 / 0.05));
    backdrop-filter: blur(14px) saturate(1.5);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.4),
      0 6px 18px rgb(0 0 0 / 0.28);
    cursor: pointer;
    transition:
      transform var(--dur-base) var(--ease-spring),
      border-radius var(--dur-base) var(--ease-out);
  }
  .chip:hover {
    border-radius: 1.6rem 1.2rem 1.5rem 1.3rem;
  }
  .chip:active {
    transform: scale(1.06, 0.9);
  }
  .chip.soft {
    --tint: transparent;
    color: var(--text-dim);
  }
  .chip.save {
    --tint: var(--c-approach);
    font-weight: 600;
  }
  .chip.tiny {
    min-height: 2.25rem;
    padding: 0.4rem 0.8rem;
    font-size: var(--fs-0);
  }
  .chip[aria-pressed='true'] {
    --tint: var(--c-calm);
    border-color: rgb(255 255 255 / 0.6);
  }
  .chip:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .chip:focus-visible,
  input:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .cards {
    display: flex;
    gap: 0.6rem;
    margin: 0;
    padding: 0 0 0.25rem;
    list-style: none;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
  }
  .card {
    flex: 0 0 82%;
    scroll-snap-align: start;
    padding: 0.8rem 1rem;
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: rgb(255 255 255 / 0.06);
    backdrop-filter: blur(14px);
    font-size: var(--fs-0);
  }
  .card h3 {
    margin: 0 0 0.25rem;
    font-size: var(--fs-1);
  }
  .card p {
    margin: 0 0 0.4rem;
  }
  .gloss {
    color: var(--text-dim);
  }
  .log {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .log h3 {
    margin: 0;
  }
  .log label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .log input,
  .log textarea {
    font: inherit;
    color: var(--text);
    padding: 0.6rem 0.8rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  @media (min-width: 900px) {
    .sandbox {
      max-width: 44rem;
      margin: 0 auto;
      width: 100%;
    }
  }
</style>
