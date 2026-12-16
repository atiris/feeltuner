/**
 * Dictation in the diary, only with on-device speech recognition (`.specify/wellbeing.md`,
 * Personal diary): the Web Speech API's `processLocally` with the static `available()` and
 * `install()` (Web Speech API draft of 27 October 2026). Recognition that might run on a
 * server is never used, so no audio leaves the device; without the on-device mode there is
 * no dictation and the keyboard's own dictation is the way.
 */

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

interface RecognitionOptions {
  langs: string[];
  processLocally: boolean;
}

interface RecognitionResult {
  isFinal: boolean;
  0?: { transcript: string };
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface RecognitionClass {
  new (): Recognition;
  available(options: RecognitionOptions): Promise<Availability>;
  install(options: RecognitionOptions): Promise<boolean>;
}

/** What the diary can offer: dictation now, dictation after the language pack is installed, or none. */
export type DictationSupport = 'available' | 'installable' | null;

/** The recognition class when it can be held to the device: the static checks and `processLocally`. */
function localClass(): RecognitionClass | null {
  const w = globalThis as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  const found = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (typeof found !== 'function') return null;
  const c = found as { available?: unknown; install?: unknown; prototype: object };
  if (typeof c.available !== 'function' || typeof c.install !== 'function') return null;
  return 'processLocally' in c.prototype ? (found as RecognitionClass) : null;
}

/** The recognition language of an interface language. */
const TAGS: Record<string, string> = { en: 'en-US', sk: 'sk-SK' };
export const speechTag = (lang: string): string => TAGS[lang] ?? lang;

const options = (lang: string): RecognitionOptions => ({ langs: [speechTag(lang)], processLocally: true });

/** Whether on-device recognition for the language works now or after a browser-owned download. */
export async function dictationSupport(lang: string): Promise<DictationSupport> {
  const c = localClass();
  if (!c) return null;
  try {
    const status = await c.available(options(lang));
    return status === 'available' ? 'available' : status === 'downloadable' || status === 'downloading' ? 'installable' : null;
  } catch {
    return null;
  }
}

/** Live state of the one dictation: whether it listens, and the words not yet final (shown greyed). */
export const dictation = $state({ listening: false, interim: '' });

let current: Recognition | null = null;
/** Bumped by every start and stop: a start whose checks outlived a newer start or a stop gives up. */
let generation = 0;

/**
 * Starts dictating in the language; each final phrase goes to `insert`. Called from the tap,
 * so a language pack still to download is asked for in that gesture (the browser asks the
 * person). Returns false when on-device recognition is not there after all.
 */
export async function startDictation(lang: string, insert: (text: string) => void): Promise<boolean> {
  stopDictation();
  const mine = generation;
  const c = localClass();
  if (!c) return false;
  try {
    if ((await c.available(options(lang))) !== 'available' && !(await c.install(options(lang)))) return false;
  } catch {
    return false;
  }
  // Closed, locked or tapped again while the pack was checked or downloaded: no orphan microphone.
  if (mine !== generation) return false;
  const rec = new c();
  rec.processLocally = true;
  // A browser that ignores the switch could recognize on a server: then nothing starts.
  if (rec.processLocally !== true) return false;
  rec.lang = speechTag(lang);
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]!;
      const text = r[0]?.transcript ?? '';
      if (r.isFinal) insert(text.trim());
      else interim += text;
    }
    if (current === rec) dictation.interim = interim.trim();
  };
  rec.onerror = () => rec.abort();
  const ended = (): void => {
    if (current !== rec) return;
    current = null;
    dictation.listening = false;
    dictation.interim = '';
  };
  rec.onend = ended;
  current = rec;
  dictation.listening = true;
  dictation.interim = '';
  try {
    rec.start();
  } catch {
    ended();
    return false;
  }
  return true;
}

/** Stops listening; the words already final stay, the interim ones are dropped. */
export function stopDictation(): void {
  const rec = current;
  current = null;
  generation++;
  dictation.listening = false;
  dictation.interim = '';
  rec?.abort();
}
