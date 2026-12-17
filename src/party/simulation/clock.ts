/** What the simulation needs from time. Swapped for a fake clock in tests so hours of play run instantly. */
export interface Clock {
  now(): number;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export const realClock: Clock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/** A clock that only moves when told to. `advance` runs due timers in time order. */
export class ManualClock implements Clock {
  private time: number;
  private nextId = 1;
  private timers = new Map<number, { at: number; fn: () => void }>();

  constructor(start = 0) {
    this.time = start;
  }

  now() {
    return this.time;
  }

  setTimeout(fn: () => void, ms: number) {
    const id = this.nextId++;
    this.timers.set(id, { at: this.time + Math.max(0, ms), fn });
    return id;
  }

  clearTimeout(handle: unknown) {
    this.timers.delete(handle as number);
  }

  advance(ms: number) {
    const target = this.time + ms;
    for (;;) {
      let next: [number, { at: number; fn: () => void }] | undefined;
      for (const entry of this.timers) {
        if (entry[1].at <= target && (!next || entry[1].at < next[1].at || (entry[1].at === next[1].at && entry[0] < next[0]))) {
          next = entry;
        }
      }
      if (!next) break;
      this.timers.delete(next[0]);
      this.time = Math.max(this.time, next[1].at);
      next[1].fn();
    }
    this.time = target;
  }
}

/**
 * Real time that can also jump ahead, for scenarios (?scenario=…). Time runs like the real clock, but `skip` moves it
 * forward at once, running the timers that fall due on the way in time order, as ManualClock does. A scenario skips to
 * its moment before the screen opens, then plays out in real time.
 */
export class SkippingClock implements Clock {
  private offset = 0;
  private nextId = 1;
  private timers = new Map<number, { at: number; fn: () => void }>();
  private realHandle: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly realNow: () => number = () => Date.now()) {}

  now() {
    return this.realNow() + this.offset;
  }

  setTimeout(fn: () => void, ms: number) {
    const id = this.nextId++;
    this.timers.set(id, { at: this.now() + Math.max(0, ms), fn });
    this.arm();
    return id;
  }

  clearTimeout(handle: unknown) {
    this.timers.delete(handle as number);
    this.arm();
  }

  /** Jumps `ms` ahead, running every timer due by then, in order (timers they set run too, if due). */
  skip(ms: number) {
    const target = this.now() + ms;
    for (;;) {
      const next = this.earliest();
      if (!next || next[1].at > target) break;
      this.timers.delete(next[0]);
      if (next[1].at > this.now()) this.offset = next[1].at - this.realNow();
      next[1].fn();
    }
    if (target > this.now()) this.offset = target - this.realNow();
    this.arm();
  }

  /** Drops every timer (when the party is thrown away). */
  stop() {
    this.timers.clear();
    this.arm();
  }

  private earliest(): [number, { at: number; fn: () => void }] | undefined {
    let next: [number, { at: number; fn: () => void }] | undefined;
    for (const entry of this.timers) {
      if (!next || entry[1].at < next[1].at || (entry[1].at === next[1].at && entry[0] < next[0])) next = entry;
    }
    return next;
  }

  /** One real timeout, for the earliest timer. */
  private arm() {
    if (this.realHandle !== null) globalThis.clearTimeout(this.realHandle);
    this.realHandle = null;
    const next = this.earliest();
    if (!next) return;
    this.realHandle = globalThis.setTimeout(() => {
      this.realHandle = null;
      // Run everything due now, oldest first.
      for (;;) {
        const due = this.earliest();
        if (!due || due[1].at > this.now()) break;
        this.timers.delete(due[0]);
        due[1].fn();
      }
      this.arm();
    }, Math.max(0, next[1].at - this.now()));
  }
}
