import { describe, expect, it } from 'vitest';

import {
  clampView,
  coverSize,
  DOUBLE_TAP_ZOOM,
  doubleTapView,
  type Frame,
  initialView,
  MAX_ZOOM,
  panBy,
  ZOOMED_OUT_MARGIN,
  zoomAt,
  zoomLimits,
} from './panZoom';

// A 393-wide phone's coloring area, with the band the bars leave clear, and a 3:4 page.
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

  it('zooms out until the whole page fits between the bars, with room around it', () => {
    const { min } = zoomLimits(frame, base);
    const v = zoomAt(initialView(frame, base), 0.01, 200, 300, frame, base);
    expect(v.z).toBeCloseTo(min);
    expect(base.width * min).toBeLessThanOrEqual(393 - 2 * ZOOMED_OUT_MARGIN + 0.01);
    expect(base.height * min).toBeLessThanOrEqual(589 - 56 - 2 * ZOOMED_OUT_MARGIN + 0.01);
  });

  it('lets a page smaller than the frame move about, but not leave it', () => {
    const small = zoomAt(initialView(frame, base), 0.5, 200, 300, frame, base);
    const w = base.width * small.z;
    const h = base.height * small.z;
    expect(panBy(small, -5000, -5000, frame, base)).toMatchObject({ x: 0, y: 0 });
    const far = panBy(small, 5000, 5000, frame, base);
    expect(far.x).toBeCloseTo(393 - w);
    expect(far.y).toBeCloseTo(676 - h);
  });

  it('keeps the pinched point under the fingers', () => {
    const start = initialView(frame, base);
    const v = zoomAt(start, 2, 200, 300, frame, base);
    expect(v.z).toBe(2);
    expect((200 - v.x) / v.z).toBeCloseTo((200 - start.x) / start.z);
    expect((300 - v.y) / v.z).toBeCloseTo((300 - start.y) / start.z);
  });

  it('pans a page bigger than the frame no further than its edges, so it fills the frame', () => {
    const zoomed = zoomAt(initialView(frame, base), 2, 200, 300, frame, base);
    expect(panBy(zoomed, 5000, 5000, frame, base)).toMatchObject({ x: 0, y: 0 });
    const far = panBy(zoomed, -5000, -5000, frame, base);
    expect(far.x).toBeCloseTo(393 - base.width * 2);
    expect(far.y).toBeCloseTo(676 - base.height * 2);
  });

  it('caps zooming in', () => {
    expect(clampView({ x: 0, y: 0, z: 99 }, frame, base).z).toBe(MAX_ZOOM);
  });

  it('double-tap zooms in on the spot, then back to the start', () => {
    const start = initialView(frame, base);
    const zoomed = doubleTapView(start, 150, 250, frame, base);
    expect(zoomed.z).toBe(DOUBLE_TAP_ZOOM);
    expect((150 - zoomed.x) / zoomed.z).toBeCloseTo(150 - start.x);
    expect((250 - zoomed.y) / zoomed.z).toBeCloseTo(250 - start.y);
    expect(doubleTapView(panBy(zoomed, 40, 40, frame, base), 10, 10, frame, base)).toEqual(start);
    const out = zoomAt(start, 0.5, 200, 300, frame, base);
    const back = doubleTapView(out, 10, 10, frame, base);
    expect(back.z).toBe(1);
    expect(back.x).toBeCloseTo(start.x);
  });
});
