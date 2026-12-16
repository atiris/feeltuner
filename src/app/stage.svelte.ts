import { getDb, getSetting, setSetting } from '../data/db';
import { DROP_DEFAULTS, type DropParams, type DropPlacement } from '../gfx/drop-params';
import { conceptColor, model } from '../domain/model';
import { oklchToOklab, type Lab } from '../gfx/color';
import { Field, WATER } from '../gfx/field';
import { Glass } from '../gfx/glass';
import { createGlStage, type Stage } from '../gfx/stage';
import { createStaticStage } from '../gfx/static-stage';
import type { StageLooks } from '../gfx/looks';
import { variants } from './variants.svelte';
import {
  PROBE_FRAMES,
  REDUCED_MOTION,
  preTier,
  readTierEnv,
  tierFromProbe,
  type Tier,
  type TierSetting,
} from '../gfx/tiers';

/** Reactive render state: the UI edits params and placement, CanvasLayer pushes them on. */
export const gfx = $state<{
  setting: TierSetting;
  /** Null until the tier is resolved on start. */
  tier: Tier | null;
  params: DropParams;
  place: DropPlacement;
}>({
  setting: 'auto',
  tier: null,
  params: { ...DROP_DEFAULTS },
  place: { visible: false, x: 0, y: 0 },
});

/** The liquid field outlives any stage, so a change of tier keeps the pools. */
export const field = new Field();

/** The water on the glass, kept across tiers like the field. */
export const glass = new Glass();

let stage: Stage | null = null;
let probePending = false;

export const currentStage = (): Stage | null => stage;

/** The look variants the stage draws (reactive: read inside an effect it tracks them). */
export const stageLooks = (): StageLooks => ({
  backdrop: variants.backdrop,
  misty: variants.misty,
});

/** A feeling's pool color in OKLab (clear water for an unknown id). */
export function conceptLab(conceptId: string): Lab {
  const c = model.concepts.find((k) => k.id === conceptId);
  if (!c) return WATER;
  const o = conceptColor(model, c);
  return oklchToOklab(o.l, o.c, o.h);
}

/** A saved feeling pours from the control that saved it (its rect) into the drop. */
export function pourIntoDrop(from: DOMRect | null | undefined, conceptId: string): void {
  if (!from) return;
  currentStage()?.pour(from.left + from.width / 2, from.top + from.height / 2, conceptLab(conceptId));
}

function applyTier(tier: Tier): void {
  stage?.retier(tier);
  gfx.tier = tier;
}

function resolveTier(): void {
  probePending = false;
  if (gfx.setting !== 'auto') return applyTier(gfx.setting);
  const pre = preTier(readTierEnv());
  probePending = pre === 'probe';
  applyTier(pre === 'probe' ? 'high' : pre);
  if (probePending && stage) runProbe(stage);
}

function runProbe(s: Stage): void {
  probePending = false;
  void s.probe(PROBE_FRAMES).then((ms) => {
    if (stage === s && gfx.setting === 'auto' && ms.length) applyTier(tierFromProbe(ms));
  });
}

/** Reads the stored override and resolves the tier. */
export async function initTier(): Promise<void> {
  try {
    gfx.setting = (await getSetting<TierSetting>(await getDb(), 'tier')) ?? 'auto';
  } catch {
    gfx.setting = 'auto';
  }
  matchMedia(REDUCED_MOTION).addEventListener('change', () => {
    if (gfx.setting === 'auto') resolveTier();
  });
  resolveTier();
}

/** Live override, not stored: the lab uses it to compare tiers. */
export function setTierSetting(setting: TierSetting): void {
  gfx.setting = setting;
  resolveTier();
}

/** The setting chosen in settings: applied now and kept for the next start. */
export async function chooseTier(setting: TierSetting): Promise<void> {
  setTierSetting(setting);
  try {
    await setSetting(await getDb(), 'tier', setting);
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}

/** Builds the stage for the current tier on a fresh canvas; WebGL failure falls to static. */
export function mountStage(canvas: HTMLCanvasElement, tier: Tier): () => void {
  const params = $state.snapshot(gfx.params);
  const place = $state.snapshot(gfx.place);
  const looks = stageLooks();
  let s: Stage | null =
    tier === 'static'
      ? createStaticStage(canvas, params, place, looks, field, glass)
      : createGlStage(canvas, tier, params, place, looks, field, glass);
  if (!s) {
    gfx.tier = 'static';
    return () => {};
  }
  stage = s;
  if (probePending) runProbe(s);
  return () => {
    if (stage === s) stage = null;
    s?.destroy();
    s = null;
  };
}
