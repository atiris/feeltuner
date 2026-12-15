export type Tier = 'high' | 'low' | 'static';
export type TierSetting = Tier | 'auto';
export const TIER_SETTINGS: readonly TierSetting[] = ['auto', 'high', 'low', 'static'];

/** What the device tells before any frame; WebGL2 support shows when the stage starts. */
export interface TierEnv {
  reducedMotion: boolean;
  deviceMemory?: number;
  cores?: number;
}

/** Frames the probe times before it decides between `high` and `low`. */
export const PROBE_FRAMES = 30;
/** Median frame time above this (below ~40 fps) means the device cannot hold `high`. */
const SLOW_FRAME_MS = 25;

/** The decision before any frame is drawn; `probe` means start `high` and time it. */
export function preTier(env: TierEnv): Tier | 'probe' {
  if (env.reducedMotion) return 'static';
  if ((env.deviceMemory ?? 8) <= 2 || (env.cores ?? 8) <= 2) return 'low';
  return 'probe';
}

export function tierFromProbe(frameMs: readonly number[]): Tier {
  if (frameMs.length === 0) return 'high';
  const sorted = [...frameMs].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  return median > SLOW_FRAME_MS ? 'low' : 'high';
}

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function readTierEnv(): TierEnv {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    reducedMotion: matchMedia(REDUCED_MOTION).matches,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
  };
}
