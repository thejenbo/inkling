import { describe, expect, it } from 'vitest';

import { clampView, coverSize, type Frame, initialView, MAX_ZOOM, panBy, zoomAt, zoomLimits } from './panZoom';

// A 393-wide phone's coloring area, with the bars' clear band, and a 3:4 page.
const frame: Frame = { width: 393, height: 676, clearTop: 56, clearBottom: 589 };
const art = { width: 360, height: 480 };
const base = coverSize(frame, art);

describe('panZoom', () => {
  it('starts with the page covering the frame, centered', () => {
    expect(base.height).toBeCloseTo(676);
    expect(base.width).toBeCloseTo(507);
    const v = initialView(frame, base);
    expect(v.z).toBe(1);
    expect(v.x).toBeCloseTo((393 - 507) / 2);
    expect(v.y).toBeCloseTo(0);
  });

  it('zooms out only as far as the whole page between the bars', () => {
    const { min, max } = zoomLimits(frame, base);
    // This page is held back by the frame's width: at its smallest it's exactly as wide, and fits between the bars.
    expect(base.width * min).toBeCloseTo(393);
    expect(base.height * min).toBeLessThanOrEqual(589 - 56);
    expect(max).toBe(MAX_ZOOM);
    const v = zoomAt(initialView(frame, base), 0.1, 200, 300, frame, base);
    expect(v.z).toBeCloseTo(min);
    // Centered in the clear band.
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(56 + (533 - base.height * min) / 2);
  });

  it('keeps the pinched point under the fingers', () => {
    const start = initialView(frame, base);
    const v = zoomAt(start, 2, 200, 300, frame, base);
    expect(v.z).toBe(2);
    // The page point that was at (200, 300) is still there.
    expect((200 - v.x) / v.z).toBeCloseTo((200 - start.x) / start.z);
    expect((300 - v.y) / v.z).toBeCloseTo((300 - start.y) / start.z);
  });

  it('pans no further than the edges across, and clear of the bars down', () => {
    const start = initialView(frame, base);
    expect(panBy(start, 1000, 1000, frame, base)).toMatchObject({ x: 0, y: 56 });
    const far = panBy(start, -1000, -1000, frame, base);
    expect(far.x).toBeCloseTo(393 - base.width);
    expect(far.y).toBeCloseTo(589 - base.height);
  });

  it('caps zooming in', () => {
    expect(clampView({ x: 0, y: 0, z: 99 }, frame, base).z).toBe(MAX_ZOOM);
  });
});
