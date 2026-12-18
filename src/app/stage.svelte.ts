import { getDb, getSetting, setSetting } from '../data/db';
import { DROP_DEFAULTS, type DropParams, type DropPlacement } from '../gfx/drop-params';
import { conceptColor, model } from '../domain/model';
import { paletteFor } from '../gfx/backdrop';
import { oklchToOklab, retone, themeTone, type Lab, type Tone } from '../gfx/color';
import { Field, WATER } from '../gfx/field';
import { createGlStage, type Stage } from '../gfx/stage';
import { createStaticStage } from '../gfx/static-stage';
import {
  PROBE_FRAMES,
  REDUCED_MOTION,
  preTier,
  readTierEnv,
  tierFromProbe,
  type Tier,
  type TierSetting,
} from '../gfx/tiers';
import { look, themeChanged } from './theme-state.svelte';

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
export const foreground: { canvas?: HTMLCanvasElement } = {};

/** The tilt vector the stage was last given, for a stage built after it. */
export const tiltVec = { x: 0, y: 0 };

let stage: Stage | null = null;
let probePending = false;

export const currentStage = (): Stage | null => stage;

/** A feeling's pool color in OKLab, in the theme's family tone (clear water for an unknown id). */
export function conceptLab(conceptId: string): Lab {
  const c = model.concepts.find((k) => k.id === conceptId);
  if (!c) return WATER;
  const o = conceptColor(model, c);
  const base = model.families.find((f) => f.id === c.family)!.color;
  return retone(oklchToOklab(o.l, o.c, o.h), base, themeTone());
}

/** The family tone the pools on the field were coloured in. */
let fieldTone: Tone | null = null;

// A theme change repaints the liquid and moves every pool to the new family tone.
themeChanged((l) => {
  const tone = themeTone();
  if (fieldTone) for (const b of field.balls) b.lab = retone(b.lab, fieldTone, tone);
  fieldTone = tone;
  stage?.setPalette(paletteFor(l));
  stage?.touchField();
});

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
    // Only the calm-motion choice is kept; older stored tiers are ignored.
    gfx.setting = (await getSetting<TierSetting>(await getDb(), 'tier')) === 'static' ? 'static' : 'auto';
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
  const palette = paletteFor(look);
  fieldTone ??= themeTone();
  let s: Stage | null =
    tier === 'static'
      ? createStaticStage(canvas, params, place, palette, field, () => foreground.canvas)
      : createGlStage(canvas, tier, params, place, palette, field, () => foreground.canvas);
  if (!s) {
    gfx.tier = 'static';
    return () => {};
  }
  stage = s;
  s.setTilt(tiltVec.x, tiltVec.y);
  if (probePending) runProbe(s);
  return () => {
    if (stage === s) stage = null;
    s?.destroy();
    s = null;
  };
}
