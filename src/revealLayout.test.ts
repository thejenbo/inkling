import { describe, expect, it } from 'vitest';

import { MIN_REVEAL_SCALE, REVEAL, revealDotsTop, revealGalleryRoom, revealScale } from './revealLayout';

/** Where Hue's top lands on a stage this tall, at this scale. */
const hueTop = (height: number, scale: number) => height - REVEAL.hueHeight * scale;
const captionBottom = (scale: number) => revealDotsTop(scale) + REVEAL.dotsHeight;

describe('revealScale', () => {
  it("keeps Figma's size when there's room", () => {
    expect(revealScale({ width: 393, height: 760 })).toBe(1);
  });

  it('shrinks on a phone browser with its bars showing, without Hue reaching the dots', () => {
    const height = 600;
    const scale = revealScale({ width: 393, height });
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThan(0.75);
    expect(captionBottom(scale) + REVEAL.hueGap).toBeCloseTo(hueTop(height, scale));
  });

  it('shrinks to fit a narrow screen', () => {
    expect(revealScale({ width: 360, height: 900 })).toBeCloseTo(360 / REVEAL.slideWidth);
  });

  it('stops shrinking at the floor', () => {
    expect(revealScale({ width: 393, height: 200 })).toBe(MIN_REVEAL_SCALE);
  });
});

describe('revealGalleryRoom', () => {
  it("leaves Figma's 455px with full-size slides", () => {
    expect(revealGalleryRoom(1)).toBe(455);
  });

  it('ends the gallery above the dots on shrunk slides', () => {
    const scale = 0.8;
    expect(REVEAL.galleryTop + revealGalleryRoom(scale) + REVEAL.galleryGap).toBeCloseTo(revealDotsTop(scale));
    expect(revealGalleryRoom(scale)).toBeLessThan(455);
  });
});
