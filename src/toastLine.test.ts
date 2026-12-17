import { describe, expect, it } from 'vitest';
import type { ToastOptions, ToastQueue } from 'themis-ds';

import { ToastLine } from './toastLine';

/** A stand-in for Themis's queue that records what's on screen. */
function fakeQueue() {
  const open = new Map<string, ToastOptions>();
  let n = 0;
  const queue: ToastQueue = {
    show(options) {
      const key = String(++n);
      open.set(key, options);
      return key;
    },
    close(key) {
      const options = open.get(key);
      open.delete(key);
      options?.onClose?.();
    },
    clear() {
      for (const key of [...open.keys()]) queue.close(key);
    },
  };
  const showing = () => [...open.values()].map((o) => o.description);
  /** The player (or the timer) closes what's showing. */
  const dismiss = () => {
    for (const key of [...open.keys()]) queue.close(key);
  };
  return { queue, showing, dismiss };
}

describe('ToastLine', () => {
  it('shows one toast at a time, in order', () => {
    const q = fakeQueue();
    const line = new ToastLine(q.queue);
    line.push('a', 'info', { description: 'A' });
    line.push('b', 'info', { description: 'B' });
    expect(q.showing()).toEqual(['A']);
    q.dismiss();
    expect(q.showing()).toEqual(['B']);
  });

  it('lets a button toast replace an information toast, which is dropped', () => {
    const q = fakeQueue();
    const line = new ToastLine(q.queue);
    line.push('left', 'info', { description: 'B left' });
    line.push('offer', 'button', { description: '+1:00' });
    expect(q.showing()).toEqual(['+1:00']);
    q.dismiss();
    expect(q.showing()).toEqual([]);
  });

  it('keeps information toasts waiting behind a button toast', () => {
    const q = fakeQueue();
    const line = new ToastLine(q.queue);
    line.push('offer', 'button', { description: '+1:00' });
    line.push('left', 'info', { description: 'B left' });
    expect(q.showing()).toEqual(['+1:00']);
    line.remove('offer');
    expect(q.showing()).toEqual(['B left']);
  });

  it('holds everything while held, and shows it afterwards', () => {
    const q = fakeQueue();
    const line = new ToastLine(q.queue);
    line.push('a', 'info', { description: 'A' });
    line.hold(true);
    line.push('b', 'info', { description: 'B' });
    expect(q.showing()).toEqual([]);
    line.hold(false);
    expect(q.showing()).toEqual(['A']);
  });

  it('replaces a toast with the same id', () => {
    const q = fakeQueue();
    const line = new ToastLine(q.queue);
    line.push('a', 'info', { description: 'A' });
    line.push('b', 'info', { description: 'B' });
    line.push('b', 'info', { description: 'B again' });
    q.dismiss();
    expect(q.showing()).toEqual(['B again']);
    q.dismiss();
    expect(q.showing()).toEqual([]);
  });
});
