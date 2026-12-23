import { describe, expect, it } from 'vitest';

import { MIN_REVEAL_SCALE, REVEAL, revealDotsTop, revealGalleryDotsTop, revealGalleryRoom, revealScale } from './revealLayout';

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
  it('leaves room for the dots between the gallery and the button', () => {
    const buttonTop = 700;
    const room = revealGalleryRoom(buttonTop);
    const captionBottom = REVEAL.galleryTop + room + REVEAL.galleryGap + REVEAL.dotsHeight;
    expect(captionBottom + REVEAL.galleryButtonGap).toBe(buttonTop);
  });
});

describe('revealGalleryDotsTop', () => {
  it('keeps the reveal slides\' spot under a gallery that fits above it', () => {
    expect(revealGalleryDotsTop(1, 400)).toBe(revealDotsTop(1));
  });

  it('moves down under a taller gallery', () => {
    expect(revealGalleryDotsTop(1, 520)).toBe(REVEAL.galleryTop + 520 + REVEAL.galleryGap);
  });
});
