import { describe, expect, it } from 'vitest';
import { Field } from '../gfx/field';
import { ARRIVAL_DROPS, Arrival } from './misty-arrival';
import { homeZone } from './dock-math';

describe('Misty arrival', () => {
  it('gathers the spread droplets into one pool of his size at the center within 2.5 s', () => {
    const field = new Field();
    const arrival = new Arrival(field, { x: 195, y: 422 });
    arrival.start(390, 844, 50);
    expect(field.balls).toHaveLength(ARRIVAL_DROPS);
    let t = 0;
    for (; t < 2.5 && !arrival.gathered; t += 1 / 60) {
      arrival.tick(1 / 60);
      field.step(1 / 60);
    }
    expect(arrival.gathered).toBe(true);
    expect(t).toBeGreaterThan(1.3);
    expect(field.balls).toHaveLength(1);
    expect(field.balls[0]!.r).toBeCloseTo(50, 5);
    arrival.stop();
    expect(field.balls).toHaveLength(0);
  });
});

describe('home zone', () => {
  it('takes the outer quarter of the lower third, else nothing', () => {
    expect(homeZone(60, 790, 390, 844, 32)).toBe('left');
    expect(homeZone(340, 790, 390, 844, 32)).toBe('right');
    expect(homeZone(195, 790, 390, 844, 32)).toBeNull();
    expect(homeZone(60, 300, 390, 844, 32)).toBeNull();
    // Generous by the radius: the drop's edge reaching in is enough.
    expect(homeZone(120, 545, 390, 844, 32)).toBe('left');
  });
});
