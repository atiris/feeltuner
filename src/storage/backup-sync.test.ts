import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackupScheduler, DEBOUNCE_MS, HOUR_MS, type UploadOutcome } from './backup-sync';

const MIN = 60_000;

describe('BackupScheduler', () => {
  let calls: boolean[];
  let answer: UploadOutcome;
  let scheduler: BackupScheduler;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(10 * HOUR_MS);
    calls = [];
    answer = 'done';
    scheduler = new BackupScheduler(async (force) => {
      calls.push(force);
      return answer;
    });
  });
  afterEach(() => {
    scheduler.stop();
    vi.useRealTimers();
  });

  it('uploads after two quiet minutes; each change restarts the wait', async () => {
    scheduler.changed();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - MIN);
    scheduler.changed();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 1);
    expect(calls).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toEqual([false]);
  });

  it('uploads at most once an hour', async () => {
    scheduler.changed();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(1);
    const first = Date.now();

    scheduler.changed();
    await vi.advanceTimersByTimeAsync(10 * MIN);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(first + HOUR_MS - Date.now() - 1);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
  });

  it('leaving the app uploads a waiting change at once, only when the hour has passed', async () => {
    scheduler.last = Date.now() - 30 * MIN;
    scheduler.changed();
    scheduler.leaving();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toEqual([]);

    scheduler.last = Date.now() - HOUR_MS;
    scheduler.leaving();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toEqual([false]);
    // Nothing left waiting: a second leave sends nothing.
    scheduler.leaving();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(1);
  });

  it('"Back up now" goes at once, past the cap, as a forced upload', async () => {
    scheduler.last = Date.now();
    expect(await scheduler.now()).toBe('done');
    expect(calls).toEqual([true]);
  });

  it('an upload that has to wait keeps the change until back online, without polling', async () => {
    answer = 'wait';
    scheduler.changed();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(5 * HOUR_MS);
    expect(calls).toHaveLength(1);

    answer = 'done';
    scheduler.retry();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(2);
    expect(scheduler.last).toBe(Date.now());
  });

  it('an unchanged backup does not count as an upload for the cap', async () => {
    answer = 'same';
    scheduler.changed();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(scheduler.last).toBeUndefined();
    answer = 'done';
    scheduler.changed();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(calls).toHaveLength(2);
  });
});
