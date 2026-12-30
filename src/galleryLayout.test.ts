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
    expect(galleryLayout(4, 216, tall([1, 1, 1, 1])).height).toBe(100 + GALLERY.stagger + GALLERY.rowGap + 100);
  });

  it('puts the first of three on the left, centered against the other two on the right', () => {
    const { tiles, height } = galleryLayout(3, 216, tall([1.2, 1, 1]));
    const column = 100;
    const right = column + GALLERY.columnGap;
    expect(height).toBe(200 + GALLERY.rowGap);
    expect(tiles[0]).toEqual({ x: 0, y: (height - 120) / 2, width: column });
    expect(tiles[1]).toEqual({ x: right, y: 0, width: column });
    expect(tiles[2]).toEqual({ x: right, y: 100 + GALLERY.rowGap, width: column });
  });

  it('steps two bigger pages down from top left to bottom right, centered across', () => {
    // Figma V2: 345 across, frames 183 wide, the second 142 to the right.
    const { tiles, height } = galleryLayout(2, 345, tall([1.25, 1.3]));
    expect(tiles[0]!.width).toBeCloseTo(183);
    expect(tiles[1]!.x - tiles[0]!.x).toBeCloseTo(142);
    expect(tiles[0]!.x).toBeCloseTo(345 - (tiles[1]!.x + tiles[1]!.width));
    expect(tiles[1]!.y).toBeCloseTo(1.25 * 183 + GALLERY.pairGap);
    expect(height).toBeCloseTo(tiles[1]!.y + 1.3 * 183);
  });

  it('centers a page on its own', () => {
    const { tiles, height } = galleryLayout(1, 345, tall([1]));
    expect(tiles[0]!.x).toBeCloseTo((345 - 183) / 2);
    expect(height).toBeCloseTo(183);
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

  it('narrows two pages to fit a short space too', () => {
    const fit = fitGallery(2, 393, 400, frames);
    expect(fit.height).toBeLessThanOrEqual(400);
    expect(fit.tiles[0]!.width).toBeLessThan((393 - 2 * GALLERY.sidePadding) * GALLERY.pairWidth);
  });

  it('narrows to fit a short space', () => {
    const fit = fitGallery(4, 393, 300, frames);
    expect(fit.width).toBeLessThan(393 - 2 * GALLERY.sidePadding);
    expect(fit.height).toBeLessThanOrEqual(300);
    expect(fit.height).toBeGreaterThan(299);
  });
});
