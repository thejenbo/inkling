import { describe, expect, it } from 'vitest';

import { fitGallery, GALLERY, galleryLayout, type TileHeight } from './galleryLayout';

// Frames as tall as they're wide, times these.
const tall = (ratios: number[]): TileHeight => (i, w) => ratios[i]! * w;

describe('galleryLayout', () => {
  it('starts top left, staggers the right column, and drops each page into the shorter column', () => {
    const { tiles } = galleryLayout(4, 216, tall([1.5, 1, 1, 1]));
    const column = (216 - GALLERY.columnGap) / 2; // 100
    expect(tiles[0]).toEqual({ x: 0, y: 0, width: column });
    expect(tiles[1]).toEqual({ x: column + GALLERY.columnGap, y: GALLERY.stagger, width: column });
    // Left ends at 150, right at 124: the third goes right, then the fourth left.
    expect(tiles[2]!.x).toBe(column + GALLERY.columnGap);
    expect(tiles[2]!.y).toBe(GALLERY.stagger + 100 + GALLERY.rowGap);
    expect(tiles[3]).toEqual({ x: 0, y: 150 + GALLERY.rowGap, width: column });
  });

  it('is as tall as its longer column', () => {
    expect(galleryLayout(2, 216, tall([1, 1])).height).toBe(100 + GALLERY.stagger);
    expect(galleryLayout(1, 216, tall([1])).height).toBe(100);
  });
});

describe('fitGallery', () => {
  const frames = tall([1.3, 1.2, 1.2, 1.15]);

  it('fills the screen less its padding', () => {
    expect(fitGallery(4, 393, 1000, frames).width).toBe(393 - 2 * GALLERY.sidePadding);
  });

  it('stops growing at a wide phone', () => {
    expect(fitGallery(4, 600, 1000, frames).width).toBe(GALLERY.maxWidth);
  });

  it('narrows to fit a short space', () => {
    const fit = fitGallery(4, 393, 300, frames);
    expect(fit.width).toBeLessThan(393 - 2 * GALLERY.sidePadding);
    expect(fit.height).toBeLessThanOrEqual(300);
    expect(fit.height).toBeGreaterThan(299);
  });
});
