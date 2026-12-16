import { describe, expect, it } from 'vitest';
import { minutesOf, msUntil, reminderDue } from './reminder';

const at = (h: number, m = 0, day = 10): number => new Date(2026, 2, day, h, m).getTime();

describe('reminder', () => {
  it('reads only real clock times', () => {
    expect(minutesOf('20:30')).toBe(1230);
    expect(minutesOf('24:00')).toBeNull();
    expect(minutesOf('8:00')).toBeNull();
  });

  it('is due from its time on, once a day, never after a log', () => {
    expect(reminderDue('20:00', at(19, 59), undefined, false)).toBe(false);
    expect(reminderDue('20:00', at(20), undefined, false)).toBe(true);
    expect(reminderDue('20:00', at(23), '2026-03-10', false)).toBe(false);
    expect(reminderDue('20:00', at(23), '2026-03-09', false)).toBe(true);
    expect(reminderDue('20:00', at(21), undefined, true)).toBe(false);
  });

  it('waits for the next time the clock shows it', () => {
    expect(msUntil('20:00', at(19, 30))).toBe(30 * 60_000);
    expect(msUntil('20:00', at(20))).toBe(at(20, 0, 11) - at(20));
    expect(msUntil('07:15', at(22))).toBe(at(7, 15, 11) - at(22));
  });
});
