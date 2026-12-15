import { getDb, getSetting, setSetting } from '../data/db';
import type { FamilyId } from '../domain/model';

/**
 * Optional tones (.specify/product.md): one soft synthesized tone per feeling family,
 * off until the person turns it on. Nothing is loaded; every sound is Web Audio.
 */

export interface Note {
  /** Hz */
  freq: number;
  /** Seconds after the start of the tone. */
  at: number;
  /** Seconds */
  length: number;
  /** 0..1 before the master volume. */
  gain: number;
  /** Optional glide to this pitch (Hz) over the note. */
  glideTo?: number;
}

export interface Tone {
  wave: OscillatorType;
  /** Lowpass cutoff in Hz: brighter for stronger feelings. */
  cutoff: number;
  notes: Note[];
}

const semis = (n: number): number => 2 ** (n / 12);

/** The tone shapes; families the plan does not name borrow the closest one. */
type Shape = 'calm' | 'approach' | 'loss' | 'tension' | 'mixed';
const SHAPE: Record<FamilyId, Shape> = {
  calm: 'calm',
  connection: 'calm',
  approach: 'approach',
  loss: 'loss',
  rejection: 'loss',
  threat: 'tension',
  obstacle: 'tension',
  mixed: 'mixed',
  social: 'mixed',
};

/** Root pitch from intensity 1..5: higher for stronger feelings, always in a warm range. */
const rootOf = (intensity: number): number => 196 * semis((Math.min(5, Math.max(1, intensity)) - 1) * 1.5);

/** A calm major fifth, a rising bright arpeggio, a falling minor third, a tension that resolves, or a suspension. */
export function tonePlan(family: FamilyId, intensity: number): Tone {
  const r = rootOf(intensity);
  const cutoff = 700 + 450 * Math.min(5, Math.max(1, intensity));
  const gain = 0.16 + 0.03 * intensity;
  switch (SHAPE[family]) {
    case 'calm':
      return {
        wave: 'sine',
        cutoff,
        notes: [
          { freq: r, at: 0, length: 1.4, gain },
          { freq: r * 1.5, at: 0.05, length: 1.4, gain: gain * 0.8 },
        ],
      };
    case 'approach':
      return {
        wave: 'triangle',
        cutoff: cutoff * 1.6,
        notes: [
          { freq: r, at: 0, length: 0.5, gain },
          { freq: r * semis(4), at: 0.12, length: 0.5, gain },
          { freq: r * 1.5, at: 0.24, length: 0.5, gain },
          { freq: r * 2, at: 0.36, length: 0.8, gain },
        ],
      };
    case 'loss':
      return {
        wave: 'sine',
        cutoff: cutoff * 0.7,
        notes: [
          { freq: r * semis(3), at: 0, length: 0.9, gain },
          { freq: r, at: 0.45, length: 1.2, gain, glideTo: r * 0.98 },
        ],
      };
    case 'tension':
      return {
        wave: 'triangle',
        cutoff: cutoff * 0.8,
        notes: [
          { freq: r, at: 0, length: 1.6, gain: gain * 0.8 },
          { freq: r * semis(1), at: 0, length: 0.8, gain: gain * 0.6, glideTo: r * semis(3) },
          { freq: r * semis(3), at: 0.8, length: 0.9, gain: gain * 0.6 },
        ],
      };
    case 'mixed':
      return {
        wave: 'sine',
        cutoff,
        notes: [
          { freq: r, at: 0, length: 1.5, gain },
          { freq: r * semis(5), at: 0.05, length: 1.5, gain: gain * 0.8 },
          { freq: r * 1.5, at: 0.1, length: 1.5, gain: gain * 0.7 },
        ],
      };
  }
}

/** A short resolving cadence for a saved feeling: a suspended chord settling into a major one. */
export function cadencePlan(): Tone {
  const r = rootOf(2);
  return {
    wave: 'sine',
    cutoff: 2200,
    notes: [
      { freq: r, at: 0, length: 1.3, gain: 0.18 },
      { freq: r * semis(5), at: 0, length: 0.45, gain: 0.12 },
      { freq: r * semis(4), at: 0.45, length: 0.85, gain: 0.12 },
      { freq: r * 1.5, at: 0, length: 1.3, gain: 0.12 },
    ],
  };
}

export interface SoundConfig {
  enabled: boolean;
  /** 0..1 */
  volume: number;
}

const DEFAULTS: SoundConfig = { enabled: false, volume: 0.5 };
const SETTING = 'sound';

let config: SoundConfig = { ...DEFAULTS };
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export const soundConfig = (): SoundConfig => ({ ...config });

function apply(): void {
  if (master) master.gain.value = config.volume;
}

/** Reads the stored setting; call once on start. */
export async function loadSound(): Promise<SoundConfig> {
  try {
    const stored = await getSetting<Partial<SoundConfig>>(await getDb(), SETTING);
    config = { ...DEFAULTS, ...stored };
  } catch {
    config = { ...DEFAULTS };
  }
  return soundConfig();
}

export async function setSound(next: Partial<SoundConfig>): Promise<void> {
  config = { ...config, ...next };
  apply();
  if (!config.enabled) void ctx?.suspend();
  await setSetting(await getDb(), SETTING, config);
}

function engine(): { ctx: AudioContext; master: GainNode } | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    apply();
    // A hidden tab is silent: the context rests until the tab is back.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ctx?.suspend();
    });
  }
  return { ctx, master: master! };
}

function play(tone: Tone): void {
  if (!config.enabled || document.hidden) return;
  const e = engine();
  if (!e) return;
  void e.ctx.resume();
  const t0 = e.ctx.currentTime + 0.02;
  const filter = e.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = tone.cutoff;
  filter.connect(e.master);
  for (const n of tone.notes) {
    const osc = e.ctx.createOscillator();
    const amp = e.ctx.createGain();
    osc.type = tone.wave;
    osc.frequency.setValueAtTime(n.freq, t0 + n.at);
    if (n.glideTo) osc.frequency.linearRampToValueAtTime(n.glideTo, t0 + n.at + n.length);
    // Soft attack and a long release so a tone never clicks.
    amp.gain.setValueAtTime(0.0001, t0 + n.at);
    amp.gain.linearRampToValueAtTime(n.gain, t0 + n.at + 0.04);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.length);
    osc.connect(amp).connect(filter);
    osc.start(t0 + n.at);
    osc.stop(t0 + n.at + n.length + 0.05);
  }
  const end = Math.max(...tone.notes.map((n) => n.at + n.length)) + 0.2;
  setTimeout(() => filter.disconnect(), end * 1000);
}

export const playTone = (family: FamilyId, intensity: number): void => play(tonePlan(family, intensity));
export const playCadence = (): void => play(cadencePlan());
