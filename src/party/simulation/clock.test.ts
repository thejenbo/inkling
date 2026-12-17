import { afterEach, describe, expect, it, vi } from 'vitest';

import { SkippingClock } from './clock';

describe('SkippingClock', () => {
  afterEach(() => vi.useRealTimers());

  it('skips ahead, running due timers in time order, including ones they set', () => {
    vi.useFakeTimers({ now: 1_000 });
    const clock = new SkippingClock();
    const ran: string[] = [];
    clock.setTimeout(() => ran.push(`b@${clock.now()}`), 200);
    clock.setTimeout(() => {
      ran.push(`a@${clock.now()}`);
      clock.setTimeout(() => ran.push(`c@${clock.now()}`), 50);
    }, 100);
    clock.setTimeout(() => ran.push('late'), 10_000);
    clock.skip(300);
    expect(ran).toEqual(['a@1100', 'c@1150', 'b@1200']);
    expect(clock.now()).toBe(1_300);
  });

  it('keeps running in real time after a skip', () => {
    vi.useFakeTimers({ now: 0 });
    const clock = new SkippingClock();
    clock.skip(60_000);
    const ran: number[] = [];
    clock.setTimeout(() => ran.push(clock.now()), 500);
    vi.advanceTimersByTime(499);
    expect(ran).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(ran).toEqual([60_500]);
  });

  it('forgets cleared timers', () => {
    vi.useFakeTimers({ now: 0 });
    const clock = new SkippingClock();
    const ran: string[] = [];
    const h = clock.setTimeout(() => ran.push('x'), 100);
    clock.clearTimeout(h);
    clock.skip(1_000);
    vi.advanceTimersByTime(1_000);
    expect(ran).toEqual([]);
  });
});
