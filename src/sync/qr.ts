import { encode } from 'uqr';
import { b64url, unb64url } from './crypto';

/**
 * Text frames that carry bytes through QR codes and files: `FT1.<kind>.<tag>.<i>.<n>.<chunk>`,
 * the bytes split into numbered base64url parts small enough to scan. The tag keeps
 * parts of different messages apart.
 */

/** `P` a pairing card, `S` a sealed snapshot. */
export type FrameKind = 'P' | 'S';
const KINDS: readonly string[] = ['P', 'S'];
const PREFIX = 'FT1';
/** Base64url characters per part; a part then fits a QR code that a phone reads quickly. */
export const PART_CHARS = 600;
const MAX_PARTS = 40;
/** The most bytes a message may inflate to; anything larger is refused. */
export const MAX_INFLATED = 256 * 1024;

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream, cap: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > cap) {
      await reader.cancel();
      throw new Error('too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

export const deflate = (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  pipe(bytes, new CompressionStream('deflate-raw'), Infinity);

/** Throws on broken data or past `MAX_INFLATED` bytes. */
export const inflate = (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  pipe(bytes, new DecompressionStream('deflate-raw'), MAX_INFLATED);

export function toFrames(kind: FrameKind, bytes: Uint8Array): string[] {
  const text = b64url(bytes);
  const n = Math.max(1, Math.ceil(text.length / PART_CHARS));
  if (n > MAX_PARTS) throw new Error('too large');
  const tag = b64url(crypto.getRandomValues(new Uint8Array(3)));
  return Array.from({ length: n }, (_, i) => `${PREFIX}.${kind}.${tag}.${i + 1}.${n}.${text.slice(i * PART_CHARS, (i + 1) * PART_CHARS)}`);
}

export type Assembled = { kind: FrameKind; bytes: Uint8Array<ArrayBuffer> };

/** Collects scanned parts in any order; `add` answers progress, the whole message, or null for a foreign text. */
export class Assembler {
  private tag = '';
  private kind: FrameKind = 'P';
  private parts: string[] = [];

  add(text: string): Assembled | { have: number; total: number } | null {
    const m = /^FT1\.([A-Z])\.([A-Za-z0-9_-]{4})\.(\d{1,2})\.(\d{1,2})\.([A-Za-z0-9_-]*)$/.exec(text.trim());
    if (!m || !KINDS.includes(m[1]!)) return null;
    const [i, n] = [Number(m[3]), Number(m[4])];
    if (n < 1 || n > MAX_PARTS || i < 1 || i > n) return null;
    if (m[2] !== this.tag || m[1] !== this.kind || this.parts.length !== n) {
      this.tag = m[2]!;
      this.kind = m[1] as FrameKind;
      this.parts = Array<string>(n).fill('');
    }
    this.parts[i - 1] = m[5]!;
    const have = this.parts.filter(Boolean).length;
    if (have < n) return { have, total: n };
    try {
      return { kind: this.kind, bytes: unb64url(this.parts.join('')) };
    } catch {
      return null;
    }
  }
}

/** The QR modules of a text, row by row; `true` is dark. */
export const qrMatrix = (text: string): boolean[][] => encode(text, { ecc: 'L', border: 4 }).data;

/** SVG path data of the dark modules, one unit per module. */
export function qrPath(matrix: readonly (readonly boolean[])[]): string {
  let d = '';
  matrix.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) d += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return d;
}

interface Detector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare const BarcodeDetector: { new (opts: { formats: string[] }): Detector } | undefined;

let detector: Detector | null | undefined;

/** Reads a QR code from one camera frame: the platform's detector, else a JS decoder loaded on first need. */
export async function readQr(canvas: HTMLCanvasElement): Promise<string | null> {
  if (detector === undefined) {
    try {
      detector = typeof BarcodeDetector === 'function' ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
    } catch {
      detector = null;
    }
  }
  if (detector) {
    const [hit] = await detector.detect(canvas);
    return hit?.rawValue ?? null;
  }
  const { default: jsQR } = await import('jsqr');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
}
