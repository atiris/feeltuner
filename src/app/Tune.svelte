<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { activeId, defaultShare, isGuest } from './session.svelte';
  import { shareFields, type ShareLevel } from '../domain/share';
  import NeedChips from './NeedChips.svelte';
  import ShareLevelPicker from './ShareLevelPicker.svelte';
  import { saveRewarded } from './reward-state.svelte';
  import {
    INTENSITY_DEFAULT,
    NOTE_MAX,
    blendOf,
    clampIntensity,
    moodOf,
    type Entry,
  } from '../domain/entry';
  import { conceptColor, model, type Concept, type Question } from '../domain/model';
  import { Tune, maxQuestions, type DontKnow } from '../domain/tune';
  import { needsSafetyCard } from '../domain/whatnow';
  import { familyLab, oklchToOklab, type Family, type Lab } from '../gfx/color';
  import { dock } from './dock-state.svelte';
  import { hint, offerHintTip, useHintView } from './concept-hint.svelte';
  import { playCadence, playTone } from './sound';
  import { t, type MessageKey } from './i18n.svelte';
  import NoteCount from './NoteCount.svelte';
import { conceptLabel } from './concept-label';
  import HelpLink from './HelpLink.svelte';
  import { routeHref } from './routes';
  import WhatNow from './WhatNow.svelte';
  import Sheet from './Sheet.svelte';
  import BodyMap from './BodyMap.svelte';
  import AreaChips from './AreaChips.svelte';
  import { cleanOther, type AreaId } from '../domain/area';
  import type { BodyMark } from '../domain/body';
  import { currentStage, field, gfx } from './stage.svelte';
  import {
    edgeTarget,
    familyRadius,
    MIN_POOL_R,
    intensityRadius,
    poolMax,
    pourSlot,
    rowSlot,
    type Area,
  } from './tune-math';

  const msg = (key: string): string => t(key as MessageKey);

  type Phase = 'ask' | 'compare' | 'result' | 'saved';
  interface Label {
    key: string;
    text: string;
    sub: string;
    x: number;
    y: number;
    kind: 'family' | 'concept' | 'blend';
    on: boolean;
  }

  const audience = dock.kids ? 'kid' : 'adult';
  /** The body states a child names itself; the rest speak in adult words. */
  const KID_BODY_STATES = ['tired', 'hungry', 'unwell'];
  const tune = new Tune(audience);
  const bodyTitle = $derived(t(audience === 'kid' ? 'tune.body.title.kid' : 'tune.body.title'));
  /** Every concept drop at rest has this one size, so the labels sit in an even row. */
  const DROP_R = intensityRadius(INTENSITY_DEFAULT);
  const familyOrder =[...new Set(model.concepts.filter((c) => audience === 'adult' || c.level === 'core').map((c) => c.family))];

  let phase = $state<Phase>('ask');
  let question = $state<Question | null>(tune.next());
  let asked = $state(0);
  let compare = $state<DontKnow | null>(null);
  let fromCompare = false;
  let results = $state<Concept[]>([]);
  let selected = $state<string[]>([]);
  let active = $state<string | null>(null);
  let strength = $state<Record<string, number>>({});
  let blend = $state<{ a: string; b: string } | null>(null);
  let bodyPicked = $state<string[]>([]);
  let bodyMarks = $state<BodyMark[]>([]);
  let bodyOpen = $state(false);
  let areas = $state<AreaId[]>([]);
  let areaOther = $state('');
  let sheet = $state(false);
  let tag = $state('');
  let note = $state('');
  let shareLevel = $state<ShareLevel>(defaultShare());
  let talk = $state(false);
  let needs = $state<string[]>([]);
  /** Kid mode and guest sessions never share. */
  const canShare = $derived(!dock.kids && !isGuest());
  let saving = $state(false);
  let saveError = $state(false);
  let labels = $state<Label[]>([]);
  let halo = $state<{ x: number; y: number; r: number } | null>(null);
  let saved = $state<Entry | null>(null);
  let whatNow = $state(false);
  let fieldEl: HTMLElement | undefined = $state();

  /** Ball ids by family id and by concept id. */
  const fam = new Map<string, number>();
  const con = new Map<string, number>();
  /** Concepts on show in a row (comparison and result), in slot order. */
  let shown: string[] = [];
  const radii = new Map<number, { r: number; drain: boolean }>();
  const baseLab = new Map<string, Lab>();

  const area = (): Area => {
    const r = fieldEl?.getBoundingClientRect();
    return r
      ? { left: r.left + 8, top: r.top + 8, width: Math.max(r.width - 16, 1), height: Math.max(r.height - 16, 1) }
      : { left: 0, top: 120, width: innerWidth, height: 300 };
  };

  const conceptLab = (c: Concept): Lab => {
    const o = conceptColor(model, c);
    return oklchToOklab(o.l, o.c, o.h);
  };

  function sync(): void {
    question = tune.next();
    asked = tune.asked;
  }

  function drain(id: number): void {
    const b = field.get(id);
    if (!b) return;
    const e = edgeTarget({ x: b.x, y: b.y }, innerWidth);
    field.setTarget(id, e.x, e.y);
    radii.set(id, { r: 0, drain: true });
  }

  function drainFamilies(): void {
    for (const id of fam.values()) drain(id);
    fam.clear();
  }

  function drainConcepts(): void {
    for (const id of con.values()) drain(id);
    con.clear();
    baseLab.clear();
    shown = [];
    blend = null;
  }

  /** Families flow by likelihood: unlikely ones shrink and drain, likely ones grow. */
  function updateFamilies(): void {
    const share = new Map<string, number>();
    for (const c of tune.ranked()) share.set(c.concept.family, (share.get(c.concept.family) ?? 0) + c.share);
    const leader = Math.max(...share.values());
    const a = area();
    const max = poolMax(familyOrder.length, a);
    familyOrder.forEach((f, i) => {
      const r = familyRadius(share.get(f) ?? 0, leader, max);
      const slot = pourSlot(i, familyOrder.length, a);
      let id = fam.get(f);
      if (id !== undefined && !field.get(id)) id = undefined;
      if (r === 0) {
        if (id !== undefined) drain(id);
        fam.delete(f);
        return;
      }
      if (id === undefined) {
        const added = field.add(slot.x, slot.y, 2, familyLab(f as Family));
        if (added === null) return;
        id = added;
        fam.set(f, id);
      }
      field.setTarget(id, slot.x, slot.y);
      radii.set(id, { r, drain: false });
    });
    currentStage()?.touchField();
  }

  /** Concept drops in a row; each is split off its family pool when that is still there. */
  function showConcepts(list: Concept[], radiusOf: (c: Concept) => number): void {
    shown = list.map((c) => c.id);
    const byFamily = new Map<string, Concept[]>();
    for (const c of list) byFamily.set(c.family, [...(byFamily.get(c.family) ?? []), c]);
    const a = area();
    for (const [f, cs] of byFamily) {
      const pid = fam.get(f);
      let ids: number[] = [];
      if (pid !== undefined && field.get(pid)) {
        radii.delete(pid);
        ids = cs.length >= 2 ? field.split(pid, cs.length) : [pid];
      }
      fam.delete(f);
      for (const c of cs.slice(ids.length)) {
        const slot = rowSlot(shown.indexOf(c.id), shown.length, a);
        const id = field.add(slot.x, slot.y, 4, conceptLab(c));
        if (id !== null) ids.push(id);
      }
      cs.forEach((c, i) => {
        const id = ids[i];
        if (id === undefined) return;
        baseLab.set(c.id, conceptLab(c));
        con.set(c.id, id);
        radii.set(id, { r: radiusOf(c), drain: false });
      });
    }
    drainFamilies();
    restyle();
    relayout();
  }

  /** Chosen drops keep their color; the others rest paler. */
  function restyle(): void {
    for (const [cid, id] of con) {
      const b = field.get(id);
      const base = baseLab.get(cid);
      if (!b || !base) continue;
      const on = phase !== 'result' || selected.includes(cid);
      b.lab = on ? [...base] : [base[0] * 0.92, base[1] * 0.7, base[2] * 0.7];
    }
    currentStage()?.touchField();
  }

  function relayout(): void {
    const a = area();
    if (phase === 'ask') {
      familyOrder.forEach((f, i) => {
        const id = fam.get(f);
        const slot = pourSlot(i, familyOrder.length, a);
        if (id !== undefined) field.setTarget(id, slot.x, slot.y);
      });
    } else {
      shown.forEach((cid, i) => {
        const id = con.get(cid);
        if (id === undefined || blendIds().includes(cid)) return;
        const slot = rowSlot(i, shown.length, a);
        field.setTarget(id, slot.x, slot.y);
      });
      if (blend) {
        const mid = rowSlot(Math.min(shown.indexOf(blend.a), shown.indexOf(blend.b)) , shown.length, a);
        for (const cid of blendIds()) {
          const id = con.get(cid);
          if (id !== undefined) field.setTarget(id, mid.x, mid.y);
        }
      }
    }
    currentStage()?.touchField();
  }

  const blendIds = (): string[] => (blend ? [blend.a, blend.b] : []);

  function answer(a: 'yes' | 'no' | 'maybe' | 'dont_know'): void {
    if (phase !== 'ask') return;
    const dk = tune.answer(a);
    sync();
    if (dk) {
      compare = dk;
      fromCompare = false;
      phase = 'compare';
      drainFamilies();
      showConcepts(dk.candidates, () => DROP_R);
      return;
    }
    if (tune.done) enterResult(tune.result().map((r) => r.concept), false);
    else updateFamilies();
  }

  function enterResult(list: Concept[], reuse: boolean, pick?: string): void {
    phase = 'result';
    results = list;
    const first = pick ?? list[0]!.id;
    selected = [first];
    active = first;
    strength = Object.fromEntries(list.map((c) => [c.id, INTENSITY_DEFAULT]));
    blend = null;
    bodyPicked = [];
    bodyMarks = [];
    bodyOpen = false;
    areas = [];
    areaOther = '';
    if (reuse) {
      for (const c of list) {
        const id = con.get(c.id);
        if (id !== undefined) radii.set(id, { r: DROP_R, drain: false });
      }
      restyle();
      relayout();
    } else {
      showConcepts(list, () => DROP_R);
    }
  }

  function pickCompared(c: Concept): void {
    if (!compare) return;
    fromCompare = true;
    enterResult(compare.candidates, true, c.id);
  }

  function back(): void {
    if (phase === 'compare') {
      compare = null;
      phase = 'ask';
      drainConcepts();
      updateFamilies();
    } else if (phase === 'result' && fromCompare && compare) {
      fromCompare = false;
      phase = 'compare';
      selected = [];
      restyle();
      for (const c of compare.candidates) {
        const id = con.get(c.id);
        if (id !== undefined) radii.set(id, { r: DROP_R, drain: false });
      }
    } else if (phase === 'result' || (phase === 'ask' && tune.asked > 0)) {
      if (phase === 'result') {
        phase = 'ask';
        drainConcepts();
      }
      tune.back();
      sync();
      updateFamilies();
    }
  }

  function toggle(cid: string): void {
    if (blend && blendIds().includes(cid)) separate();
    if (selected.includes(cid)) {
      selected = selected.filter((x) => x !== cid);
      if (active === cid) active = selected[selected.length - 1] ?? null;
    } else {
      selected = [...selected, cid];
      active = cid;
      playTone(model.concepts.find((c) => c.id === cid)!.family, strength[cid] ?? INTENSITY_DEFAULT);
    }
    restyle();
  }

  function setStrength(cid: string, value: number): void {
    const v = clampIntensity(value);
    strength[cid] = v;
    const targets = blend && blendIds().includes(cid) ? blendIds() : [cid];
    if (targets.length === 2) {
      const [a, b] = blendIds() as [string, string];
      const ra = intensityRadius(strength[a] ?? v);
      const rb = intensityRadius(strength[b] ?? v);
      const ia = con.get(a);
      const ib = con.get(b);
      const alive = [ia, ib].filter((id): id is number => id !== undefined && !!field.get(id));
      for (const id of alive) {
        radii.set(id, { r: alive.length === 2 ? (id === ia ? ra : rb) : Math.hypot(ra, rb), drain: false });
      }
    } else {
      const id = con.get(cid);
      if (id !== undefined) radii.set(id, { r: intensityRadius(v), drain: false });
    }
    currentStage()?.touchField();
  }

  function mergeBlend(a: string, b: string): void {
    const ia = con.get(a);
    const ib = con.get(b);
    if (ia === undefined || ib === undefined || a === b) return;
    if (blend) separate();
    field.join(ia, ib);
    blend = { a, b };
    selected = [...new Set([...selected, a, b])];
    active = a;
    restyle();
    currentStage()?.touchField();
  }

  /** Two fresh drops where the blend was; relayout lets them flow apart. */
  function separate(): void {
    if (!blend) return;
    const { a, b } = blend;
    blend = null;
    for (const cid of [a, b]) {
      const old = con.get(cid);
      const ball = old === undefined ? undefined : field.get(old);
      const other = con.get(cid === a ? b : a);
      const anchor = ball ?? (other === undefined ? undefined : field.get(other));
      if (old !== undefined && ball) field.remove(old);
      const lab = baseLab.get(cid)!;
      const r = intensityRadius(strength[cid] ?? INTENSITY_DEFAULT);
      const id = field.add(anchor?.x ?? 0, anchor?.y ?? 0, r * 0.6, lab);
      if (id !== null) {
        con.set(cid, id);
        radii.set(id, { r, drain: false });
      }
    }
    restyle();
    relayout();
  }

  const conceptOfBall = (id: number): string | undefined => [...con].find(([, v]) => v === id)?.[0];

  // Pointers: tap selects, a drag moves (and may blend), a vertical drag on a chosen drop
  // or a pinch sets its strength.
  interface Gesture {
    id: number;
    cid: string | null;
    sx: number;
    sy: number;
    mode: 'pending' | 'move' | 'strength';
    start: number;
  }
  let gesture: Gesture | null = null;
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch: { d0: number; i0: number } | null = null;
  const STEP_PX = 36;
  const TAP_PX = 7;

  const ignore = (e: Event): boolean =>
    e.target instanceof Element && !!e.target.closest('a, button, input, textarea, summary, .panel, .sheet');

  function onDown(e: PointerEvent): void {
    if (ignore(e) || phase === 'saved') return;
    const stage = currentStage();
    if (!stage) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (phase === 'result' && pointers.size === 2 && active && selected.includes(active)) {
      const [p, q] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      pinch = { d0: Math.hypot(p.x - q.x, p.y - q.y) || 1, i0: strength[active] ?? INTENSITY_DEFAULT };
      gesture = null;
      return;
    }
    if (pointers.size > 1) return;
    const pool = field.hit(e.clientX, e.clientY);
    if (!pool) {
      stage.spill(e.clientX, e.clientY);
      return;
    }
    gesture = {
      id: pool.id,
      cid: conceptOfBall(pool.id) ?? null,
      sx: e.clientX,
      sy: e.clientY,
      mode: 'pending',
      start: 0,
    };
    if (!gesture.cid || phase !== 'result') {
      gesture.mode = 'move';
      field.grab(pool.id, e.clientX, e.clientY);
      stage.touchField();
    }
  }

  function onMove(e: PointerEvent): void {
    currentStage()?.pointerMove(e.clientX, e.clientY, e.pointerType === 'mouse');
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2 && active) {
      const [p, q] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      setStrength(active, pinch.i0 + (Math.hypot(p.x - q.x, p.y - q.y) - pinch.d0) / 40);
      return;
    }
    const g = gesture;
    if (!g) return;
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (g.mode === 'pending' && Math.hypot(dx, dy) > TAP_PX) {
      const chosen = g.cid !== null && selected.includes(g.cid);
      if (chosen && Math.abs(dy) > Math.abs(dx) * 1.2) {
        g.mode = 'strength';
        g.start = strength[g.cid!] ?? INTENSITY_DEFAULT;
        active = g.cid;
      } else {
        g.mode = 'move';
        field.grab(g.id, g.sx, g.sy);
      }
    }
    if (g.mode === 'move') {
      field.drag(g.id, e.clientX, e.clientY);
      currentStage()?.touchField();
    } else if (g.mode === 'strength' && g.cid) {
      setStrength(g.cid, g.start - dy / STEP_PX);
    }
  }

  function onUp(e: PointerEvent): void {
    currentStage()?.release();
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    const g = gesture;
    if (!g) return;
    gesture = null;
    if (g.mode === 'pending' && g.cid) toggle(g.cid);
    if (g.mode === 'move') {
      const other = field.release(g.id);
      currentStage()?.touchField();
      const a = conceptOfBall(g.id);
      const b = other === null ? undefined : conceptOfBall(other);
      if (phase === 'result' && a && b) mergeBlend(a, b);
    }
  }

  const onLeave = (): void => currentStage()?.pointerLeave();

  const blendInfo = $derived.by(() => {
    if (!blend) return null;
    const curated = blendOf(blend.a, blend.b);
    const names = `${conceptLabel(blend.a)} + ${conceptLabel(blend.b)}`;
    return curated
      ? { id: curated.id, name: msg(`blend.${curated.id}.name`), meaning: msg(`blend.${curated.id}.meaning`) }
      : { id: undefined, name: names, meaning: t('tune.blend.both') };
  });

  function buildLabels(): void {
    const next: Label[] = [];
    if (phase === 'ask') {
      for (const [f, id] of fam) {
        const b = field.get(id);
        if (b && b.r > MIN_POOL_R + 2) next.push({ key: f, text: msg(audience === 'kid' ? `family.${f}.kid` : `family.${f}.name`), sub: '', x: b.x, y: b.y + b.r + 2, kind: 'family', on: false });
      }
    } else if (phase === 'compare' || phase === 'result') {
      for (const cid of shown) {
        if (blend && blendIds().includes(cid)) continue;
        const b = field.get(con.get(cid) ?? -1);
        if (b) next.push({ key: cid, text: conceptLabel(cid), sub: '', x: b.x, y: b.y + b.r + 2, kind: 'concept', on: selected.includes(cid) });
      }
      if (blend && blendInfo) {
        const balls = blendIds().map((cid) => field.get(con.get(cid) ?? -1)).filter((b) => !!b);
        if (balls.length) {
          const x = balls.reduce((s, b) => s + b.x, 0) / balls.length;
          const y = Math.max(...balls.map((b) => b.y + b.r)) + 2;
          next.push({ key: 'blend', text: blendInfo.name, sub: blendInfo.id ? '' : blendInfo.meaning, x, y, kind: 'blend', on: true });
        }
      }
    }
    const sig = (l: Label[]): string => l.map((x) => `${x.key}|${x.text}|${x.on}|${Math.round(x.x)}|${Math.round(x.y)}`).join(';');
    if (sig(next) !== sig(labels)) labels = next;
    // The drop Misty is dragged over glows.
    const b = hint.over && shown.includes(hint.over) ? field.get(con.get(hint.over) ?? -1) : undefined;
    const nextHalo = b ? { x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r) } : null;
    if (nextHalo?.x !== halo?.x || nextHalo?.y !== halo?.y || nextHalo?.r !== halo?.r) halo = nextHalo;
  }

  /** Misty explains the drops on the field; choosing one picks it here. */
  const hintView = {
    at: (x: number, y: number): string | null => {
      if (phase !== 'compare' && phase !== 'result') return null;
      const pool = field.hit(x, y);
      const cid = pool ? conceptOfBall(pool.id) : undefined;
      return cid && shown.includes(cid) ? cid : null;
    },
    chooser: (cid: string): (() => void) | null => {
      const candidate = compare?.candidates.find((c) => c.id === cid);
      if (phase === 'compare' && candidate) return () => pickCompared(candidate);
      if (phase === 'result' && results.some((c) => c.id === cid)) {
        return () => {
          if (!selected.includes(cid)) toggle(cid);
        };
      }
      return null;
    },
  };

  let raf = 0;
  let last = 0;
  function frame(now: number): void {
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    let moved = false;
    const k = 1 - Math.exp(-dt * 7);
    for (const [id, tw] of radii) {
      const b = field.get(id);
      if (!b) {
        radii.delete(id);
        continue;
      }
      if (Math.abs(tw.r - b.r) > 0.25) {
        b.r += (tw.r - b.r) * k;
        moved = true;
      } else {
        b.r = tw.r;
        radii.delete(id);
        if (tw.drain || tw.r === 0) field.remove(id);
        moved = true;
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

  const feelingsNow = () => selected.map((cid) => ({ conceptId: cid, intensity: strength[cid] ?? INTENSITY_DEFAULT }));

  async function save(): Promise<void> {
    if (saving || !selected.length) return;
    saving = true;
    saveError = false;
    const feelings = feelingsNow();
    const entry: Entry = {
      id: crypto.randomUUID(),
      profileId: activeId(),
      time: Date.now(),
      feelings,
      ...(blend && blendInfo?.id ? { blendId: blendInfo.id } : {}),
      bodyStates: $state.snapshot(bodyPicked),
      body: $state.snapshot(bodyMarks),
      ...(areas.length ? { areas: $state.snapshot(areas) } : {}),
      ...(areas.includes('other') && cleanOther(areaOther) ? { areaOther: cleanOther(areaOther) } : {}),
      tag: tag.trim(),
      note: note.trim(),
      ...(canShare ? shareFields(shareLevel, talk, $state.snapshot(needs)) : { shareLevel: 'private' as const }),
    };
    const lead = feelings.reduce((m, f) => (f.intensity > m.intensity ? f : m));
    const mood = moodOf(feelings)!;
    try {
      await saveRewarded(await getDb(), entry, mood);
    } catch {
      saveError = true;
      saving = false;
      return;
    }
    saved = entry;
    sheet = false;
    playCadence();
    // The drops spill into the dock drop, which takes the new mood.
    const { x, y } = gfx.place;
    for (const id of con.values()) field.setTarget(id, x, y);
    currentStage()?.touchField();
    const lab = baseLab.get(lead.conceptId) ?? undefined;
    setTimeout(() => {
      currentStage()?.swirl(x, y, lab);
      for (const id of con.values()) field.remove(id);
      con.clear();
      shown = [];
      blend = null;
      dock.mood = mood;
      phase = 'saved';
      whatNow = needsSafetyCard(feelings.map((f) => f.conceptId));
      saving = false;
    }, 650);
  }

  function again(): void {
    location.reload();
  }

  const tease = $derived(saved ? msg(audience === 'kid' ? `concept.${saved.feelings[0]!.conceptId}.kid` : `advice.concept.${saved.feelings[0]!.conceptId}.tells`) : '');

  onMount(() => {
    updateFamilies();
    const dropHint = useHintView(hintView);
    void offerHintTip();
    raf = requestAnimationFrame(frame);
    const resize = new ResizeObserver(relayout);
    if (fieldEl) resize.observe(fieldEl);
    addEventListener('resize', relayout);
    addEventListener('pointerdown', onDown);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      dropHint();
      cancelAnimationFrame(raf);
      resize.disconnect();
      removeEventListener('resize', relayout);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      field.clear();
      currentStage()?.touchField();
    };
  });

  /** The result drop whose short meaning is shown: the one touched last, else the first chosen, else the first offered. */
  const glossOf = $derived(active && selected.includes(active) ? active : (selected[0] ?? results[0]?.id));

  const pictureOf =(q: Question | null, i: 0 | 1): string => (q?.pictures ? msg(`picture.${q.pictures[i]}`) : '');
</script>

<section class="tune" data-phase={phase} data-audience={audience}>
  <div class="head" aria-live="polite">
    {#if phase === 'ask' && question}
      <h2 class="q">{msg(`question.${question.id}.text`)}</h2>
      <p class="hint">{t('tune.hint.ask')} · {t('tune.step').replace('{n}', String(asked + 1)).replace('{max}', String(maxQuestions(audience)))}<HelpLink topic="questions" /></p>
    {:else if phase === 'compare' && compare}
      <h2 class="q">{t('tune.compare.title')}</h2>
      <p class="hint">{audience === 'kid' ? t('tune.compare.hint.kid') : msg(compare.textKey)}</p>
    {:else if phase === 'result'}
      <h2 class="q">{t('tune.result.title')}</h2>
      <p class="hint">{t('tune.result.hint')}</p>
    {:else if phase === 'saved'}
      <h2 class="q">{t('tune.saved.title')}</h2>
    {/if}
  </div>

  <div class="field" bind:this={fieldEl} data-testid="tune-field"></div>

  <div class="labels" aria-hidden="true">
    {#if halo}
      <span class="halo" style:left="{halo.x}px" style:top="{halo.y}px" style:--r="{halo.r}px" data-testid="tune-hint-halo"></span>
    {/if}
    {#each labels as l (l.key)}
      <span class="label {l.kind}" class:on={l.on} style:left="{l.x}px" style:top="{l.y}px">
        {l.text}{#if l.sub}<small>{l.sub}</small>{/if}
      </span>
    {/each}
  </div>

  <div class="panel">
    {#if phase === 'ask'}
      <div class="chips answers" role="group" aria-label={question ? msg(`question.${question.id}.text`) : ''}>
        <button class="chip yes" onclick={() => answer('yes')}>
          {audience === 'kid' ? pictureOf(question, 0) : t('tune.answer.yes')}
        </button>
        <button class="chip no" onclick={() => answer('no')}>
          {audience === 'kid' ? pictureOf(question, 1) : t('tune.answer.no')}
        </button>
        <button class="chip" onclick={() => answer('maybe')}>{t(audience === 'kid' ? 'tune.answer.both' : 'tune.answer.maybe')}</button>
        <button class="chip soft" onclick={() => answer('dont_know')}>{t('tune.answer.dont_know')}</button>
        <button class="chip soft" onclick={back} disabled={asked === 0}>{t('tune.answer.back')}</button>
      </div>
    {:else if phase === 'compare' && compare}
      <ul class="cards">
        {#each compare.candidates as c (c.id)}
          <li class="card" data-concept={c.id}>
            <h3>{conceptLabel(c.id)}</h3>
            <p>{msg(audience === 'kid' ? `concept.${c.id}.kid` : `concept.${c.id}.gloss`)}</p>
            {#if audience === 'adult'}
              <p><b>{t('tune.compare.example')}:</b> {msg(`concept.${c.id}.example`)}</p>
              <p><b>{t('tune.compare.contrast')}:</b> {msg(`concept.${c.id}.contrast`)}</p>
            {/if}
            <button class="chip" onclick={() => pickCompared(c)}>{t('tune.compare.pick')}</button>
          </li>
        {/each}
      </ul>
      <div class="chips"><button class="chip soft" onclick={back}>{t('tune.answer.back')}</button></div>
    {:else if phase === 'result'}
      <div class="chips" role="group" aria-label={t('tune.result.title')}>
        {#each results as c (c.id)}
          <button class="chip pick" data-concept={c.id} aria-pressed={selected.includes(c.id)} onclick={() => toggle(c.id)}>
            {conceptLabel(c.id)}
          </button>
        {/each}
      </div>
      {#if glossOf}
        <p class="meaning" data-testid="tune-gloss"><b>{conceptLabel(glossOf)}</b> - {msg(audience === 'kid' ? `concept.${glossOf}.kid` : `concept.${glossOf}.gloss`)}</p>
      {/if}
      {#if active && selected.includes(active)}
        <label class="strength">
          <span>{t('tune.strength')}: {conceptLabel(active)} {strength[active] ?? INTENSITY_DEFAULT}/5</span>
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={strength[active] ?? INTENSITY_DEFAULT}
            oninput={(e) => setStrength(active!, Number(e.currentTarget.value))}
          />
        </label>
      {/if}
      <div class="chips">
        {#if blend}
          <button class="chip soft" onclick={separate}>{t('tune.blend.separate')}</button>
        {:else if selected.length === 2}
          <button class="chip soft" onclick={() => mergeBlend(selected[0]!, selected[1]!)}>{t('tune.blend')}</button>
        {/if}
        <button class="chip soft" onclick={back}>{t('tune.answer.back')}</button>
        <button class="chip save" disabled={!selected.length} onclick={() => (sheet = true)}>{t('tune.save')}</button>
      </div>
      {#if blendInfo}
        <p class="meaning"><b>{blendInfo.name}</b> - {blendInfo.meaning}</p>
      {/if}
      <p class="body-title">{bodyTitle}</p>
      <div class="chips small" role="group" aria-label={bodyTitle}>
        {#each model.bodyStates.filter((b) => audience === 'adult' || KID_BODY_STATES.includes(b.id)) as b (b.id)}
          <button
            class="chip tiny"
            aria-pressed={bodyPicked.includes(b.id)}
            onclick={() => (bodyPicked = bodyPicked.includes(b.id) ? bodyPicked.filter((x) => x !== b.id) : [...bodyPicked, b.id])}
          >
            {msg(`body.${b.id}.label`)}
          </button>
        {/each}
      </div>
    {:else if phase === 'saved'}
      <div class="card teaser">
        <h3>{t('tune.saved.teaser')}</h3>
        <p>{tease}</p>
      </div>
      <div class="chips">
        <button class="chip save" onclick={() => (whatNow = true)}>{t('whatnow.open')}</button>
        <button class="chip" onclick={again}>{t('tune.saved.again')}</button>
        <a class="chip soft" href={routeHref('')}>{t('tune.saved.home')}</a>
      </div>
    {/if}
  </div>

  {#if sheet}
    <Sheet label={t('tune.sheet.title')} onclose={() => (sheet = false)}>
    <form
      onsubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h3>{t('tune.sheet.title')}</h3>
      <label>
        {t('tune.tag.label')}
        <input type="text" bind:value={tag} maxlength="60" placeholder={t(audience === 'kid' ? 'tune.tag.placeholder.kid' : 'tune.tag.placeholder')} />
      </label>
      <label>
        {t('tune.note.label')}
        <textarea bind:value={note} rows="3" maxlength={NOTE_MAX}></textarea>
        <NoteCount text={note} />
      </label>
      <button
        type="button"
        class="chip soft body-row"
        aria-expanded={bodyOpen}
        onclick={() => (bodyOpen = !bodyOpen)}
        data-testid="sheet-body"
      >
        {t('bodymap.title')}{bodyMarks.length ? ` · ${t('bodymap.count').replace('{n}', String(bodyMarks.length))}` : ''}
      </button>
      {#if bodyOpen}
        <BodyMap marks={bodyMarks} hue={moodOf(feelingsNow())?.hue ?? 0} kid={dock.kids} onchange={(m) => (bodyMarks = m)} />
      {/if}
      <p class="body-title">{t(dock.kids ? 'area.after.kid' : 'area.title')}</p>
      <AreaChips profileId={activeId()} bind:areas bind:other={areaOther} kid={dock.kids} />
      {#if canShare}
        <fieldset>
          <legend>{t('share.title')}</legend>
          <ShareLevelPicker bind:level={shareLevel} bind:talk />
          <NeedChips bind:needs />
        </fieldset>
      {/if}
      {#if saveError}<p class="error" role="alert">{t('tune.error.save')}</p>{/if}
      <div class="chips">
        <button type="button" class="chip soft" onclick={() => (sheet = false)}>{t('tune.sheet.cancel')}</button>
        <button type="submit" class="chip save" disabled={saving}>{t('tune.sheet.save')}</button>
      </div>
    </form>
    </Sheet>
  {/if}
</section>

{#if whatNow && saved}
  <WhatNow concepts={saved.feelings.map((f) => f.conceptId)} entry={saved} onchange={(next) => (saved = next)} onclose={() => (whatNow = false)} />
{/if}

<style>
  .tune {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 0 var(--space) 10rem;
  }
  .head {
    min-height: 5.5rem;
  }
  .q {
    margin: 0 0 0.25rem;
    font-size: var(--fs-2);
    font-weight: 600;
    line-height: 1.25;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .field {
    flex: 1;
    min-height: 9rem;
    /* Two lines of pool labels hang below the lowest pools, clear of the answers. */
    margin-bottom: 2.5rem;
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
    /* A third of a phone screen, so neighbouring pool labels never touch. */
    max-width: min(7rem, 33vw - 1.25rem);
    text-align: center;
    text-wrap: balance;
    hyphens: auto;
    font-size: var(--fs-0);
    line-height: 1.2;
    color: var(--text-dim);
    text-shadow: 0 1px 6px rgb(0 0 0 / 0.6);
  }
  .halo {
    position: absolute;
    width: calc(var(--r) * 2 + 18px);
    aspect-ratio: 1;
    translate: -50% -50%;
    border-radius: 50%;
    box-shadow:
      0 0 0 2px rgb(255 255 255 / 0.4),
      0 0 26px 6px rgb(255 255 255 / 0.25);
  }
  .label.family {
    font-size: 0.875rem;
    opacity: 0.8;
  }
  .label.concept.on,
  .label.blend {
    color: var(--text);
    font-weight: 600;
  }
  .label small {
    display: block;
    font-weight: 400;
    color: var(--text-dim);
  }
  .panel {
    position: relative;
    z-index: 3;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-height: 40dvh;
    overflow-y: auto;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .chips.answers {
    display: grid;
    grid-template-columns: 1fr 1fr;
    text-align: center;
  }
  .chips.answers .chip:last-child {
    grid-column: 1 / -1;
  }
  .chips.small {
    gap: 0.35rem;
  }
  .chip {
    --tint: var(--c-mixed);
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    text-decoration: none;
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
      border-radius var(--dur-base) var(--ease-out),
      background var(--dur-fast) var(--ease-out);
  }
  .chip:hover {
    border-radius: 1.6rem 1.2rem 1.5rem 1.3rem;
  }
  .chip:active {
    transform: scale(1.06, 0.9);
  }
  .chip.yes {
    --tint: var(--c-calm);
  }
  .chip.no {
    --tint: var(--c-threat);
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
  .strength {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .strength input {
    width: 100%;
    accent-color: var(--c-calm);
  }
  .meaning,
  .body-title {
    margin: 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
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
  .teaser {
    flex: none;
  }
  form {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .body-row {
    align-self: flex-start;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  legend {
    padding: 0;
    margin-bottom: 0.4rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  @media (min-width: 900px) {
    .tune {
      max-width: 44rem;
      margin: 0 auto;
      width: 100%;
    }
  }
</style>
