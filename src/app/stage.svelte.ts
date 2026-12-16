import { getDb, getSetting, setSetting } from '../data/db';
import { DROP_DEFAULTS, type DropParams, type DropPlacement } from '../gfx/drop-params';
import { conceptColor, model } from '../domain/model';
import { oklchToOklab, type Lab } from '../gfx/color';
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

/** Reactive render state: the UI edits params and placement, CanvasLayer pushes them on. */
export const gfx = $state<{
  setting: TierSetting;
  /** Null until the tier is resolved on start. */
  tier: Tier | null;
  params: DropParams;
  place: DropPlacement;
  /** Misty's size against `params.radius`: below 1 while the composer is open. Never stored. */
  shrink: number;
}>({
  setting: 'auto',
  tier: null,
  params: { ...DROP_DEFAULTS },
  place: { visible: false, x: 0, y: 0 },
  shrink: 1,
});

/** The params the stage draws with: the radius as Misty's shrink leaves it. */
export const drawnParams = (): DropParams => ({ ...$state.snapshot(gfx.params), radius: gfx.params.radius * gfx.shrink });

/** The liquid field outlives any stage, so a change of tier keeps the pools. */
export const field = new Field();

/** The tilt vector the stage was last given, for a stage built after it. */
export const tiltVec = { x: 0, y: 0 };

let stage: Stage | null = null;
let probePending = false;

export const currentStage = (): Stage | null => stage;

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
  const params = drawnParams();
  const place = $state.snapshot(gfx.place);
  let s: Stage | null =
    tier === 'static'
      ? createStaticStage(canvas, params, place, field)
      : createGlStage(canvas, tier, params, place, field);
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
