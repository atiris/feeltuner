import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { Assembler, PART_CHARS, deflate, inflate, qrMatrix, toFrames } from './qr';

/** A matrix as RGBA pixels, `scale` pixels per module, for the JS decoder. */
function pixels(matrix: boolean[][], scale = 4): { data: Uint8ClampedArray; size: number } {
  const size = matrix.length * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (matrix[Math.floor(y / scale)]![Math.floor(x / scale)]) data.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3);
  return { data, size };
}

describe('qr codec', () => {
  it('compresses and restores bytes, and refuses broken data', async () => {
    const plain = new TextEncoder().encode(JSON.stringify({ a: 'calm '.repeat(200) }));
    const packed = await deflate(plain);
    expect(packed.length).toBeLessThan(plain.length / 4);
    expect(await inflate(packed)).toEqual(plain);
    await expect(inflate(new Uint8Array([1, 2, 3, 255, 255]))).rejects.toThrow();
  });

  it('splits into numbered parts that assemble in any order', () => {
    const bytes = crypto.getRandomValues(new Uint8Array(1200));
    const frames = toFrames('S', bytes);
    expect(frames.length).toBe(Math.ceil(Math.ceil((1200 * 4) / 3) / PART_CHARS));
    const asm = new Assembler();
    expect(asm.add('hello')).toBeNull();
    const [first, ...rest] = frames.reverse();
    expect(asm.add(first!)).toEqual({ have: 1, total: frames.length });
    // A part of another message starts over.
    asm.add(toFrames('S', bytes)[0]!);
    for (const f of [first!, ...rest].slice(0, -1)) asm.add(f);
    expect(asm.add(rest.at(-1)!)).toEqual({ kind: 'S', bytes });
  });

  it('a frame survives the QR code', () => {
    const [frame] = toFrames('P', crypto.getRandomValues(new Uint8Array(440)));
    const { data, size } = pixels(qrMatrix(frame!));
    expect(jsQR(data, size, size)?.data).toBe(frame);
  });
});
