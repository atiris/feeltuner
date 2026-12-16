import { getDb, getSetting, setSetting } from '../data/db';
import { REDUCED_MOTION } from '../gfx/tiers';
import { newTilt, stepOrientation, stepPointer, TILT_EPS } from '../gfx/tilt-math';
import { currentStage, tiltVec } from './stage.svelte';

/**
 * The phone's tilt (or, on a desktop, the pointer) as a damped vector for the sheen and
 * the parallax. Off with reduced motion, calm motion and while the tab is hidden.
 */
export const tilt = $state({
  /** The user's switch in Look settings. */
  on: false,
  /** The browser asks permission first (iOS), so the switch starts off. */
  needsAsk: false,
  /** The shown vector, right and down positive; `HomeCity` shifts by it. */
  x: 0,
  y: 0,
});

/** Seconds of quiet after the last reading before the loop may stop on a settled vector. */
const SETTLE_MS = 8000;

const motion = newTilt();
let calm = false;
let sensor = false;
let pose: { beta: number; gamma: number } | null = null;
let pointer: { x: number; y: number } | null = null;
let raf = 0;
let last = 0;
let lastEvent = 0;
let listening = false;

const reduced = (): boolean => matchMedia(REDUCED_MOTION).matches;
const wanted = (): boolean => tilt.on && !calm && !reduced() && !document.hidden;

function publish(): void {
  if (Math.abs(motion.x - tilt.x) < TILT_EPS && Math.abs(motion.y - tilt.y) < TILT_EPS) return;
  tilt.x = tiltVec.x = motion.x;
  tilt.y = tiltVec.y = motion.y;
  currentStage()?.setTilt(motion.x, motion.y);
}

function tick(now: number): void {
  raf = 0;
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (sensor && pose) stepOrientation(motion, pose.beta, pose.gamma, dt);
  else if (pointer) stepPointer(motion, pointer.x, pointer.y, innerWidth, innerHeight, dt);
  else stepPointer(motion, innerWidth / 2, innerHeight / 2, innerWidth, innerHeight, dt);
  publish();
  const busy = now - lastEvent < SETTLE_MS || Math.abs(motion.x) > TILT_EPS || Math.abs(motion.y) > TILT_EPS;
  if (busy) raf = requestAnimationFrame(tick);
}

function wake(): void {
  lastEvent = performance.now();
  if (raf) return;
  last = lastEvent;
  raf = requestAnimationFrame(tick);
}

function onOrientation(e: DeviceOrientationEvent): void {
  if (e.beta === null || e.gamma === null) return;
  sensor = true;
  pose = { beta: e.beta, gamma: e.gamma };
  wake();
}

function onPointer(e: PointerEvent): void {
  if (e.pointerType !== 'mouse') return;
  pointer = { x: e.clientX, y: e.clientY };
  if (!sensor) wake();
}

/** Listens while wanted; otherwise rests the vector at neutral. */
function apply(): void {
  const want = wanted();
  if (want === listening) return;
  listening = want;
  if (want) {
    addEventListener('deviceorientation', onOrientation);
    addEventListener('pointermove', onPointer);
    wake();
  } else {
    removeEventListener('deviceorientation', onOrientation);
    removeEventListener('pointermove', onPointer);
    cancelAnimationFrame(raf);
    raf = 0;
    Object.assign(motion, newTilt());
    pose = null;
    pointer = null;
    sensor = false;
    publish();
  }
}

/** Reads the stored switch (on by default, except where the browser must ask) and starts. */
export async function initTilt(): Promise<void> {
  // Chromium also defines `requestPermission` but grants at once; only iOS and iPadOS ask.
  const ios =
    typeof DeviceOrientationEvent !== 'undefined' &&
    'requestPermission' in DeviceOrientationEvent &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  tilt.needsAsk = ios;
  try {
    tilt.on = (await getSetting<boolean>(await getDb(), 'tilt')) ?? !ios;
  } catch {
    tilt.on = !ios;
  }
  matchMedia(REDUCED_MOTION).addEventListener('change', apply);
  document.addEventListener('visibilitychange', apply);
  apply();
}

/** `calm` is the calm-motion setting: the tilt rests while it is on. */
export function setCalm(value: boolean): void {
  calm = value;
  apply();
}

/** The switch in settings: a browser that asks gets asked first, on this tap. */
export async function chooseTilt(on: boolean): Promise<void> {
  if (on && tilt.needsAsk) {
    const ask = (DeviceOrientationEvent as unknown as { requestPermission(): Promise<string> }).requestPermission;
    try {
      if ((await ask.call(DeviceOrientationEvent)) !== 'granted') return;
    } catch {
      return;
    }
  }
  tilt.on = on;
  apply();
  try {
    await setSetting(await getDb(), 'tilt', on);
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}
