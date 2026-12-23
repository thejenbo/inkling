import { describe, expect, it } from 'vitest';

import { HUE_REACTIONS } from './HueReaction';
import { revealReactions } from './revealReactions';

/** A repeatable stand-in for Math.random. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe('revealReactions', () => {
  it('gives each page a different reaction', () => {
    for (let seed = 1; seed < 50; seed++) {
      for (let count = 1; count <= HUE_REACTIONS.length; count++) {
        const order = revealReactions(count, seeded(seed));
        expect(order).toHaveLength(count);
        expect(new Set(order).size).toBe(count);
      }
    }
  });

  it('comes out in different orders', () => {
    const orders = new Set(Array.from({ length: 30 }, (_, seed) => revealReactions(4, seeded(seed + 1)).join()));
    expect(orders.size).toBeGreaterThan(5);
  });

  it('never shows the same reaction twice in a row, even past four pages', () => {
    for (let seed = 1; seed < 50; seed++) {
      const order = revealReactions(12, seeded(seed));
      order.forEach((pose, i) => expect(pose).not.toBe(order[i - 1]));
    }
  });
});
